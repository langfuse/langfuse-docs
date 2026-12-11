import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { transformSync } from "esbuild";

const compile = (path) =>
  transformSync(readFileSync(new URL("../" + path, import.meta.url), "utf8"), {
    loader: path.endsWith(".tsx") ? "tsx" : "ts",
    format: "cjs",
    target: "es2022",
    jsx: "automatic",
  }).code;

function load(source, requireFn) {
  const module = { exports: {} };
  new Function("require", "module", "exports", source)(
    requireFn,
    module,
    module.exports,
  );
  return module.exports;
}

const cookieConsent = load(compile("lib/cookie-consent.ts"), () => {
  throw Error("Unexpected import");
});

test("readAnalyticsConsent handles returning visitors, live API revokes, and unknown states", () => {
  try {
    globalThis.window = {};
    globalThis.document = { cookie: "" };
    assert.equal(cookieConsent.readAnalyticsConsent(), "unknown");

    // Pre-answer cookie written by CookieYes before the visitor chooses
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:no,action:no,necessary:yes,functional:no,analytics:no,advertisement:no";
    assert.equal(cookieConsent.readAnalyticsConsent(), "unknown");

    // Returning visitor who accepted earlier, before CookieYes script loads
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:yes,action:yes,necessary:yes,functional:yes,analytics:yes,advertisement:yes";
    assert.equal(cookieConsent.readAnalyticsConsent(), "granted");

    // Independent category answers from persisted cookie
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:yes,action:yes,necessary:yes,functional:yes,analytics:no,advertisement:no";
    assert.equal(cookieConsent.readAnalyticsConsent(), "denied");

    // Live API revocation wins over stale cookie
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: { functional: false, analytics: false, advertisement: false },
      isUserActionCompleted: true,
    });
    assert.equal(cookieConsent.readAnalyticsConsent(), "denied");

    // Live API before user action in opt-in region still reads "unknown" if cookie has no prior grant
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:no,action:no,necessary:yes,functional:no,analytics:no";
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: { functional: false, analytics: false },
      isUserActionCompleted: false,
    });
    assert.equal(cookieConsent.readAnalyticsConsent(), "unknown");

    // First visit as real CookieYes reports it at its initial
    // `cookieyes_consent_update`: default rejections and an empty action
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:no,action:,necessary:yes,functional:no,analytics:no,performance:no,advertisement:no,other:no";
    assert.equal(cookieConsent.readAnalyticsConsent(), "unknown");
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("AnalyticsConsentGate opens only on granted and stays open for the page lifetime", () => {
  const listeners = {};
  let consentState = "unknown";
  let currentState = false;
  let rerenderCount = 0;

  globalThis.document = {
    addEventListener: (type, fn) => {
      listeners[type] = fn;
    },
    removeEventListener: () => {},
  };

  try {
    const mod = load(
      compile("components/analytics/AnalyticsConsentGate.tsx"),
      (name) => {
        if (name === "react") {
          return {
            useState: (initial) => {
              if (rerenderCount === 0) currentState = initial;
              return [
                currentState,
                (next) => {
                  currentState = next;
                },
              ];
            },
            useEffect: (fn) => {
              if (rerenderCount === 0) fn();
            },
          };
        }
        if (name === "react/jsx-runtime") {
          return {
            Fragment: Symbol.for("react.fragment"),
            jsx: (type, props) => ({ type, props }),
          };
        }
        if (name === "@/lib/cookie-consent") {
          return { readAnalyticsConsent: () => consentState };
        }
        throw Error(name);
      },
    );

    const render = () => {
      const out = mod.AnalyticsConsentGate({ children: "CHILD" });
      rerenderCount += 1;
      return out;
    };

    assert.equal(render(), null);
    assert.equal(currentState, false);

    consentState = "denied";
    listeners.cookieyes_banner_load();
    assert.equal(currentState, false);
    assert.equal(render(), null);

    consentState = "granted";
    listeners.cookieyes_consent_update();
    assert.equal(currentState, true);
    assert.equal(render()?.props?.children, "CHILD");

    // Revoking later does not close the gate during the same page lifetime
    consentState = "denied";
    listeners.cookieyes_consent_update();
    assert.equal(currentState, true);
  } finally {
    delete globalThis.document;
  }
});

function createMiniReact() {
  const states = [];
  const refs = [];
  const effects = [];
  let stateIdx = 0;
  let refIdx = 0;
  let effectIdx = 0;

  const hooks = {
    useState(initial) {
      const i = stateIdx++;
      if (i >= states.length) {
        states.push(typeof initial === "function" ? initial() : initial);
      }
      const setState = (next) => {
        states[i] = typeof next === "function" ? next(states[i]) : next;
      };
      return [states[i], setState];
    },
    useRef(initial) {
      const i = refIdx++;
      if (i >= refs.length) refs.push({ current: initial });
      return refs[i];
    },
    useEffect(fn, deps) {
      const i = effectIdx++;
      const prev = effects[i];
      const changed =
        !prev ||
        !deps ||
        !prev.deps ||
        deps.length !== prev.deps.length ||
        deps.some((d, idx) => !Object.is(d, prev.deps[idx]));
      effects[i] = { fn, deps, changed, cleanup: prev?.cleanup };
    },
  };

  function render(fn) {
    stateIdx = 0;
    refIdx = 0;
    effectIdx = 0;
    const out = fn();
    for (const eff of effects) {
      if (eff.changed) {
        eff.changed = false;
        if (typeof eff.cleanup === "function") eff.cleanup();
        eff.cleanup = eff.fn();
      }
    }
    return out;
  }

  function unmount() {
    for (const eff of effects) {
      if (typeof eff.cleanup === "function") {
        eff.cleanup();
        eff.cleanup = undefined;
      }
    }
  }

  return { hooks, render, unmount };
}

const CKY_OPTIONAL_CATEGORIES = [
  "functional",
  "analytics",
  "performance",
  "advertisement",
  "other",
];

function ckyCategories(yes) {
  return Object.fromEntries([
    ["necessary", true],
    ...CKY_OPTIONAL_CATEGORIES.map((category) => [category, yes]),
  ]);
}

function ckyCookie({ action, yes }) {
  const categories = Object.entries(ckyCategories(yes)).map(
    ([category, value]) => `${category}:${value ? "yes" : "no"}`,
  );
  return `cookieyes-consent=consentid:abc,consent:${yes ? "yes" : "no"},action:${action},${categories.join(",")}`;
}

function createPostHogHarness(
  t,
  {
    initialConsent = "unknown",
    initialPath = "/docs",
    initialHref = "https://langfuse.com/docs",
    initialHost = "langfuse.com",
    initialReferrer = "https://google.com/",
    initialTitle = "Docs - Langfuse",
    now = new Date("2026-11-26T12:00:00.000Z"),
  } = {},
) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now });

  const prevKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key";

  let consentCookie = "";
  let currentPath = initialPath;
  let explicitStatus = initialConsent === "granted" ? "granted" : "pending";
  let initArgs = null;
  let useCaseReady = null;
  let visibilityState = "visible";
  const calls = [];
  const pageviews = [];
  const docListeners = new Map();
  const winListeners = new Map();
  const sessionStore = new Map([
    ["ph_phc_test_key_window_id", "win-1"],
    ["ph_phc_test_key_primary_window_exists", "true"],
  ]);

  const fakePosthog = {
    config: {},
    init(key, options) {
      initArgs = { key, options };
      this.config = { ...options };
      options.loaded(this);
    },
    has_opted_in_capturing() {
      return (
        this.config.cookieless_mode !== "always" && explicitStatus === "granted"
      );
    },
    get_explicit_consent_status: () => explicitStatus,
    opt_in_capturing(opts) {
      if (this.config.cookieless_mode === "always") {
        throw new Error(
          "opt_in_capturing() must not be called while cookieless_mode is always",
        );
      }
      calls.push(["opt_in_capturing", opts]);
      explicitStatus = "granted";
    },
    opt_out_capturing() {
      calls.push(["opt_out_capturing"]);
      explicitStatus = "denied";
    },
    clear_opt_in_out_capturing() {
      calls.push(["clear_opt_in_out_capturing"]);
      explicitStatus = "pending";
    },
    set_config(cfg) {
      calls.push(["set_config", cfg]);
      Object.assign(this.config, cfg);
    },
    capture(name, properties, options) {
      const cookieless =
        this.config.cookieless_mode === "always" ||
        explicitStatus !== "granted";
      // Mirror posthog-js calculateEventProperties overwriting `title` with
      // `document.title` on `$pageview`, followed by `before_send`.
      const computedProps = properties ? { ...properties } : {};
      if (name === "$pageview") {
        computedProps.title = globalThis.document.title;
      }
      const eventPayload = { event: name, properties: computedProps };
      const finalEvent = this.config.before_send
        ? this.config.before_send(eventPayload)
        : eventPayload;
      if (!finalEvent) return;
      const finalProps = finalEvent.properties;
      const record = {
        event: name,
        cookieless,
        properties: properties ? { ...finalProps } : undefined,
        options: options ? { ...options } : undefined,
        capturedAt: new Date(),
        url: finalProps.$current_url ?? globalThis.window.location.href,
        pathname: finalProps.$pathname ?? globalThis.window.location.pathname,
        title: finalProps.title,
        timestamp: options?.timestamp ?? new Date(),
      };
      calls.push(["capture", name, cookieless ? "cookieless" : "consented"]);
      if (name === "$pageview") pageviews.push(record);
    },
    debug() {},
  };

  globalThis.window = {
    location: {
      href: initialHref,
      pathname: initialPath,
      host: initialHost,
      hostname: initialHost,
      protocol: "https:",
    },
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    },
  };
  globalThis.document = {
    // Only the CookieYes cookie is modelled; PostHog's cookie-expiry writes
    // must not overwrite it.
    get cookie() {
      return consentCookie;
    },
    set cookie(value) {
      if (value.startsWith("cookieyes-consent=")) consentCookie = value;
    },
    referrer: initialReferrer,
    title: initialTitle,
    get visibilityState() {
      return visibilityState;
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
  };
  globalThis.sessionStorage = {
    removeItem: (k) => sessionStore.delete(k),
  };

  const mini = createMiniReact();
  const mod = load(
    compile("components/analytics/PostHogProvider.tsx"),
    (name) => {
      if (name === "react") return mini.hooks;
      if (name === "react/jsx-runtime") {
        return {
          jsx: (type, props) => {
            if (type?.name === "UseCaseAnalytics") useCaseReady = props.ready;
            return { type, props };
          },
          jsxs: (type, props) => ({ type, props }),
        };
      }
      if (name === "next/navigation") {
        return { usePathname: () => currentPath };
      }
      if (name === "posthog-js") return fakePosthog;
      if (name === "posthog-js/react") {
        return { PostHogProvider: () => null };
      }
      if (name === "@/components/analytics/common-room") {
        return { crPageView: () => {} };
      }
      if (name === "@/components/analytics/UseCaseAnalytics") {
        return {
          UseCaseAnalytics: function UseCaseAnalytics() {
            return null;
          },
        };
      }
      if (name === "@/lib/cookie-consent") return cookieConsent;
      throw Error(name);
    },
  );

  function render() {
    mini.render(() => mod.PostHogProvider({ children: null }));
  }

  function mount() {
    render();
    render();
  }

  // Sets what CookieYes would report: `getCkyConsent()` and the
  // `cookieyes-consent` cookie. "unknown" means CookieYes has not loaded.
  function setConsent(next) {
    if (next === "unknown") {
      delete globalThis.window.getCkyConsent;
      consentCookie = "";
      return;
    }
    const yes = next === "granted";
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: ckyCategories(yes),
      isUserActionCompleted: true,
    });
    consentCookie = ckyCookie({ action: "yes", yes });
  }

  // Real CookieYes on a first visit: a `cookieyes_consent_update` carrying the
  // default state (all optional categories rejected, no user action yet),
  // then `cookieyes_banner_load`.
  function cookieYesFirstVisitLoad() {
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: ckyCategories(false),
      isUserActionCompleted: false,
    });
    consentCookie = ckyCookie({ action: "", yes: false });
    dispatchDoc("cookieyes_consent_update", {
      accepted: ["necessary"],
      rejected: CKY_OPTIONAL_CATEGORIES,
    });
    dispatchDoc("cookieyes_banner_load");
  }

  // Real CookieYes in an opt-out region: every category granted before any
  // action, or every category denied when the browser sends Global Privacy
  // Control, with no user action either way.
  function cookieYesOptOutLoad({ gpc }) {
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "ccpa",
      categories: ckyCategories(!gpc),
      isUserActionCompleted: false,
    });
    consentCookie = ckyCookie({ action: "", yes: !gpc });
    dispatchDoc("cookieyes_consent_update", {
      accepted: gpc ? ["necessary"] : ["necessary", ...CKY_OPTIONAL_CATEGORIES],
      rejected: gpc ? CKY_OPTIONAL_CATEGORIES : [],
    });
    dispatchDoc("cookieyes_banner_load");
  }

  // The visitor clicks Accept all or Reject all in the banner.
  function answerBanner(next) {
    setConsent(next);
    const accepted = next === "granted";
    dispatchDoc("cookieyes_consent_update", {
      accepted: accepted
        ? ["necessary", ...CKY_OPTIONAL_CATEGORIES]
        : ["necessary"],
      rejected: accepted ? [] : CKY_OPTIONAL_CATEGORIES,
    });
  }

  function dispatchDoc(type, detail) {
    for (const fn of [...(docListeners.get(type) ?? [])]) fn({ type, detail });
    render();
  }

  setConsent(initialConsent);

  function dispatchWin(type) {
    for (const fn of [...(winListeners.get(type) ?? [])]) fn();
    render();
  }

  function navigate({ path, href, host, referrer, title }) {
    currentPath = path;
    globalThis.window.location.pathname = path;
    globalThis.window.location.href = href ?? `https://langfuse.com${path}`;
    if (host !== undefined) globalThis.window.location.host = host;
    if (referrer !== undefined) globalThis.document.referrer = referrer;
    if (title !== undefined) globalThis.document.title = title;
    render();
  }

  function setVisibility(state) {
    visibilityState = state;
    dispatchDoc("visibilitychange");
  }

  function cleanup() {
    mini.unmount();
    t.mock.timers.reset();
    if (prevKey === undefined) delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    else process.env.NEXT_PUBLIC_POSTHOG_KEY = prevKey;
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.sessionStorage;
  }

  return {
    mod,
    fakePosthog,
    calls,
    pageviews,
    sessionStore,
    docListeners,
    winListeners,
    get initArgs() {
      return initArgs;
    },
    get useCaseReady() {
      return useCaseReady;
    },
    get explicitStatus() {
      return explicitStatus;
    },
    mount,
    render,
    setConsent,
    cookieYesFirstVisitLoad,
    cookieYesOptOutLoad,
    answerBanner,
    dispatchDoc,
    dispatchWin,
    navigate,
    setVisibility,
    cleanup,
  };
}

test("PostHogProvider: accept 5s after load, after CookieYes's initial default consent update, sends one identified $pageview with original timestamp and URL", (t) => {
  const loadTime = new Date("2026-11-26T12:00:00.000Z");
  const h = createPostHogHarness(t, {
    initialConsent: "unknown",
    initialPath: "/pricing",
    initialHref: "https://langfuse.com/pricing?utm=abc",
    initialHost: "langfuse.com",
    initialReferrer: "https://google.com/",
    initialTitle: "Pricing - Langfuse",
    now: loadTime,
  });

  try {
    h.mount();

    assert.equal(h.initArgs.key, "phc_test_key");
    assert.equal(h.initArgs.options.cookieless_mode, "always");
    assert.equal(h.initArgs.options.opt_out_capturing_by_default, true);
    assert.equal(h.initArgs.options.opt_out_persistence_by_default, true);
    assert.equal(h.initArgs.options.persistence, "memory");
    assert.equal(h.initArgs.options.cross_subdomain_cookie, true);
    assert.equal(h.initArgs.options.disable_session_recording, true);
    assert.equal(h.initArgs.options.autocapture, false);
    assert.equal(h.initArgs.options.capture_heatmaps, false);
    assert.equal(h.initArgs.options.capture_dead_clicks, false);
    assert.equal(h.initArgs.options.capture_exceptions, false);
    assert.equal(h.initArgs.options.disable_surveys, true);

    assert.equal(h.pageviews.length, 0);
    assert.equal(h.useCaseReady, false);
    assert.equal(h.sessionStore.size, 0);

    // before_send drops non-pageview events while not granted
    const beforeSend = h.initArgs.options.before_send;
    for (const state of ["unknown", "denied"]) {
      h.setConsent(state);
      assert.deepEqual(beforeSend({ event: "$pageview" }), {
        event: "$pageview",
      });
      assert.equal(beforeSend({ event: "use_case:page_viewed" }), null);
      assert.equal(
        beforeSend({ event: "inkeep:user_message_submitted" }),
        null,
      );
      assert.equal(beforeSend({ event: "$autocapture" }), null);
    }

    // CookieYes loads at t=2s and reports its defaults; that is not an answer
    t.mock.timers.tick(2_000);
    h.cookieYesFirstVisitLoad();
    assert.equal(h.pageviews.length, 0);
    assert.equal(h.useCaseReady, false);

    // Accept at t=5s
    t.mock.timers.tick(3_000);
    h.answerBanner("granted");

    assert.equal(h.explicitStatus, "granted");
    assert.equal(h.fakePosthog.config.cookieless_mode, "on_reject");
    assert.equal(h.fakePosthog.config.persistence, "cookie");
    assert.equal("capture_heatmaps" in h.fakePosthog.config, false);
    assert.equal("capture_dead_clicks" in h.fakePosthog.config, false);
    assert.equal("capture_exceptions" in h.fakePosthog.config, false);
    assert.equal(h.useCaseReady, true);

    assert.equal(h.pageviews.length, 1);
    assert.equal(h.pageviews[0].cookieless, false);
    assert.deepEqual(h.pageviews[0].properties, {
      $current_url: "https://langfuse.com/pricing?utm=abc",
      $pathname: "/pricing",
      $host: "langfuse.com",
      $referrer: "https://google.com/",
      title: "Pricing - Langfuse",
    });
    assert.equal(
      h.pageviews[0].options.timestamp.getTime(),
      loadTime.getTime(),
    );

    // Timer and exit listeners were cleared; ticking past 10s sends nothing more
    assert.equal(h.docListeners.get("visibilitychange")?.size ?? 0, 0);
    assert.equal(h.winListeners.get("pagehide")?.size ?? 0, 0);
    t.mock.timers.tick(15_000);
    assert.equal(h.pageviews.length, 1);

    // before_send allows all events once granted
    assert.deepEqual(beforeSend({ event: "use_case:page_viewed" }), {
      event: "use_case:page_viewed",
    });
  } finally {
    h.cleanup();
  }
});

test("PostHogProvider: reject 5s after load, after CookieYes's initial default consent update, sends one cookieless $pageview on the reject with no opt-out flag", (t) => {
  const loadTime = new Date("2026-11-26T12:00:00.000Z");
  const h = createPostHogHarness(t, {
    initialConsent: "unknown",
    initialPath: "/docs",
    initialHref: "https://langfuse.com/docs",
    now: loadTime,
  });

  try {
    h.mount();
    assert.equal(h.pageviews.length, 0);

    t.mock.timers.tick(2_000);
    h.cookieYesFirstVisitLoad();
    assert.equal(h.pageviews.length, 0);

    t.mock.timers.tick(3_000);
    h.answerBanner("denied");

    assert.equal(h.explicitStatus, "pending");
    assert.equal(h.fakePosthog.config.cookieless_mode, "always");
    assert.equal(h.fakePosthog.config.persistence, "memory");
    assert.equal(h.pageviews.length, 1);
    assert.equal(h.pageviews[0].cookieless, true);
    assert.equal(h.pageviews[0].url, "https://langfuse.com/docs");
    assert.equal(
      h.pageviews[0].options.timestamp.getTime(),
      loadTime.getTime(),
    );
    assert.equal(
      h.pageviews[0].capturedAt.getTime() - loadTime.getTime(),
      5_000,
    );

    // Timer cleared; no duplicate at 10s
    t.mock.timers.tick(10_000);
    assert.equal(h.pageviews.length, 1);
  } finally {
    h.cleanup();
  }
});

test("PostHogProvider: no answer and CookieYes blocked flush one cookieless $pageview at 10s", (t) => {
  for (const bannerLoaded of [true, false]) {
    const loadTime = new Date("2026-11-26T12:00:00.000Z");
    const h = createPostHogHarness(t, {
      initialConsent: "unknown",
      initialPath: "/docs",
      initialHref: "https://langfuse.com/docs",
      now: loadTime,
    });

    try {
      h.mount();
      t.mock.timers.tick(2_000);
      if (bannerLoaded) h.cookieYesFirstVisitLoad();
      assert.equal(h.pageviews.length, 0);

      t.mock.timers.tick(7_999);
      assert.equal(h.pageviews.length, 0);

      t.mock.timers.tick(1);
      assert.equal(h.pageviews.length, 1);
      assert.equal(h.pageviews[0].cookieless, true);
      assert.equal(h.pageviews[0].url, "https://langfuse.com/docs");
      assert.equal(
        h.pageviews[0].options.timestamp.getTime(),
        loadTime.getTime(),
      );
      assert.equal(
        h.pageviews[0].capturedAt.getTime() - loadTime.getTime(),
        10_000,
      );
      assert.equal(h.docListeners.get("visibilitychange")?.size ?? 0, 0);
      assert.equal(h.winListeners.get("pagehide")?.size ?? 0, 0);
    } finally {
      h.cleanup();
    }
  }
});

test("PostHogProvider: opt-out region sends one $pageview as soon as CookieYes loads, identified without GPC and cookieless with GPC", (t) => {
  for (const gpc of [false, true]) {
    const loadTime = new Date("2026-11-26T12:00:00.000Z");
    const h = createPostHogHarness(t, {
      initialConsent: "unknown",
      initialPath: "/docs",
      initialHref: "https://langfuse.com/docs",
      now: loadTime,
    });

    try {
      h.mount();
      t.mock.timers.tick(2_000);
      assert.equal(h.pageviews.length, 0);

      h.cookieYesOptOutLoad({ gpc });
      assert.equal(h.pageviews.length, 1, `gpc=${gpc}`);
      assert.equal(h.pageviews[0].cookieless, gpc);
      assert.equal(h.pageviews[0].url, "https://langfuse.com/docs");
      assert.equal(
        h.pageviews[0].capturedAt.getTime() - loadTime.getTime(),
        2_000,
      );
      assert.equal(
        h.pageviews[0].options.timestamp.getTime(),
        loadTime.getTime(),
      );
      assert.equal(h.explicitStatus, gpc ? "pending" : "granted");
      assert.equal(h.useCaseReady, !gpc);
      assert.equal(h.docListeners.get("visibilitychange")?.size ?? 0, 0);

      t.mock.timers.tick(10_000);
      assert.equal(h.pageviews.length, 1);
    } finally {
      h.cleanup();
    }
  }
});

test("PostHogProvider: opting out in the opt-out panel stops full tracking like a GDPR withdrawal", (t) => {
  const h = createPostHogHarness(t, {
    initialConsent: "unknown",
    initialPath: "/docs",
    initialHref: "https://langfuse.com/docs",
  });

  try {
    h.mount();
    h.cookieYesOptOutLoad({ gpc: false });
    assert.equal(h.pageviews.length, 1);
    assert.equal(h.pageviews[0].cookieless, false);

    // "Do Not Sell or Share": every category flips to false
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "ccpa",
      categories: ckyCategories(false),
      isUserActionCompleted: true,
    });
    h.dispatchDoc("cookieyes_consent_update");
    assert.equal(h.explicitStatus, "pending");
    assert.equal(h.fakePosthog.config.cookieless_mode, "always");
    assert.equal(h.fakePosthog.config.persistence, "memory");
    assert.equal(h.useCaseReady, false);
    assert.equal(h.pageviews.length, 1);

    h.navigate({ path: "/pricing", href: "https://langfuse.com/pricing" });
    assert.equal(h.pageviews.length, 2);
    assert.equal(h.pageviews[1].cookieless, true);
  } finally {
    h.cleanup();
  }
});

test("PostHogProvider: page hidden or pagehide before 10s flushes cookieless via sendBeacon", (t) => {
  for (const trigger of ["visibilitychange", "pagehide"]) {
    const loadTime = new Date("2026-11-26T12:00:00.000Z");
    const h = createPostHogHarness(t, {
      initialConsent: "unknown",
      initialPath: "/docs",
      initialHref: "https://langfuse.com/docs",
      now: loadTime,
    });

    try {
      h.mount();
      t.mock.timers.tick(2_000);
      h.cookieYesFirstVisitLoad();
      t.mock.timers.tick(500);
      assert.equal(h.pageviews.length, 0);

      if (trigger === "visibilitychange") {
        // Staying visible must not flush
        h.setVisibility("visible");
        assert.equal(h.pageviews.length, 0);
        h.setVisibility("hidden");
      } else {
        h.dispatchWin("pagehide");
      }

      assert.equal(h.pageviews.length, 1);
      assert.equal(h.pageviews[0].cookieless, true);
      assert.equal(h.pageviews[0].url, "https://langfuse.com/docs");
      assert.equal(
        h.pageviews[0].options.timestamp.getTime(),
        loadTime.getTime(),
      );
      assert.equal(h.pageviews[0].options.transport, "sendBeacon");
      assert.equal(h.pageviews[0].options.send_instantly, true);

      // Exit listeners and timer cleared; neither subsequent pagehide nor 10s tick re-sends
      assert.equal(h.docListeners.get("visibilitychange")?.size ?? 0, 0);
      assert.equal(h.winListeners.get("pagehide")?.size ?? 0, 0);
      h.dispatchWin("pagehide");
      t.mock.timers.tick(10_000);
      assert.equal(h.pageviews.length, 1);
    } finally {
      h.cleanup();
    }
  }
});

test("PostHogProvider: pagehide right after PostHog loads, before the next render, still sends the landing $pageview once", (t) => {
  const h = createPostHogHarness(t, {
    initialConsent: "unknown",
    initialPath: "/docs",
    initialHref: "https://langfuse.com/docs",
  });

  try {
    // First render runs posthog.init -> loaded (holding starts); the page then
    // unloads before React renders again, so the `ready` effect never runs.
    h.render();
    for (const fn of [...(h.winListeners.get("pagehide") ?? [])]) fn();

    assert.equal(h.pageviews.length, 1);
    assert.equal(h.pageviews[0].cookieless, true);
    assert.equal(h.pageviews[0].url, "https://langfuse.com/docs");
    assert.equal(h.pageviews[0].options.transport, "sendBeacon");

    // If the page survives after all, the next render must not resend it
    h.render();
    h.render();
    t.mock.timers.tick(10_000);
    assert.equal(h.pageviews.length, 1);
  } finally {
    h.cleanup();
  }
});

test("PostHogProvider: client-side navigation during wait then accept sends both identified pageviews in order", (t) => {
  const t0 = new Date("2026-11-26T12:00:00.000Z");
  const h = createPostHogHarness(t, {
    initialConsent: "unknown",
    initialPath: "/docs",
    initialHref: "https://langfuse.com/docs",
    initialTitle: "Docs",
    now: t0,
  });

  try {
    h.mount();
    assert.equal(h.pageviews.length, 0);

    t.mock.timers.tick(2_000);
    h.cookieYesFirstVisitLoad();

    t.mock.timers.tick(1_000);
    const t1 = new Date(t0.getTime() + 3_000);
    h.navigate({
      path: "/pricing",
      href: "https://langfuse.com/pricing",
      title: "Pricing",
    });
    assert.equal(h.pageviews.length, 0);

    t.mock.timers.tick(2_000);
    h.answerBanner("granted");

    assert.equal(h.pageviews.length, 2);
    assert.equal(h.pageviews[0].cookieless, false);
    assert.equal(h.pageviews[0].url, "https://langfuse.com/docs");
    assert.equal(h.pageviews[0].pathname, "/docs");
    assert.equal(h.pageviews[0].properties.title, "Docs");
    assert.equal(h.pageviews[0].options.timestamp.getTime(), t0.getTime());

    assert.equal(h.pageviews[1].cookieless, false);
    assert.equal(h.pageviews[1].url, "https://langfuse.com/pricing");
    assert.equal(h.pageviews[1].pathname, "/pricing");
    assert.equal(h.pageviews[1].properties.title, "Pricing");
    assert.equal(h.pageviews[1].options.timestamp.getTime(), t1.getTime());
  } finally {
    h.cleanup();
  }
});

test("PostHogProvider: queued SPA pageview picks up asynchronous <title> updates without mutating prior queued views", (t) => {
  const t0 = new Date("2026-11-26T12:00:00.000Z");
  const prevMutationObserver = globalThis.MutationObserver;
  const observers = new Set();
  globalThis.MutationObserver = class FakeMutationObserver {
    constructor(cb) {
      this.cb = cb;
      this.active = false;
    }
    observe() {
      this.active = true;
      observers.add(this);
    }
    disconnect() {
      this.active = false;
      observers.delete(this);
    }
  };
  const notifyHeadMutation = () => {
    for (const obs of [...observers]) {
      if (obs.active) obs.cb([], obs);
    }
  };

  const h = createPostHogHarness(t, {
    initialConsent: "unknown",
    initialPath: "/docs",
    initialHref: "https://langfuse.com/docs",
    initialTitle: "Docs",
    now: t0,
  });
  globalThis.document.head = {};

  try {
    h.mount();
    t.mock.timers.tick(2_000);
    h.cookieYesFirstVisitLoad();

    // Simulate Next.js App Router removing the old <title> before mounting the
    // new route's <title> when pathname commits.
    t.mock.timers.tick(1_000);
    h.navigate({
      path: "/pricing",
      href: "https://langfuse.com/pricing",
      title: "",
    });

    // Empty intermediate head mutation must not clobber; final title updates
    // the queued /pricing view while leaving /docs untouched.
    notifyHeadMutation();
    globalThis.document.title = "Pricing";
    notifyHeadMutation();

    // Simulate the next route's URL and <title> committing before React runs
    // the previous pathname effect's cleanup: the MutationObserver microtask
    // must see the location change, disconnect, and leave /pricing untouched.
    t.mock.timers.tick(500);
    globalThis.window.location.pathname = "/blog";
    globalThis.window.location.href = "https://langfuse.com/blog";
    globalThis.document.title = "Blog";
    notifyHeadMutation();

    // Finish the React navigation to /blog; its queued entry picks up "Blog".
    h.navigate({
      path: "/blog",
      href: "https://langfuse.com/blog",
      title: "Blog",
    });

    t.mock.timers.tick(1_000);
    h.answerBanner("granted");

    assert.equal(h.pageviews.length, 3);
    assert.equal(h.pageviews[0].properties.title, "Docs");
    assert.equal(h.pageviews[1].properties.title, "Pricing");
    assert.equal(h.pageviews[2].properties.title, "Blog");
  } finally {
    h.cleanup();
    globalThis.MutationObserver = prevMutationObserver;
  }
});

test("PostHogProvider: accept after timeout does not resend current page; next navigation is identified", (t) => {
  const t0 = new Date("2026-11-26T12:00:00.000Z");
  const h = createPostHogHarness(t, {
    initialConsent: "unknown",
    initialPath: "/docs",
    initialHref: "https://langfuse.com/docs",
    now: t0,
  });

  try {
    h.mount();
    t.mock.timers.tick(2_000);
    h.cookieYesFirstVisitLoad();
    t.mock.timers.tick(8_000);
    assert.equal(h.pageviews.length, 1);
    assert.equal(h.pageviews[0].cookieless, true);
    assert.equal(h.pageviews[0].url, "https://langfuse.com/docs");

    // Accept at t=12s: no second pageview for /docs
    t.mock.timers.tick(2_000);
    h.answerBanner("granted");
    assert.equal(h.pageviews.length, 1);
    assert.equal(h.useCaseReady, true);

    // Next navigation sends an identified pageview immediately
    t.mock.timers.tick(1_000);
    h.navigate({ path: "/pricing", href: "https://langfuse.com/pricing" });
    assert.equal(h.pageviews.length, 2);
    assert.equal(h.pageviews[1].cookieless, false);
    assert.equal(h.pageviews[1].url, "https://langfuse.com/pricing");
  } finally {
    h.cleanup();
  }
});

test("PostHogProvider: returning visitor with stored consent sends identified pageview immediately, and revoke switches next nav to cookieless without resend", (t) => {
  const t0 = new Date("2026-11-26T12:00:00.000Z");
  const h = createPostHogHarness(t, {
    initialConsent: "granted",
    initialPath: "/docs",
    initialHref: "https://langfuse.com/docs",
    now: t0,
  });

  try {
    h.mount();

    assert.equal(h.fakePosthog.config.cookieless_mode, "on_reject");
    assert.equal(h.fakePosthog.config.persistence, "cookie");
    assert.equal("capture_heatmaps" in h.fakePosthog.config, false);
    assert.equal("capture_dead_clicks" in h.fakePosthog.config, false);
    assert.equal("capture_exceptions" in h.fakePosthog.config, false);
    assert.equal(h.useCaseReady, true);

    // Immediate identified pageview at t=0, no exit listeners or wait timer
    assert.equal(h.pageviews.length, 1);
    assert.equal(h.pageviews[0].cookieless, false);
    assert.equal(h.pageviews[0].capturedAt.getTime(), t0.getTime());
    assert.equal(h.docListeners.get("visibilitychange")?.size ?? 0, 0);
    assert.equal(h.winListeners.get("pagehide")?.size ?? 0, 0);

    // Revoke after granting: cleans up storage, no resend for /docs
    h.sessionStore.set("ph_phc_test_key_window_id", "win-2");
    h.sessionStore.set("ph_phc_test_key_primary_window_exists", "true");
    h.calls.length = 0;
    h.setConsent("denied");
    h.dispatchDoc("cookieyes_consent_update");

    assert.equal(h.explicitStatus, "pending");
    assert.equal(h.fakePosthog.config.cookieless_mode, "always");
    assert.equal(h.fakePosthog.config.persistence, "memory");
    assert.equal(h.useCaseReady, false);
    assert.equal(h.sessionStore.size, 0);
    assert.equal(h.pageviews.length, 1);
    assert.deepEqual(h.calls, [
      ["opt_out_capturing"],
      ["clear_opt_in_out_capturing"],
      [
        "set_config",
        {
          disable_session_recording: true,
          autocapture: false,
          capture_heatmaps: false,
          capture_dead_clicks: false,
          capture_exceptions: false,
          disable_surveys: true,
          cookieless_mode: "always",
          persistence: "memory",
        },
      ],
    ]);

    // Next navigation is cookieless immediately
    h.navigate({ path: "/pricing", href: "https://langfuse.com/pricing" });
    assert.equal(h.pageviews.length, 2);
    assert.equal(h.pageviews[1].cookieless, true);
    assert.equal(h.pageviews[1].url, "https://langfuse.com/pricing");
  } finally {
    h.cleanup();
  }
});

test("PostHogProvider: returning visitor who rejected earlier sends cookieless pageview immediately with no delay or opt-out flag", (t) => {
  const t0 = new Date("2026-11-26T12:00:00.000Z");
  const h = createPostHogHarness(t, {
    initialConsent: "denied",
    initialPath: "/docs",
    initialHref: "https://langfuse.com/docs",
    now: t0,
  });

  try {
    h.mount();

    assert.equal(h.fakePosthog.config.cookieless_mode, "always");
    assert.equal(h.fakePosthog.config.persistence, "memory");
    assert.equal(h.explicitStatus, "pending");
    assert.equal(h.pageviews.length, 1);
    assert.equal(h.pageviews[0].cookieless, true);
    assert.equal(h.pageviews[0].capturedAt.getTime(), t0.getTime());
    assert.equal(h.docListeners.get("visibilitychange")?.size ?? 0, 0);
    assert.equal(h.winListeners.get("pagehide")?.size ?? 0, 0);
  } finally {
    h.cleanup();
  }
});

test("PostHogProvider expires a leftover ph_*_posthog cookie when starting in memory mode without consent", () => {
  const prevKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  process.env.NEXT_PUBLIC_POSTHOG_KEY = "phc_test_key";
  const cookieWrites = [];

  try {
    let cookieValue =
      "ph_phc_test_key_posthog=%7B%22distinct_id%22%3A%22old%22%7D";
    globalThis.window = {
      location: { hostname: "docs.langfuse.com", protocol: "https:" },
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    globalThis.document = {
      get cookie() {
        return cookieValue;
      },
      set cookie(v) {
        cookieWrites.push(v);
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    globalThis.sessionStorage = { removeItem: () => {} };

    const mini = createMiniReact();
    const fakePosthog = {
      config: null,
      init: (_key, options) => {
        fakePosthog.config = { ...options };
        options.loaded(fakePosthog);
      },
      has_opted_in_capturing: () => false,
      get_explicit_consent_status: () => "pending",
      opt_in_capturing: () => {},
      opt_out_capturing: () => {},
      clear_opt_in_out_capturing: () => {},
      set_config: () => {},
      capture: () => {},
      debug: () => {},
    };

    const mod = load(
      compile("components/analytics/PostHogProvider.tsx"),
      (name) => {
        if (name === "react") return mini.hooks;
        if (name === "react/jsx-runtime")
          return {
            jsx: (type, props) => ({ type, props }),
            jsxs: (type, props) => ({ type, props }),
          };
        if (name === "next/navigation") return { usePathname: () => "/docs" };
        if (name === "posthog-js")
          return { __esModule: true, default: fakePosthog };
        if (name === "posthog-js/react")
          return { PostHogProvider: ({ children }) => children };
        if (name === "@/components/analytics/common-room")
          return { crPageView: () => {} };
        if (name === "@/components/analytics/UseCaseAnalytics")
          return { UseCaseAnalytics: () => null };
        if (name === "@/lib/cookie-consent")
          return { readAnalyticsConsent: () => "denied" };
        throw Error(name);
      },
    );

    mini.render(() => mod.PostHogProvider({ children: null }));
    assert.equal(fakePosthog.config.persistence, "memory");
    assert.deepEqual(cookieWrites, [
      "ph_phc_test_key_posthog=; Max-Age=0; Path=/; SameSite=Lax; Secure",
      "ph_phc_test_key_posthog=; Max-Age=0; Path=/; Domain=.docs.langfuse.com; SameSite=Lax; Secure",
      "ph_phc_test_key_posthog=; Max-Age=0; Path=/; Domain=.langfuse.com; SameSite=Lax; Secure",
    ]);

    // When no ph_*_posthog cookie exists, zero cookie writes occur
    cookieWrites.length = 0;
    cookieValue = "cookieyes-consent=action:no,analytics:no";
    const miniClean = createMiniReact();
    const modClean = load(
      compile("components/analytics/PostHogProvider.tsx"),
      (name) => {
        if (name === "react") return miniClean.hooks;
        if (name === "react/jsx-runtime")
          return {
            jsx: (type, props) => ({ type, props }),
            jsxs: (type, props) => ({ type, props }),
          };
        if (name === "next/navigation") return { usePathname: () => "/docs" };
        if (name === "posthog-js")
          return { __esModule: true, default: fakePosthog };
        if (name === "posthog-js/react")
          return { PostHogProvider: ({ children }) => children };
        if (name === "@/components/analytics/common-room")
          return { crPageView: () => {} };
        if (name === "@/components/analytics/UseCaseAnalytics")
          return { UseCaseAnalytics: () => null };
        if (name === "@/lib/cookie-consent")
          return { readAnalyticsConsent: () => "unknown" };
        throw Error(name);
      },
    );
    miniClean.render(() => modClean.PostHogProvider({ children: null }));
    assert.deepEqual(cookieWrites, []);
    miniClean.unmount();
    mini.unmount();
  } finally {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.sessionStorage;
    if (prevKey === undefined) delete process.env.NEXT_PUBLIC_POSTHOG_KEY;
    else process.env.NEXT_PUBLIC_POSTHOG_KEY = prevKey;
  }
});

test("crPageView only reports SPA pageviews while analytics consent is granted", () => {
  let consentState = "granted";
  let pageCalls = 0;

  globalThis.window = {
    signals: {
      page: () => {
        pageCalls += 1;
      },
    },
  };

  try {
    const mod = load(
      compile("components/analytics/common-room.tsx"),
      (name) => {
        if (name === "next/script") return { default: "Script" };
        if (name === "react/jsx-runtime") {
          return { jsx: (type, props) => ({ type, props }) };
        }
        if (name === "@/lib/cookie-consent") {
          return { readAnalyticsConsent: () => consentState };
        }
        throw Error(name);
      },
    );

    mod.crPageView();
    assert.equal(pageCalls, 1);

    consentState = "denied";
    mod.crPageView();
    assert.equal(pageCalls, 1);

    consentState = "unknown";
    mod.crPageView();
    assert.equal(pageCalls, 1);
  } finally {
    delete globalThis.window;
  }
});

test("ClickIdPersistence removes _gcl_ls and li_adsId on denied and leaves storage untouched on unknown", () => {
  let consentState = "unknown";
  const listeners = {};
  const cookiesWritten = [];
  const localStore = new Map([
    ["_gcl_ls", "google-click"],
    ["li_adsId", "linkedin-id"],
    ["unrelated", "keep"],
  ]);

  globalThis.window = {
    location: {
      hostname: "langfuse.com",
      protocol: "https:",
      search: "?gclid=abc123",
    },
  };
  globalThis.document = {
    addEventListener: (type, fn) => {
      listeners[type] = fn;
    },
    removeEventListener: () => {},
    set cookie(v) {
      cookiesWritten.push(v);
    },
  };
  globalThis.localStorage = {
    removeItem: (k) => localStore.delete(k),
  };

  try {
    const mod = load(
      compile("components/analytics/ClickIdPersistence.tsx"),
      (name) => {
        if (name === "react") return { useEffect: (fn) => fn() };
        if (name === "@/lib/cookie-consent") {
          return { readAdvertisementConsent: () => consentState };
        }
        throw Error(name);
      },
    );

    mod.ClickIdPersistence();
    assert.equal(cookiesWritten.length, 0);
    assert.equal(localStore.has("_gcl_ls"), true);
    assert.equal(localStore.has("li_adsId"), true);

    consentState = "denied";
    listeners.cookieyes_consent_update();
    assert.equal(localStore.has("_gcl_ls"), false);
    assert.equal(localStore.has("li_adsId"), false);
    assert.equal(localStore.get("unrelated"), "keep");
    assert.ok(cookiesWritten.some((c) => c.startsWith("lf_gclid=;")));

    // Storage errors are swallowed
    globalThis.localStorage = {
      removeItem() {
        throw Error("blocked");
      },
    };
    assert.doesNotThrow(() => listeners.cookieyes_consent_update());
  } finally {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.localStorage;
  }
});

test("CookieSettingsButton invokes revisitCkyConsent or falls back to /cookie-policy", async () => {
  const pushed = [];
  let revisitCalls = 0;

  const mod = load(
    compile("components/layout/CookieSettingsButton.tsx"),
    (name) => {
      if (name === "next/navigation") {
        return { useRouter: () => ({ push: (href) => pushed.push(href) }) };
      }
      if (name === "react/jsx-runtime") {
        return { jsx: (type, props) => ({ type, props }) };
      }
      if (name === "@/components/ui/text") return { Text: "span" };
      if (name === "@/lib/cookie-consent") return cookieConsent;
      if (name === "@/lib/utils") {
        return { cn: (...parts) => parts.filter(Boolean).join(" ") };
      }
      throw Error(name);
    },
  );

  try {
    globalThis.window = {};
    globalThis.document = { getElementById: () => null };
    const el = mod.CookieSettingsButton({});
    assert.equal(el.type, "button");
    assert.equal(el.props.type, "button");

    // CookieYes unavailable -> navigate to /cookie-policy
    await el.props.onClick();
    assert.deepEqual(pushed, ["/cookie-policy"]);

    // CookieYes available -> call revisitCkyConsent
    globalThis.window.revisitCkyConsent = () => {
      revisitCalls += 1;
    };
    await el.props.onClick();
    assert.equal(revisitCalls, 1);
    assert.deepEqual(pushed, ["/cookie-policy"]);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("Inkeep settings disable Google Fonts, treat functional storage as necessary, gate analytical privacy preferences on consent, and InkeepSearchBar preserves base theme settings", () => {
  const prevKey = process.env.NEXT_PUBLIC_INKEEP_API_KEY;
  process.env.NEXT_PUBLIC_INKEEP_API_KEY = "inkeep_test_key";
  let analyticsState = "unknown";
  const listeners = {};

  try {
    const mini = createMiniReact();
    const useInkeepSettings = load(
      compile("components/inkeep/useInkeepSettings.ts"),
      (name) => {
        if (name === "react") return mini.hooks;
        if (name === "next-themes")
          return { useTheme: () => ({ resolvedTheme: "light" }) };
        if (name === "posthog-js/react")
          return { usePostHog: () => ({ capture: () => {} }) };
        if (name === "@/lib/cookie-consent") {
          return {
            readAnalyticsConsent: () => analyticsState,
          };
        }
        throw Error(name);
      },
    ).default;

    globalThis.document = {
      addEventListener: (type, fn) => {
        listeners[type] = fn;
      },
      removeEventListener: () => {},
    };

    const settings = mini.render(() => useInkeepSettings());
    assert.equal(settings.baseSettings.theme?.disableLoadingDefaultFont, true);
    // Before consent: functional storage stays on, analytics are opted out
    assert.deepEqual(settings.baseSettings.privacyPreferences, {
      optOutFunctionalCookies: false,
      optOutAnalyticalCookies: true,
      optOutAllAnalytics: true,
    });
    assert.match(
      settings.baseSettings.theme?.fontFamily?.body ?? "",
      /var\(--font-inter\)/,
    );

    // Denied analytics keeps analytics opted out
    analyticsState = "denied";
    listeners.cookieyes_consent_update();
    const denied = mini.render(() => useInkeepSettings());
    assert.deepEqual(denied.baseSettings.privacyPreferences, {
      optOutFunctionalCookies: false,
      optOutAnalyticalCookies: true,
      optOutAllAnalytics: true,
    });

    // Granting analytics enables analytical cookies and Inkeep analytics
    analyticsState = "granted";
    listeners.cookieyes_consent_update();
    const bothGranted = mini.render(() => useInkeepSettings());
    assert.deepEqual(bothGranted.baseSettings.privacyPreferences, {
      optOutFunctionalCookies: false,
      optOutAnalyticalCookies: false,
      optOutAllAnalytics: false,
    });

    let capturedSearchBarProps = null;
    const searchBarMod = load(
      compile("components/inkeep/InkeepSearchBar.tsx"),
      (name) => {
        if (name === "next/dynamic") {
          return () => (props) => {
            capturedSearchBarProps = props;
            return null;
          };
        }
        if (name === "react/jsx-runtime") {
          return {
            jsx: (type, props) => {
              if (typeof type === "function") type(props);
              return { type, props };
            },
          };
        }
        if (name === "./useInkeepSettings") {
          return {
            __esModule: true,
            default: () => mini.render(() => useInkeepSettings()),
          };
        }
        if (name === "@/components/ui/button") return { Button: () => null };
        if (name === "lucide-react") return { Search: () => null };
        throw Error(name);
      },
    );

    searchBarMod.default({});
    assert.equal(
      capturedSearchBarProps.baseSettings.theme.disableLoadingDefaultFont,
      true,
    );
    assert.match(
      capturedSearchBarProps.baseSettings.theme.fontFamily.body,
      /var\(--font-inter\)/,
    );
    assert.ok(Array.isArray(capturedSearchBarProps.baseSettings.theme.styles));
  } finally {
    delete globalThis.document;
    if (prevKey === undefined) delete process.env.NEXT_PUBLIC_INKEEP_API_KEY;
    else process.env.NEXT_PUBLIC_INKEEP_API_KEY = prevKey;
  }
});

test("Reo component loads static.reo.dev and initializes with the Langfuse client ID", () => {
  const inits = [];
  globalThis.window = {
    Reo: {
      init: (cfg) => inits.push(cfg),
    },
  };

  try {
    const mod = load(compile("components/analytics/reo.tsx"), (name) => {
      if (name === "next/script") return { default: "Script" };
      if (name === "react/jsx-runtime") {
        return { jsx: (type, props) => ({ type, props }) };
      }
      throw Error(name);
    });

    const el = mod.Reo();
    assert.equal(el.props.id, "reo");
    assert.equal(el.props.src, "https://static.reo.dev/myreo786/reo.js");
    assert.equal(el.props.strategy, "afterInteractive");
    el.props.onLoad();
    assert.deepEqual(inits, [{ clientID: "38b2e79cdb32fa7" }]);
  } finally {
    delete globalThis.window;
  }
});

test("reportGoogleAdsConversion requires advertisement consent even when window.gtag is defined pre-consent", () => {
  let adConsent = "unknown";
  const gtagCalls = [];

  globalThis.window = {
    gtag: (...args) => gtagCalls.push(args),
  };

  try {
    const mod = load(compile("lib/google-ads.ts"), (name) => {
      if (name === "@/lib/cookie-consent") {
        return { readAdvertisementConsent: () => adConsent };
      }
      throw Error(name);
    });

    mod.reportGoogleAdsConversion(mod.GOOGLE_ADS_CONVERSIONS.launchApp, {
      value: 1,
      currency: "USD",
    });
    assert.deepEqual(gtagCalls, []);

    adConsent = "denied";
    mod.reportGoogleAdsConversion(mod.GOOGLE_ADS_CONVERSIONS.launchApp, {
      value: 1,
      currency: "USD",
    });
    assert.deepEqual(gtagCalls, []);

    adConsent = "granted";
    mod.reportGoogleAdsConversion(mod.GOOGLE_ADS_CONVERSIONS.launchApp, {
      value: 1,
      currency: "USD",
    });
    assert.deepEqual(gtagCalls, [
      [
        "event",
        "conversion",
        {
          send_to: "AW-10855791654/Lb8RCKvkmqkcEKb4uLgo",
          transport_type: "beacon",
          value: 1,
          currency: "USD",
        },
      ],
    ]);

    // Revoking advertisement consent suppresses subsequent conversions
    adConsent = "denied";
    mod.reportGoogleAdsConversion(
      mod.GOOGLE_ADS_CONVERSIONS.talkToUsFormSubmit,
    );
    assert.equal(gtagCalls.length, 1);
  } finally {
    delete globalThis.window;
  }
});

test("RootLayout renders Consent Mode defaults first in <head> and loads CookieYes after them with next/script in production, and removes GTM", () => {
  const layoutSource = readFileSync(
    new URL("../app/layout.tsx", import.meta.url),
    "utf8",
  );
  const pkgSource = readFileSync(
    new URL("../package.json", import.meta.url),
    "utf8",
  );
  assert.equal(layoutSource.includes("GTM-NGLK4TZX"), false);
  assert.equal(layoutSource.includes("googletagmanager.com/gtm.js"), false);
  assert.equal(layoutSource.includes("GoogleTagManager"), false);
  assert.equal(layoutSource.includes("@next/third-parties"), false);
  assert.equal(pkgSource.includes("@next/third-parties"), false);

  const prevNodeEnv = process.env.NODE_ENV;
  const noop = () => null;
  const NextScript = () => null;
  const loadLayout = () =>
    load(compile("app/layout.tsx"), (name) => {
      if (name === "next/script") {
        return { __esModule: true, default: NextScript };
      }
      if (name === "react/jsx-runtime") {
        return {
          Fragment: Symbol.for("react.fragment"),
          jsx: (type, props) => ({ type, props }),
          jsxs: (type, props) => ({ type, props }),
        };
      }
      if (name === "next/font/local" || name === "next/font/google") {
        return {
          __esModule: true,
          default: () => ({ variable: "" }),
          Inter: () => ({ variable: "" }),
        };
      }
      if (name === "@/lib/og-url") {
        return {
          buildDefaultSiteOgImageUrl: () => "https://langfuse.com/og.png",
          SITE_DEFAULT_OG_DESCRIPTION: "Langfuse",
        };
      }
      if (name.endsWith(".css")) return {};
      return new Proxy({}, { get: () => noop });
    });

  const collectScripts = (node, out = []) => {
    if (!node || typeof node !== "object") return out;
    if (Array.isArray(node)) {
      for (const item of node) collectScripts(item, out);
      return out;
    }
    if (node.type === "script" || node.type === NextScript) out.push(node);
    if (node.props?.children) collectScripts(node.props.children, out);
    return out;
  };

  try {
    process.env.NODE_ENV = "production";
    const prodTree = loadLayout().default({ children: null });
    const headNode = prodTree.props.children.find((el) => el?.type === "head");
    assert.ok(headNode, "Expected <head> element in RootLayout");

    const headScripts = collectScripts(headNode);
    assert.equal(headScripts.length, 2);
    assert.equal(headScripts[0].type, "script");
    assert.equal(headScripts[0].props.id, "consent-defaults");
    assert.equal(headScripts[1].type, NextScript);
    assert.equal(headScripts[1].props.id, "cookieyes");
    assert.equal(
      headScripts[1].props.src,
      "https://cdn-cookieyes.com/client_data/40247147630c6589ad01a874/script.js",
    );
    assert.equal(headScripts[1].props.strategy, "afterInteractive");

    // Execute the inline consent-defaults script in an isolated browser-like global
    const runDefaults = (cookie) => {
      const sandbox = { document: { cookie } };
      sandbox.window = sandbox;
      vm.runInNewContext(
        headScripts[0].props.dangerouslySetInnerHTML.__html,
        sandbox,
      );
      assert.equal(typeof sandbox.gtag, "function");
      return JSON.parse(
        JSON.stringify(sandbox.dataLayer.map((args) => Array.from(args))),
      );
    };
    const defaults = [
      [
        "consent",
        "default",
        {
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
          analytics_storage: "denied",
          functionality_storage: "denied",
          personalization_storage: "denied",
          security_storage: "granted",
          wait_for_update: 2000,
        },
      ],
      ["set", "url_passthrough", true],
    ];
    assert.deepEqual(runDefaults("other=1"), defaults);

    // A stored CookieYes choice is applied before gtag.js can load, because
    // CookieYes itself loads after hydration.
    assert.deepEqual(
      runDefaults(
        "a=1; cookieyes-consent=consentid:abc,consent:yes,action:yes,necessary:yes,functional:no,analytics:yes,performance:no,advertisement:yes,other:no; b=2",
      ),
      [
        ...defaults,
        [
          "consent",
          "update",
          {
            ad_storage: "granted",
            ad_user_data: "granted",
            ad_personalization: "granted",
            analytics_storage: "granted",
            functionality_storage: "denied",
            personalization_storage: "denied",
            security_storage: "granted",
          },
        ],
      ],
    );
    assert.deepEqual(
      runDefaults(
        "cookieyes-consent=consentid:abc,consent:no,action:yes,necessary:yes,functional:no,analytics:no,performance:no,advertisement:no,other:no",
      ).at(-1),
      [
        "consent",
        "update",
        {
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
          analytics_storage: "denied",
          functionality_storage: "denied",
          personalization_storage: "denied",
          security_storage: "granted",
        },
      ],
    );

    process.env.NODE_ENV = "development";
    const devTree = loadLayout().default({ children: null });
    const devHead = devTree.props.children.find((el) => el?.type === "head");
    assert.deepEqual(collectScripts(devHead), []);
  } finally {
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
  }
});

test("readFunctionalConsent reads the functional category with the same semantics as analytics", () => {
  try {
    globalThis.window = {};
    globalThis.document = { cookie: "" };
    assert.equal(cookieConsent.readFunctionalConsent(), "unknown");

    // Pre-answer cookie written by CookieYes before the visitor chooses
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:no,action:no,necessary:yes,functional:no,analytics:no,advertisement:no";
    assert.equal(cookieConsent.readFunctionalConsent(), "unknown");

    // First visit as real CookieYes reports it: defaults and an empty action
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:no,action:,necessary:yes,functional:no,analytics:no,performance:no,advertisement:no,other:no";
    assert.equal(cookieConsent.readFunctionalConsent(), "unknown");

    // Returning visitor who allowed functional only, before CookieYes loads
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:yes,action:yes,necessary:yes,functional:yes,analytics:no,advertisement:no";
    assert.equal(cookieConsent.readFunctionalConsent(), "granted");
    assert.equal(cookieConsent.readAnalyticsConsent(), "denied");

    // Answered, functional off, other categories on
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:yes,action:yes,necessary:yes,functional:no,analytics:yes,advertisement:yes";
    assert.equal(cookieConsent.readFunctionalConsent(), "denied");

    // A live grant wins over a cookie that has not been rewritten yet
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: { functional: true, analytics: false },
      isUserActionCompleted: true,
    });
    assert.equal(cookieConsent.readFunctionalConsent(), "granted");

    // A live withdrawal wins over a stale cookie grant
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:yes,action:yes,necessary:yes,functional:yes,analytics:no";
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: { functional: false, analytics: false },
      isUserActionCompleted: true,
    });
    assert.equal(cookieConsent.readFunctionalConsent(), "denied");

    // Live defaults before any answer do not count as a denial
    globalThis.document.cookie =
      "cookieyes-consent=consentid:abc,consent:no,action:,necessary:yes,functional:no";
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: { functional: false },
      isUserActionCompleted: false,
    });
    assert.equal(cookieConsent.readFunctionalConsent(), "unknown");

    // An API that throws is inconclusive
    globalThis.window.getCkyConsent = () => {
      throw Error("not ready");
    };
    globalThis.document.cookie = "";
    assert.equal(cookieConsent.readFunctionalConsent(), "unknown");
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("Under the opt-out law, false is an answer even before any user action", () => {
  const prevNavigator = Object.getOwnPropertyDescriptor(
    globalThis,
    "navigator",
  );
  try {
    // A pre-answer cookie must not hide the live opt-out answer
    globalThis.document = {
      cookie:
        "cookieyes-consent=consentid:abc,consent:no,action:,necessary:yes,functional:no,analytics:no,advertisement:no",
    };
    globalThis.window = {
      getCkyConsent: () => ({
        activeLaw: "ccpa",
        categories: { functional: false, analytics: false },
        isUserActionCompleted: false,
      }),
    };
    assert.equal(cookieConsent.readAnalyticsConsent(), "denied");
    assert.equal(cookieConsent.readFunctionalConsent(), "denied");
    assert.equal(cookieConsent.readActiveLaw(), "ccpa");

    // Granted by default before any action
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "ccpa",
      categories: { functional: true, analytics: true },
      isUserActionCompleted: false,
    });
    assert.equal(cookieConsent.readAnalyticsConsent(), "granted");
    assert.equal(cookieConsent.readFunctionalConsent(), "granted");

    // GDPR defaults before any action stay unanswered
    globalThis.window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: { functional: false, analytics: false },
      isUserActionCompleted: false,
    });
    assert.equal(cookieConsent.readAnalyticsConsent(), "unknown");
    assert.equal(cookieConsent.readActiveLaw(), "gdpr");

    globalThis.window = {};
    assert.equal(cookieConsent.readActiveLaw(), undefined);

    for (const [value, expected] of [
      [true, true],
      [false, false],
      [undefined, false],
    ]) {
      Object.defineProperty(globalThis, "navigator", {
        value: { globalPrivacyControl: value },
        configurable: true,
      });
      assert.equal(cookieConsent.hasGlobalPrivacyControl(), expected);
    }
  } finally {
    if (prevNavigator)
      Object.defineProperty(globalThis, "navigator", prevNavigator);
    else delete globalThis.navigator;
    delete globalThis.window;
    delete globalThis.document;
  }
});

function createCkyToggleDocument(toggles) {
  const elements = toggles.map(({ id, checked = false, disabled = false }) => ({
    id,
    checked,
    disabled,
  }));
  return {
    elements,
    byId: (id) => elements.find((el) => el.id === id),
    document: {
      getElementById: (id) => elements.find((el) => el.id === id) ?? null,
      querySelectorAll: (selector) => {
        const prefix = selector.match(/^input\[id\^="(.+)"\]$/)?.[1];
        if (!prefix) throw Error(`Unexpected selector ${selector}`);
        return elements.filter((el) => el.id.startsWith(prefix));
      },
    },
  };
}

test("grantConsentCategory turns on only the requested category, keeps the others as they are, and saves through accept_partial", () => {
  const actions = [];
  let revisits = 0;
  const dom = createCkyToggleDocument([
    { id: "ckySwitchnecessary", checked: true, disabled: true },
    { id: "ckySwitchfunctional" },
    { id: "ckySwitchanalytics", checked: true },
    { id: "ckySwitchperformance" },
    { id: "ckySwitchadvertisement" },
    { id: "ckySwitchother", checked: true },
    // A banner with category checkboxes also counts these as consent
    { id: "ckyCategoryDirectanalytics", checked: true },
    { id: "ckyCategoryDirectfunctional" },
  ]);

  try {
    globalThis.document = dom.document;
    globalThis.window = {
      getCkyConsent: () => ({
        activeLaw: "gdpr",
        categories: {
          necessary: true,
          functional: false,
          analytics: false,
          performance: true,
          advertisement: false,
          other: false,
        },
        isUserActionCompleted: true,
      }),
      performBannerAction: (action) => actions.push(action),
      revisitCkyConsent: () => {
        revisits += 1;
      },
    };

    assert.equal(cookieConsent.grantConsentCategory("functional"), "granted");
    assert.deepEqual(actions, ["accept_partial"]);
    assert.equal(revisits, 0);
    assert.equal(dom.byId("ckySwitchnecessary").checked, true);
    assert.equal(dom.byId("ckySwitchfunctional").checked, true);
    assert.equal(dom.byId("ckySwitchanalytics").checked, false);
    assert.equal(dom.byId("ckySwitchperformance").checked, true);
    assert.equal(dom.byId("ckySwitchadvertisement").checked, false);
    assert.equal(dom.byId("ckySwitchother").checked, false);
    assert.equal(dom.byId("ckyCategoryDirectanalytics").checked, false);
    assert.equal(dom.byId("ckyCategoryDirectfunctional").checked, true);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("grantConsentCategory opens the preference center without the toggles and reports CookieYes as unavailable without its API", () => {
  let revisits = 0;
  const actions = [];
  try {
    globalThis.document = createCkyToggleDocument([]).document;
    globalThis.window = {
      getCkyConsent: () => ({
        activeLaw: "gdpr",
        categories: { functional: false },
        isUserActionCompleted: false,
      }),
      performBannerAction: (action) => actions.push(action),
      revisitCkyConsent: () => {
        revisits += 1;
      },
    };
    assert.equal(cookieConsent.grantConsentCategory("functional"), "settings");
    assert.equal(revisits, 1);
    assert.deepEqual(actions, []);

    // Toggles present but no performBannerAction
    globalThis.document = createCkyToggleDocument([
      { id: "ckySwitchfunctional" },
    ]).document;
    delete globalThis.window.performBannerAction;
    assert.equal(cookieConsent.grantConsentCategory("functional"), "settings");
    assert.equal(revisits, 2);

    // CookieYes blocked
    globalThis.window = {};
    assert.equal(
      cookieConsent.grantConsentCategory("functional"),
      "unavailable",
    );
    assert.equal(cookieConsent.openCookieSettings(), false);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("useFunctionalConsent starts unknown, re-reads on CookieYes events, and follows a withdrawal", () => {
  const listeners = new Map();
  let state = "granted";
  globalThis.document = {
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type) => listeners.delete(type),
  };
  try {
    const mini = createMiniReact();
    const mod = load(
      compile("components/consent/useFunctionalConsent.ts"),
      (name) => {
        if (name === "react") return mini.hooks;
        if (name === "@/lib/cookie-consent")
          return { readFunctionalConsent: () => state };
        throw Error(name);
      },
    );

    // The first render (also the server render) is "unknown"; effects run after it.
    assert.equal(
      mini.render(() => mod.useFunctionalConsent()),
      "unknown",
    );
    assert.equal(
      mini.render(() => mod.useFunctionalConsent()),
      "granted",
    );
    assert.deepEqual([...listeners.keys()].sort(), [
      "cookieyes_banner_load",
      "cookieyes_consent_update",
    ]);

    state = "denied";
    listeners.get("cookieyes_consent_update")();
    assert.equal(
      mini.render(() => mod.useFunctionalConsent()),
      "denied",
    );

    state = "granted";
    listeners.get("cookieyes_banner_load")();
    assert.equal(
      mini.render(() => mod.useFunctionalConsent()),
      "granted",
    );

    mini.unmount();
    assert.equal(listeners.size, 0);
  } finally {
    delete globalThis.document;
  }
});

test("ConsentWithdrawalReload reloads once when analytics or advertisement goes from granted to denied, not on grants or the first update", async () => {
  const documentListeners = new Map();
  let reloads = 0;
  const fetched = [];
  const state = { analytics: "unknown", advertisement: "unknown" };
  const realFetch = (input, init) => {
    fetched.push({ input, keepalive: init?.keepalive === true });
    return Promise.resolve("ok");
  };
  globalThis.document = {
    addEventListener: (type, fn) => documentListeners.set(type, fn),
    removeEventListener: (type) => documentListeners.delete(type),
  };
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "navigator",
  );
  const fakeNavigator = { sendBeacon: () => true };
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: fakeNavigator,
  });
  globalThis.window = {
    fetch: realFetch,
    location: {
      reload: () => {
        reloads += 1;
      },
    },
  };
  const mount = () => {
    let cleanup;
    const mod = load(
      compile("components/analytics/ConsentWithdrawalReload.tsx"),
      (name) => {
        if (name === "react") {
          return {
            useEffect: (fn) => {
              cleanup = fn();
            },
          };
        }
        if (name === "@/lib/cookie-consent") {
          return {
            readAnalyticsConsent: () => state.analytics,
            readAdvertisementConsent: () => state.advertisement,
          };
        }
        throw Error(name);
      },
    );
    assert.equal(mod.ConsentWithdrawalReload(), null);
    return cleanup;
  };
  const update = (next) => {
    Object.assign(state, next);
    documentListeners.get("cookieyes_consent_update")();
  };

  try {
    // First visit: defaults, Accept, Reject.
    let cleanup = mount();
    update({});
    update({ analytics: "granted", advertisement: "granted" });
    assert.equal(reloads, 0, "Expected no reload on a grant");
    assert.equal(navigator.sendBeacon("https://example.com"), true);
    update({ analytics: "denied" });
    assert.equal(reloads, 1);

    // Requests that could outlive the page are refused; others still work.
    assert.equal(navigator.sendBeacon("https://api.cr-relay.com/e"), false);
    await assert.rejects(
      window.fetch("https://api.cr-relay.com/e", { keepalive: true }),
    );
    assert.equal(await window.fetch("/api/x"), "ok");
    assert.deepEqual(fetched, [{ input: "/api/x", keepalive: false }]);

    update({ advertisement: "denied" });
    assert.equal(reloads, 1, "Expected a single reload");
    cleanup();
    assert.equal(documentListeners.size, 0);

    // The first update of a page only sets the baseline, even when it denies
    // a category the stored cookie had granted.
    reloads = 0;
    Object.assign(state, { analytics: "granted", advertisement: "granted" });
    cleanup = mount();
    update({ analytics: "denied", advertisement: "denied" });
    assert.equal(reloads, 0, "Expected no reload on the first update");
    update({ analytics: "granted" });
    update({ analytics: "granted" });
    assert.equal(reloads, 0);
    update({ advertisement: "granted" });
    update({ advertisement: "denied" });
    assert.equal(
      reloads,
      1,
      "Expected a reload when advertisement is withdrawn",
    );
    cleanup();

    // "unknown" is not a withdrawal.
    reloads = 0;
    cleanup = mount();
    update({ analytics: "granted", advertisement: "granted" });
    update({ analytics: "unknown", advertisement: "unknown" });
    assert.equal(reloads, 0);
    cleanup();
  } finally {
    delete globalThis.window;
    delete globalThis.document;
    if (navigatorDescriptor) {
      Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
    } else {
      delete globalThis.navigator;
    }
  }
});

function collectElements(node, out = []) {
  if (Array.isArray(node)) {
    for (const child of node) collectElements(child, out);
  } else if (node && typeof node === "object") {
    out.push(node);
    collectElements(node.props?.children, out);
  }
  return out;
}

function collectText(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join("");
  if (node && typeof node === "object")
    return collectText(node.props?.children);
  return "";
}

// Loads ConsentEmbed with its React hooks routed to whichever mini React
// instance renders, so the outer component and the placeholder (rendered
// separately, since the JSX mock does not call function components) each keep
// their own hook state.
function loadConsentEmbed({
  consentState,
  grantResult = "granted",
  cookieYesReady = true,
  activeLaw,
  gpc = false,
}) {
  let active = createMiniReact();
  const calls = { grant: [], openSettings: 0, wait: 0 };
  const state = {
    consent: consentState,
    grantResult,
    cookieYesReady,
    activeLaw,
    gpc,
  };
  const jsx = (type, props) => ({ type, props });
  const hooks = Object.fromEntries(
    ["useState", "useRef", "useEffect"].map((hook) => [
      hook,
      (...args) => active.hooks[hook](...args),
    ]),
  );
  const mod = load(compile("components/consent/ConsentEmbed.tsx"), (name) => {
    if (name === "react") return { ...hooks, useId: () => ":r1:" };
    if (name === "react/jsx-runtime")
      return { Fragment: "Fragment", jsx, jsxs: jsx };
    if (name === "next/link") return { __esModule: true, default: "Link" };
    if (name === "@/components/ui/button") return { Button: "Button" };
    if (name === "@/lib/utils")
      return { cn: (...parts) => parts.filter(Boolean).join(" ") };
    if (name === "@/lib/cookie-consent")
      return {
        COOKIEYES_LOAD_TIMEOUT_MS: 5_000,
        waitForCookieYes: async () => {
          calls.wait += 1;
          return state.cookieYesReady;
        },
        grantConsentCategory: (category) => {
          calls.grant.push(category);
          return state.grantResult;
        },
        openCookieSettings: () => {
          calls.openSettings += 1;
          return true;
        },
        readActiveLaw: () => state.activeLaw,
        hasGlobalPrivacyControl: () => state.gpc,
      };
    if (name === "./useFunctionalConsent")
      return { useFunctionalConsent: () => state.consent };
    throw Error(name);
  });

  const embedMini = createMiniReact();
  // Renders ConsentEmbed; `onIframe` sees the iframe element before effects
  // run, standing in for React attaching the ref on commit.
  function renderEmbed(props, onIframe) {
    active = embedMini;
    return embedMini.render(() => {
      const out = mod.ConsentEmbed(props);
      const iframe = collectElements(out).find((el) => el.type === "iframe");
      if (iframe && onIframe) onIframe(iframe);
      return out;
    });
  }
  function placeholderRenderer(placeholderEl) {
    const placeholderMini = createMiniReact();
    return {
      render() {
        active = placeholderMini;
        return placeholderMini.render(() =>
          placeholderEl.type(placeholderEl.props),
        );
      },
      unmount: () => placeholderMini.unmount(),
    };
  }
  return { calls, state, renderEmbed, placeholderRenderer };
}

function fakeDocument(listeners = new Map()) {
  return {
    readyState: "complete",
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type) => listeners.delete(type),
  };
}

const SLIDES_PROPS = {
  provider: "google-slides",
  src: "https://docs.google.com/presentation/d/e/x/embed",
  title: "Slides",
  externalUrl: "https://docs.google.com/presentation/d/e/x/pub",
  aspectRatio: "16 / 9",
  allowFullScreen: true,
};

const HEX_PROPS = {
  provider: "hex",
  src: "https://app.hex.tech/x?embedded=true",
  title: "Dashboard",
  externalUrl: "https://app.hex.tech/x",
  height: 1200,
  loading: "lazy",
  children: "ATTRIBUTION",
};

test("ConsentEmbed renders a placeholder that requests nothing from the provider unless functional consent is granted", async () => {
  globalThis.document = fakeDocument();
  globalThis.window = { revisitCkyConsent: () => {} };
  try {
    for (const consentState of ["unknown", "denied"]) {
      const embed = loadConsentEmbed({ consentState });
      const tree = embed.renderEmbed(SLIDES_PROPS);
      assert.equal(
        collectElements(tree).some((el) => el.type === "iframe"),
        false,
      );
      const placeholderEl = tree.props.children;
      assert.deepEqual(placeholderEl.props.style, {
        aspectRatio: "16 / 9",
        maxHeight: 480,
      });

      const placeholder = embed.placeholderRenderer(placeholderEl);
      placeholder.render();
      const rendered = placeholder.render();
      const elements = collectElements(rendered);
      assert.equal(rendered.props.role, "region");
      assert.equal(rendered.props["aria-labelledby"], ":r1:");
      const heading = elements.find((el) => el.props?.id === ":r1:");
      assert.equal(
        collectText(heading),
        "This presentation is hosted on Google Slides",
      );
      assert.match(
        collectText(rendered),
        /Loading it lets Google set cookies and receive data such as your IP address\. To show it here, allow functional cookies\./,
      );
      // Nothing in the placeholder loads a resource
      assert.equal(
        elements.some(
          (el) =>
            ["img", "iframe", "link", "script"].includes(el.type) ||
            el.props?.src !== undefined,
        ),
        false,
      );
      const policy = elements.find((el) => el.type === "Link");
      assert.equal(policy.props.href, "/cookie-policy");
      const open = elements.find(
        (el) => el.type === "a" && el.props.href === SLIDES_PROPS.externalUrl,
      );
      assert.equal(open.props.target, "_blank");
      assert.match(collectText(open), /^Open in Google Slides ↗/);

      const buttons = elements.filter((el) => el.type === "Button");
      assert.deepEqual(
        buttons.map((b) => [b.props.type, b.props["aria-label"]]),
        [
          ["button", "Allow functional cookies"],
          ["button", "Cookie settings"],
        ],
      );
      // Both actions wait for CookieYes, which loads after hydration
      await buttons[0].props.onClick();
      assert.deepEqual(embed.calls.grant, ["functional"]);
      await buttons[1].props.onClick();
      assert.equal(embed.calls.openSettings, 1);
      assert.equal(embed.calls.wait, 2);
      placeholder.unmount();
    }

    // Tall embeds get a capped placeholder, and attribution waits for the iframe
    const embed = loadConsentEmbed({ consentState: "unknown" });
    const tall = embed.renderEmbed(HEX_PROPS);
    assert.deepEqual(tall.props.children.props.style, { minHeight: 480 });
    assert.equal(collectText(tall).includes("ATTRIBUTION"), false);
    const hexPlaceholder = embed
      .placeholderRenderer(tall.props.children)
      .render();
    assert.match(
      collectText(hexPlaceholder),
      /This dashboard is hosted on Hex.*Loading it lets Hex Technologies set cookies.*Open on Hex ↗/,
    );
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("ConsentEmbed renders the iframe once granted, focuses it after Allow, and returns to the placeholder on withdrawal", async () => {
  globalThis.document = fakeDocument();
  globalThis.window = {};
  try {
    const embed = loadConsentEmbed({ consentState: "unknown" });
    let tree = embed.renderEmbed(HEX_PROPS);
    assert.equal(await tree.props.children.props.onAllow(), "granted");

    embed.state.consent = "granted";
    const focused = [];
    tree = embed.renderEmbed(HEX_PROPS, (iframe) => {
      iframe.props.ref.current = { focus: () => focused.push(iframe) };
    });
    const iframe = collectElements(tree).find((el) => el.type === "iframe");
    assert.equal(iframe.props.src, HEX_PROPS.src);
    assert.equal(iframe.props.title, HEX_PROPS.title);
    assert.equal(iframe.props.loading, "lazy");
    assert.deepEqual(iframe.props.style, { height: 1200 });
    assert.equal(collectText(tree).includes("ATTRIBUTION"), true);
    assert.deepEqual(focused, [iframe]);

    // Withdrawal unmounts the iframe and brings the placeholder back
    embed.state.consent = "denied";
    tree = embed.renderEmbed(HEX_PROPS);
    assert.equal(
      collectElements(tree).some((el) => el.type === "iframe"),
      false,
    );
    assert.equal(typeof tree.props.children.props.onAllow, "function");

    // Consent granted elsewhere (banner, preference center) does not move focus
    embed.state.consent = "granted";
    const unrequested = [];
    embed.renderEmbed(HEX_PROPS, (el) => {
      el.props.ref.current = { focus: () => unrequested.push(el) };
    });
    assert.deepEqual(unrequested, []);

    // Neither does an Allow that only opened the preference center
    const viaSettings = loadConsentEmbed({
      consentState: "unknown",
      grantResult: "settings",
    });
    const settingsTree = viaSettings.renderEmbed(HEX_PROPS);
    assert.equal(await settingsTree.props.children.props.onAllow(), "settings");
    viaSettings.state.consent = "granted";
    const settingsFocus = [];
    viaSettings.renderEmbed(HEX_PROPS, (el) => {
      el.props.ref.current = { focus: () => settingsFocus.push(el) };
    });
    assert.deepEqual(settingsFocus, []);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("ConsentEmbed placeholder hides its buttons when CookieYes does not load", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const docListeners = new Map();
  globalThis.document = fakeDocument(docListeners);
  globalThis.window = {
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  try {
    const embed = loadConsentEmbed({ consentState: "unknown" });
    const tree = embed.renderEmbed({
      provider: "google-sheets",
      src: "https://docs.google.com/spreadsheets/d/e/x/pubhtml",
      title: "Sheet",
      externalUrl: "https://docs.google.com/spreadsheets/d/e/x/pubhtml",
      height: 600,
    });
    const placeholder = embed.placeholderRenderer(tree.props.children);
    const buttonsOf = (node) =>
      collectElements(node).filter((el) => el.type === "Button");

    // Server render and the wait for CookieYes show the buttons
    assert.equal(buttonsOf(placeholder.render()).length, 2);
    t.mock.timers.tick(4_999);
    assert.equal(buttonsOf(placeholder.render()).length, 2);

    t.mock.timers.tick(1);
    const blocked = placeholder.render();
    assert.equal(buttonsOf(blocked).length, 0);
    assert.match(
      collectText(blocked),
      /Cookie settings are unavailable, possibly because a browser extension blocks them\./,
    );
    assert.match(collectText(blocked), /Open in Google Sheets/);

    // A late CookieYes load brings the buttons back
    globalThis.window.revisitCkyConsent = () => {};
    docListeners.get("cookieyes_banner_load")();
    assert.equal(buttonsOf(placeholder.render()).length, 2);
    placeholder.unmount();
    assert.equal(docListeners.size, 0);
  } finally {
    t.mock.timers.reset();
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("ConsentEmbed placeholder shows CookieYes as unavailable when a click finds it blocked", async () => {
  globalThis.document = fakeDocument();
  globalThis.window = { revisitCkyConsent: () => {} };
  try {
    const embed = loadConsentEmbed({
      consentState: "unknown",
      grantResult: "unavailable",
      cookieYesReady: false,
    });
    const tree = embed.renderEmbed(SLIDES_PROPS);
    const placeholder = embed.placeholderRenderer(tree.props.children);
    placeholder.render();
    const allow = collectElements(placeholder.render()).find(
      (el) => el.props?.["aria-label"] === "Allow functional cookies",
    );
    await allow.props.onClick();
    assert.equal(
      collectElements(placeholder.render()).some((el) => el.type === "Button"),
      false,
    );
    placeholder.unmount();
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("ConsentEmbed placeholder under the opt-out law opens the cookie settings, and with GPC shows no buttons", async () => {
  const docListeners = new Map();
  globalThis.document = fakeDocument(docListeners);
  globalThis.window = { revisitCkyConsent: () => {} };
  try {
    const buttonsOf = (node) =>
      collectElements(node).filter((el) => el.type === "Button");

    // Opt-out without GPC: one button, which opens the settings
    const optOut = loadConsentEmbed({
      consentState: "denied",
      activeLaw: "ccpa",
    });
    const placeholder = optOut.placeholderRenderer(
      optOut.renderEmbed(SLIDES_PROPS).props.children,
    );
    // Server render shows the default (opt-in) buttons
    assert.equal(buttonsOf(placeholder.render()).length, 2);
    const rendered = placeholder.render();
    const buttons = buttonsOf(rendered);
    assert.deepEqual(
      buttons.map((b) => [b.props.variant, b.props["aria-label"]]),
      [[undefined, "Cookie settings"]],
    );
    assert.equal(collectText(buttons[0]), "Cookie settings");
    await buttons[0].props.onClick();
    assert.equal(optOut.calls.openSettings, 1);
    assert.deepEqual(optOut.calls.grant, []);
    assert.match(
      collectText(rendered),
      /address\. To show it here, turn off Do Not Sell or Share in Cookie settings\./,
    );
    assert.doesNotMatch(collectText(rendered), /allow functional cookies/);
    placeholder.unmount();

    // Opt-out with GPC: the GPC message, no buttons, the external link stays
    const gpc = loadConsentEmbed({
      consentState: "denied",
      activeLaw: "ccpa",
      gpc: true,
    });
    const gpcPlaceholder = gpc.placeholderRenderer(
      gpc.renderEmbed(SLIDES_PROPS).props.children,
    );
    gpcPlaceholder.render();
    const gpcRendered = gpcPlaceholder.render();
    assert.equal(buttonsOf(gpcRendered).length, 0);
    assert.match(
      collectText(gpcRendered),
      /Your browser's Global Privacy Control setting is on, so this content is not loaded here\./,
    );
    assert.doesNotMatch(collectText(gpcRendered), /To show it here/);
    assert.ok(
      collectElements(gpcRendered).some(
        (el) => el.type === "a" && el.props.href === SLIDES_PROPS.externalUrl,
      ),
    );
    gpcPlaceholder.unmount();

    // GPC under the opt-in law changes nothing
    const gdprGpc = loadConsentEmbed({
      consentState: "unknown",
      activeLaw: "gdpr",
      gpc: true,
    });
    const gdprPlaceholder = gdprGpc.placeholderRenderer(
      gdprGpc.renderEmbed(SLIDES_PROPS).props.children,
    );
    gdprPlaceholder.render();
    assert.deepEqual(
      buttonsOf(gdprPlaceholder.render()).map((b) => b.props["aria-label"]),
      ["Allow functional cookies", "Cookie settings"],
    );
    gdprPlaceholder.unmount();
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("ConsentEmbed placeholder picks up the opt-out law once CookieYes loads", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const docListeners = new Map();
  globalThis.document = fakeDocument(docListeners);
  globalThis.window = {
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  try {
    const embed = loadConsentEmbed({ consentState: "unknown" });
    const placeholder = embed.placeholderRenderer(
      embed.renderEmbed(SLIDES_PROPS).props.children,
    );
    placeholder.render();
    const labels = () =>
      collectElements(placeholder.render())
        .filter((el) => el.type === "Button")
        .map((b) => b.props["aria-label"]);
    assert.deepEqual(labels(), ["Allow functional cookies", "Cookie settings"]);

    embed.state.activeLaw = "ccpa";
    embed.state.consent = "denied";
    globalThis.window.revisitCkyConsent = () => {};
    docListeners.get("cookieyes_banner_load")();
    assert.deepEqual(labels(), ["Cookie settings"]);
    placeholder.unmount();
  } finally {
    t.mock.timers.reset();
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("waitForCookieYes waits for the CookieYes banner, not its loader script", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const prevNodeEnv = process.env.NODE_ENV;
  const docListeners = new Map();
  const errorFrom = (id) => ({ target: { id } });
  globalThis.window = {};
  globalThis.document = fakeDocument(docListeners);
  try {
    // Development: CookieYes isn't loaded, so unavailable at once
    process.env.NODE_ENV = "development";
    assert.equal(await cookieConsent.waitForCookieYes(), false);

    // Production, before the script tag exists: waits for the banner
    process.env.NODE_ENV = "production";
    let pending = cookieConsent.waitForCookieYes();
    globalThis.window.revisitCkyConsent = () => {};
    docListeners.get("cookieyes_banner_load")();
    assert.equal(await pending, true);
    assert.equal(docListeners.size, 0);

    // Already loaded: available at once
    assert.equal(await cookieConsent.waitForCookieYes(), true);

    // Other resource errors don't end the wait; a CookieYes script error does
    delete globalThis.window.revisitCkyConsent;
    for (const id of ["cookieyes", "cookieyes-banner"]) {
      pending = cookieConsent.waitForCookieYes();
      docListeners.get("error")(errorFrom("other-script"));
      assert.equal(docListeners.has("cookieyes_banner_load"), true);
      docListeners.get("error")(errorFrom(id));
      assert.equal(await pending, false);
    }

    // Nothing arrives: unavailable after the timeout
    pending = cookieConsent.waitForCookieYes();
    t.mock.timers.tick(cookieConsent.COOKIEYES_LOAD_TIMEOUT_MS);
    assert.equal(await pending, false);
    assert.equal(docListeners.size, 0);

    // A CookieYes script that failed before the click: unavailable at once
    const earlyListeners = new Map();
    globalThis.document = fakeDocument(earlyListeners);
    const fresh = load(compile("lib/cookie-consent.ts"), () => ({}));
    earlyListeners.get("error")(errorFrom("cookieyes-banner"));
    assert.equal(await fresh.waitForCookieYes(), false);
  } finally {
    t.mock.timers.reset();
    if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevNodeEnv;
    delete globalThis.window;
    delete globalThis.document;
  }
});

test("check-third-party-iframes flags raw third-party iframes and allows Langfuse and YouTube nocookie", async () => {
  const { findThirdPartyIframes, isCheckedFile } =
    await import("./check-third-party-iframes.mjs");
  const hosts = (source, options) =>
    findThirdPartyIframes(source, options).map((v) => v.hostname);

  assert.deepEqual(
    hosts(`<iframe src="https://docs.google.com/presentation/d/x/embed" />`),
    ["docs.google.com"],
  );
  assert.deepEqual(
    hosts(`<IFRAME width="100%" src='https://app.hex.tech/x'></IFRAME>`),
    ["app.hex.tech"],
  );
  assert.deepEqual(
    hosts(
      `<iframe\n  title="a > b"\n  src={"https://www.youtube.com/embed/x"}\n/>`,
    ),
    ["www.youtube.com"],
  );
  // Lookalike hosts are not Langfuse
  assert.deepEqual(
    hosts(
      `<iframe src="https://evil-langfuse.com/x" /><iframe src="https://langfuse.com.evil.com/x" />`,
    ),
    ["evil-langfuse.com", "langfuse.com.evil.com"],
  );
  // A src whose host cannot be read fails closed
  assert.deepEqual(hosts(`<iframe src={EMBED_URL} />`), [null]);
  assert.deepEqual(hosts("<iframe src={`${ORIGIN}/form`} />"), [null]);
  assert.deepEqual(hosts(`<iframe title="no src" />`), [null]);

  assert.deepEqual(
    hosts(
      [
        `<iframe src="https://www.youtube-nocookie.com/embed/x?rel=0" />`,
        "<iframe src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`} />",
        `<iframe src="https://static.langfuse.com/demo" />`,
        `<iframe src="https://langfuse.com/demo" />`,
        `<iframe src="/docs/demo" />`,
      ].join("\n"),
    ),
    [],
  );

  // Documented snippets in Markdown code are not rendered
  const markdown = [
    "Embed it like this:",
    "",
    "```html",
    `<iframe src="https://docs.google.com/x"></iframe>`,
    "```",
    "",
    'Or inline: `<iframe src="https://app.hex.tech/x">`.',
    "",
    `<iframe src="https://app.hex.tech/real" />`,
  ].join("\n");
  assert.deepEqual(findThirdPartyIframes(markdown, { markdown: true }), [
    { line: 9, src: "https://app.hex.tech/real", hostname: "app.hex.tech" },
  ]);

  assert.equal(isCheckedFile("content/docs/page.mdx"), true);
  assert.equal(isCheckedFile("components/HexDashboard.tsx"), true);
  assert.equal(isCheckedFile("components/consent/ConsentEmbed.tsx"), false);
  assert.equal(isCheckedFile("components/ContactForm.tsx"), false);
  assert.equal(isCheckedFile("content/guides/cookbook/example.md"), false);
});
