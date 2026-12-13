// CookieYes "advertisement"-category consent, read client-side. Shared by the
// AdConsentGate (which keeps ad pixels from loading pre-consent) and
// ClickIdPersistence (which stores/expires first-party click-id cookies).
//
// Three states, not a boolean: `getCkyConsent()` only returns real data once
// the CookieYes banner has finished loading, so an early read can look like a
// denial when the visitor has in fact consented. Callers that must not act on
// a wrong "denied" (like ClickIdPersistence, which would expire previously
// stored click ids) treat "unknown" as "leave everything as it is"; callers
// that gate script loading simply keep the gate closed until "granted".
export type ConsentState = "granted" | "denied" | "unknown";

export function readAdvertisementConsent(): ConsentState {
  if (typeof window === "undefined") return "unknown";

  // The live API wins whenever it can answer: it reflects in-session changes
  // — most importantly a revoke in the preference center — that the persisted
  // cookie may not have been rewritten with yet. Withdrawal must never be
  // masked by a stale grant, so a conclusive `false` here is a denial even if
  // the cookie still says yes.
  try {
    const advertisement = window.getCkyConsent?.()?.categories?.advertisement;
    if (typeof advertisement === "boolean")
      return advertisement ? "granted" : "denied";
  } catch {
    // an unavailable API is inconclusive, not a denial — fall through
  }

  // CookieYes has not loaded (or is blocked), so fall back to its persisted
  // cookie: the durable record of an earlier decision, which survives reloads
  // and is written in notice-only regions too, where the category is granted
  // by default. It enumerates every category, so its presence is conclusive.
  const consentCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("cookieyes-consent="));
  if (consentCookie)
    return consentCookie.includes("advertisement:yes") ? "granted" : "denied";

  // Neither source could answer.
  return "unknown";
}

// CookieYes "analytics"-category consent as the visitor answered it, shared by
// PostHogProvider, AnalyticsConsentGate, and Inkeep. Returns "granted" as soon
// as either the live API or the persisted cookie records analytics consent,
// "denied" once the visitor has answered negatively, and "unknown" before an
// answer or when CookieYes fails to load. Callers fail closed and only enable
// full tracking or analytics scripts on "granted".
export function readAnalyticsConsent(): ConsentState {
  return readAnsweredConsent("analytics");
}

// CookieYes "functional"-category consent, with the same semantics as
// readAnalyticsConsent. Gates third-party embeds (ConsentEmbed).
export function readFunctionalConsent(): ConsentState {
  return readAnsweredConsent("functional");
}

function readAnsweredConsent(category: string): ConsentState {
  if (typeof window === "undefined") return "unknown";

  // The live API wins once it is conclusive, so an in-session revoke counts at
  // once; before the banner has loaded it reads as "not answered". Under the
  // opt-out law ("ccpa") categories start granted, so a `false` there is
  // already the visitor's answer (Global Privacy Control or "Do Not Sell").
  try {
    const consent = window.getCkyConsent?.();
    if (consent?.categories?.[category] === true) return "granted";
    if (
      consent?.categories?.[category] === false &&
      (consent.isUserActionCompleted || consent.activeLaw === "ccpa")
    )
      return "denied";
  } catch {
    // an unavailable API is inconclusive — fall through
  }

  // The persisted cookie is the durable record of an earlier answer.
  const consentCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("cookieyes-consent="));
  if (!consentCookie) return "unknown";
  if (consentCookie.includes(`${category}:yes`)) return "granted";
  return consentCookie.includes("action:yes") ? "denied" : "unknown";
}

// The law of the banner CookieYes shows this visitor, chosen by region in
// CookieYes: "gdpr" (opt-in) or "ccpa" (opt-out). Undefined until CookieYes
// has loaded. Never branch on the visitor's country instead.
export function readActiveLaw(): string | undefined {
  try {
    return window.getCkyConsent?.()?.activeLaw;
  } catch {
    return undefined;
  }
}

// Under the opt-out law, CookieYes applies Global Privacy Control and its
// panel cannot override it.
export function hasGlobalPrivacyControl(): boolean {
  return (
    typeof navigator !== "undefined" && navigator.globalPrivacyControl === true
  );
}

// How long to wait for CookieYes before treating it as blocked.
export const COOKIEYES_LOAD_TIMEOUT_MS = 5_000;

// app/layout.tsx loads `#cookieyes`, which loads `#cookieyes-banner`; the
// banner script defines the API and fires `cookieyes_banner_load`.
const COOKIEYES_SCRIPT_IDS = ["cookieyes", "cookieyes-banner"];

const isCookieYesScriptError = (event: Event) =>
  COOKIEYES_SCRIPT_IDS.includes((event.target as Element | null)?.id ?? "");

// Script load errors don't bubble, so they are caught in the capture phase.
// CookieYes is injected after hydration, after this module has run.
let cookieYesFailed = false;
if (typeof document !== "undefined") {
  document.addEventListener(
    "error",
    (event) => {
      if (isCookieYesScriptError(event)) cookieYesFailed = true;
    },
    true,
  );
}

// CookieYes loads after hydration, so a click can come before its API exists.
// Resolves true once it is available, and false outside production (where it
// isn't loaded), when one of its scripts fails to load, or after the timeout.
export function waitForCookieYes(
  timeoutMs = COOKIEYES_LOAD_TIMEOUT_MS,
): Promise<boolean> {
  const ready = () => typeof window.revisitCkyConsent === "function";
  if (ready()) return Promise.resolve(true);
  if (process.env.NODE_ENV !== "production" || cookieYesFailed) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const onError = (event: Event) => {
      if (isCookieYesScriptError(event)) finish();
    };
    const finish = () => {
      clearTimeout(timer);
      document.removeEventListener("cookieyes_banner_load", finish);
      document.removeEventListener("error", onError, true);
      resolve(ready());
    };
    const timer = setTimeout(finish, timeoutMs);
    document.addEventListener("cookieyes_banner_load", finish);
    document.addEventListener("error", onError, true);
  });
}

// Opens the CookieYes preference center. Returns false when CookieYes is not
// available (not loaded yet, or blocked).
export function openCookieSettings(): boolean {
  if (typeof window.revisitCkyConsent !== "function") return false;
  window.revisitCkyConsent();
  return true;
}

const CKY_TOGGLE_PREFIXES = ["ckySwitch", "ckyCategoryDirect"];

export type GrantCategoryResult = "granted" | "settings" | "unavailable";

// Grants one category on top of the visitor's current choices, as if they had
// switched it on in the preference center and saved: CookieYes's
// "accept_partial" reads the category toggles from its preference center DOM
// and records the result in its consent log. Without those toggles (or the
// API), the preference center is opened instead so the visitor decides there.
export function grantConsentCategory(category: string): GrantCategoryResult {
  const consent = window.getCkyConsent?.();
  const performBannerAction = window.performBannerAction;
  if (
    !consent ||
    typeof performBannerAction !== "function" ||
    !document.getElementById(`ckySwitch${category}`)
  ) {
    return openCookieSettings() ? "settings" : "unavailable";
  }

  // CookieYes accepts a category if either of its toggles is checked.
  for (const prefix of CKY_TOGGLE_PREFIXES) {
    const toggles = document.querySelectorAll<HTMLInputElement>(
      `input[id^="${prefix}"]`,
    );
    for (const toggle of Array.from(toggles)) {
      if (toggle.disabled) continue;
      const slug = toggle.id.slice(prefix.length);
      toggle.checked = slug === category || consent.categories?.[slug] === true;
    }
  }
  performBannerAction("accept_partial");
  return "granted";
}
