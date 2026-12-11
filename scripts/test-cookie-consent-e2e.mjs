import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import zlib from "node:zlib";
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const POSTHOG_KEY = "phc_test_cookie_consent";
const POSTHOG_HOST = "https://eu.posthog.com";
const POSTHOG_COOKIE_NAME = `ph_${POSTHOG_KEY}_posthog`;
const COOKIEYES_SCRIPT_URL =
  "https://cdn-cookieyes.com/client_data/40247147630c6589ad01a874/script.js";
const GOOGLE_ADS_ID = "AW-10855791654";
const GOOGLE_ADS_TAG_URL = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`;
const CLOUD_REGION_HOSTS = [
  "cloud.langfuse.com",
  "us.cloud.langfuse.com",
  "jp.cloud.langfuse.com",
  "hipaa.cloud.langfuse.com",
];
const EXPECTED_CONSENT_DEFAULT = [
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
];
// CookieYes's script.js is delayed so it always finishes well after
// hydration, the slowest case for every consent reader.
const COOKIEYES_DELAY_MS = 3_000;
// Scenarios use isolated browser contexts, so they can run side by side.
const SCENARIO_CONCURRENCY = 4;
const DESKTOP_CHROME_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const address = srv.address();
      const port = typeof address === "object" && address ? address.port : 3399;
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, proc, timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`Next.js server exited early with code ${proc.exitCode}`);
    }
    try {
      const res = await fetch(url, { redirect: "manual" });
      if (res.status < 500) return;
    } catch {
      // still starting
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function stopProcessTree(proc) {
  if (!proc || !proc.pid) return;
  try {
    if (process.platform === "win32") {
      proc.kill("SIGTERM");
    } else {
      process.kill(-proc.pid, "SIGTERM");
    }
  } catch {
    // already exited
  }
}

function runBuild(env) {
  return new Promise((resolve, reject) => {
    const proc = spawn(
      process.platform === "win32" ? "pnpm.cmd" : "pnpm",
      ["build"],
      {
        env,
        stdio: "inherit",
      },
    );
    proc.on("error", reject);
    proc.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`pnpm build exited with code ${code}`));
    });
  });
}

async function startLocalServer() {
  const buildEnv = {
    ...process.env,
    NEXT_PUBLIC_POSTHOG_KEY: POSTHOG_KEY,
    NEXT_PUBLIC_POSTHOG_HOST: POSTHOG_HOST,
    NEXT_TELEMETRY_DISABLED: "1",
  };

  const skipBuild =
    process.env.COOKIE_CONSENT_E2E_SKIP_BUILD === "1" &&
    fs.existsSync(path.join(process.cwd(), ".next", "BUILD_ID"));

  if (!skipBuild) {
    await runBuild(buildEnv);
  }

  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const startEnv = {
    ...process.env,
    NODE_ENV: "production",
    NEXT_TELEMETRY_DISABLED: "1",
  };

  let logs = "";
  const proc = spawn(
    process.platform === "win32" ? "pnpm.cmd" : "pnpm",
    ["exec", "next", "start", "-p", String(port), "-H", "127.0.0.1"],
    {
      env: startEnv,
      detached: process.platform !== "win32",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  proc.stdout.on("data", (chunk) => {
    logs += chunk.toString();
  });
  proc.stderr.on("data", (chunk) => {
    logs += chunk.toString();
  });

  try {
    await waitForServer(`${baseUrl}/docs`, proc);
    return { baseUrl, proc };
  } catch (err) {
    stopProcessTree(proc);
    throw new Error(
      `Failed to start Next.js production server: ${err.message}\n${logs.slice(-2000)}`,
    );
  }
}

async function launchChromium() {
  try {
    return await chromium.launch({ headless: true });
  } catch (err) {
    const candidates = [
      "/usr/local/bin/google-chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
    ];
    for (const executablePath of candidates) {
      if (fs.existsSync(executablePath)) {
        return await chromium.launch({ headless: true, executablePath });
      }
    }
    throw err;
  }
}

function decodePostHogEvents(request) {
  const url = request.url();
  const raw = request.postDataBuffer();
  if (!raw || raw.length === 0) return [];

  let text;
  const headers = request.headers();
  const isGzip =
    (raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b) ||
    url.includes("compression=gzip-js") ||
    headers["content-encoding"] === "gzip";
  if (isGzip) {
    text = zlib.gunzipSync(raw).toString("utf8");
  } else {
    text = raw.toString("utf8");
  }

  if (text.startsWith("data=")) {
    text = Buffer.from(decodeURIComponent(text.slice(5)), "base64").toString(
      "utf8",
    );
  } else if (url.includes("compression=base64")) {
    const params = new URLSearchParams(text);
    const data = params.get("data");
    if (data) text = Buffer.from(data, "base64").toString("utf8");
  }

  const parsed = JSON.parse(text);
  const batch = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed.batch)
      ? parsed.batch
      : [parsed];
  const receivedAt = Date.now();
  const resourceType = request.resourceType();
  return batch.map((ev) => ({
    event: ev.event,
    distinct_id: ev.properties?.distinct_id ?? ev.distinct_id ?? null,
    cookieless: ev.properties?.$cookieless_mode === true,
    session_id: ev.properties?.$session_id ?? null,
    current_url: ev.properties?.$current_url ?? null,
    pathname: ev.properties?.$pathname ?? null,
    host: ev.properties?.$host ?? null,
    referrer: ev.properties?.$referrer ?? null,
    title: ev.properties?.title ?? null,
    timestamp: ev.timestamp ?? null,
    receivedAt,
    resourceType,
  }));
}

function isPostHogStorageKey(key) {
  return (
    key.startsWith("ph_") ||
    key.startsWith("__ph_") ||
    key.includes(POSTHOG_KEY)
  );
}

const allGtmRequests = [];

// Pages with consent-gated embeds, and the provider each one loads.
const EMBED_PAGES = [
  {
    label: "webinar page (Google Slides)",
    path: "/resources/engineering/webinar-observability-llm-systems",
    provider: "google-slides",
    region: "This presentation is hosted on Google Slides",
    iframeSelector: 'iframe[src^="https://docs.google.com/presentation/"]',
  },
  {
    label: "metrics dashboard page (Hex)",
    path: "/handbook/chapters/why",
    provider: "hex",
    region: "This dashboard is hosted on Hex",
    iframeSelector: 'iframe[src^="https://app.hex.tech/"]',
  },
];
const EMBED_PROVIDER_DOMAINS = [
  "docs.google.com",
  "google.com",
  "hex.tech",
  "hex.site",
];
const EMBED_PROVIDER_COOKIE_URLS = [
  "https://docs.google.com",
  "https://www.google.com",
  "https://app.hex.tech",
  "https://hex.tech",
];
const EMBED_PROVIDER_COOKIES = [
  {
    host: "docs.google.com",
    setCookie: "NID=e2e; Domain=.google.com; Path=/; Secure; SameSite=None",
  },
  {
    host: "app.hex.tech",
    setCookie: "connect.sid=e2e; Path=/; Secure; HttpOnly; SameSite=None",
  },
];

function parseUrl(raw) {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

function isHostOrSubdomain(raw, domain) {
  const parsed = parseUrl(raw);
  if (!parsed) return false;
  return parsed.hostname === domain || parsed.hostname.endsWith(`.${domain}`);
}

function isGtmUrl(raw) {
  const parsed = parseUrl(raw);
  if (!parsed) return false;
  if (
    isHostOrSubdomain(raw, "googletagmanager.com") &&
    parsed.pathname.startsWith("/gtm.js")
  ) {
    return true;
  }
  return parsed.searchParams.get("id")?.startsWith("GTM-") ?? false;
}

async function createIsolatedContext(browser, baseUrl, options = {}) {
  const {
    cookieyesCookie,
    initialConsent,
    cookieyesScriptBody,
    cookieyesBannerBody,
    blockCookieYes = false,
    holdCookieYes = false,
    realGtag = false,
    gpc = false,
  } = options;
  const context = await browser.newContext({
    locale: "de-DE",
    userAgent: DESKTOP_CHROME_UA,
  });

  if (cookieyesCookie) {
    await context.addCookies([
      {
        name: "cookieyes-consent",
        value: cookieyesCookie,
        url: baseUrl,
      },
    ]);
  }

  await context.addInitScript(
    ({ consent, firstVisitPending, gpc }) => {
      if (gpc) {
        Object.defineProperty(navigator, "globalPrivacyControl", {
          get: () => true,
          configurable: true,
        });
      }
      // posthog-js treats navigator.webdriver === true and "HeadlessChrome" in
      // navigator.userAgentData.brands (present in Playwright's headless shell)
      // as bots and drops events; override only inside this E2E context so real
      // PostHog capture runs without weakening production bot filtering.
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      Object.defineProperty(navigator, "userAgentData", {
        get: () => ({
          brands: [
            { brand: "Chromium", version: "130" },
            { brand: "Google Chrome", version: "130" },
          ],
          mobile: false,
          platform: "macOS",
        }),
        configurable: true,
      });
      window.__cookieWrites = [];
      const desc = Object.getOwnPropertyDescriptor(
        Document.prototype,
        "cookie",
      );
      Object.defineProperty(document, "cookie", {
        get() {
          return desc.get.call(this);
        },
        set(v) {
          window.__cookieWrites.push(String(v).split(";")[0]);
          return desc.set.call(this, v);
        },
        configurable: true,
      });
      window.__beaconUrls = [];
      if (typeof navigator.sendBeacon === "function") {
        const origSendBeacon = navigator.sendBeacon.bind(navigator);
        navigator.sendBeacon = function (url, data) {
          window.__beaconUrls.push(String(url));
          return origSendBeacon(url, data);
        };
      }
      if (consent) {
        window.getCkyConsent = () => consent;
      }
      // CookieYes loads after hydration, so the first-visit stub counts as
      // pending from the start, not only once its script runs.
      if (firstVisitPending) {
        window.__ckyFirstVisitPending = true;
      }
      // CookieYes pushes a Consent Mode update to dataLayer when its banner
      // loads and after every choice (banner.js: `gtag("consent", "update", …)`).
      window.__ckyConsentModeUpdate = (categories) => {
        if (!Array.isArray(window.dataLayer)) return;
        const value = (granted) => (granted ? "granted" : "denied");
        (function () {
          window.dataLayer.push(arguments);
        })("consent", "update", {
          ad_storage: value(categories.advertisement),
          ad_user_data: value(categories.advertisement),
          ad_personalization: value(categories.advertisement),
          analytics_storage: value(categories.analytics),
          functionality_storage: value(categories.functional),
          personalization_storage: value(categories.functional),
          security_storage: "granted",
        });
        window.dataLayer.push({ event: "cookie_consent_update" });
      };
    },
    {
      consent: initialConsent ?? null,
      gpc,
      firstVisitPending:
        !blockCookieYes &&
        Boolean(cookieyesScriptBody?.includes("__ckyFirstVisitPending")),
    },
  );

  const capturedEvents = [];
  const requestedUrls = [];
  let resolvePostHogInit;
  let posthogInitAt = null;
  const posthogInitPromise = new Promise((resolve) => {
    resolvePostHogInit = resolve;
  });
  const fulfilledSignInRegions = new Set();
  let releaseCookieYes = () => {};
  const cookieyesGate = holdCookieYes
    ? new Promise((resolve) => {
        releaseCookieYes = resolve;
      })
    : null;

  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = request.url();

    if (url.startsWith(baseUrl)) {
      await route.continue();
      return;
    }

    requestedUrls.push(url);
    if (isGtmUrl(url)) {
      allGtmRequests.push(url);
    }
    const parsed = new URL(url);
    const corsHeaders = {
      "access-control-allow-origin": baseUrl,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "*",
    };

    if (
      parsed.hostname === "eu.posthog.com" ||
      parsed.hostname.endsWith(".posthog.com")
    ) {
      if (request.method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: corsHeaders });
        return;
      }

      if (parsed.pathname.includes("/config.js")) {
        if (posthogInitAt === null) {
          posthogInitAt = Date.now();
          resolvePostHogInit(posthogInitAt);
        }
        await route.fulfill({
          status: 200,
          headers: corsHeaders,
          contentType: "application/javascript",
          body: `window._POSTHOG_REMOTE_CONFIG = window._POSTHOG_REMOTE_CONFIG || {}; window._POSTHOG_REMOTE_CONFIG[${JSON.stringify(POSTHOG_KEY)}] = { config: { autocapture_opt_out: false, heatmaps: false, captureDeadClicks: false, autocaptureExceptions: false, sessionRecording: false, surveys: false } };`,
        });
        return;
      }

      if (
        parsed.pathname.startsWith("/e") ||
        parsed.pathname.startsWith("/batch") ||
        parsed.pathname.startsWith("/capture")
      ) {
        try {
          capturedEvents.push(...decodePostHogEvents(request));
        } catch (err) {
          throw new Error(
            `Failed to decode intercepted PostHog event payload from ${url}: ${err.message}`,
          );
        }
        await route.fulfill({
          status: 200,
          headers: corsHeaders,
          contentType: "application/json",
          body: JSON.stringify({ status: 1 }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        headers: corsHeaders,
        contentType: parsed.pathname.endsWith(".js")
          ? "application/javascript"
          : "application/json",
        body: parsed.pathname.endsWith(".js") ? "" : "{}",
      });
      return;
    }

    if (
      parsed.hostname === "cdn-cookieyes.com" ||
      parsed.hostname.endsWith(".cookieyes.com")
    ) {
      // Second stage, requested by the stubbed script.js like the real one.
      if (parsed.pathname.endsWith("/banner.js")) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        await route.fulfill({
          status: 200,
          contentType: "application/javascript",
          body: cookieyesBannerBody ?? "",
        });
        return;
      }
      if (cookieyesGate) {
        await cookieyesGate;
      } else {
        await new Promise((resolve) => setTimeout(resolve, COOKIEYES_DELAY_MS));
      }
      if (blockCookieYes) {
        await route.abort("blockedbyclient");
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: cookieyesScriptBody ?? "",
      });
      return;
    }

    // The real gtag.js, so its hits carry the `gcd` consent state.
    if (realGtag && url.startsWith(GOOGLE_ADS_TAG_URL)) {
      const response = await route.fetch();
      await route.fulfill({ response });
      return;
    }

    // Cloud region sign-in probes from ConversionTracker: respond signed-out.
    if (
      (parsed.hostname === "cloud.langfuse.com" ||
        parsed.hostname.endsWith(".cloud.langfuse.com")) &&
      parsed.pathname === "/api/auth/session"
    ) {
      await route.fulfill({
        status: 200,
        headers: corsHeaders,
        contentType: "application/json",
        body: "{}",
      });
      fulfilledSignInRegions.add(parsed.hostname);
      return;
    }

    // Embed provider documents set the cookies the real ones do, so a
    // pre-consent load would show up in the cookie jar.
    const embedCookie = EMBED_PROVIDER_COOKIES.find(({ host }) =>
      isHostOrSubdomain(url, host),
    );
    if (embedCookie && request.resourceType() === "document") {
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        headers: { "set-cookie": embedCookie.setCookie },
        body: "<!doctype html><title>embed stub</title>",
      });
      return;
    }

    if (
      parsed.hostname === "cdn.cr-relay.com" &&
      parsed.pathname.endsWith("/signals.js")
    ) {
      await route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: COMMON_ROOM_SIGNALS_STUB,
      });
      return;
    }

    // Stub all remaining non-local third-party requests so tests are
    // deterministic and never reach external services.
    const isScript =
      parsed.pathname.endsWith(".js") || parsed.pathname.includes("/gtag/js");
    await route.fulfill({
      status: 200,
      contentType: isScript ? "application/javascript" : "text/plain",
      body: "",
    });
  });

  // posthog-js invokes the `loaded` callback (which queues the landing
  // $pageview and arms the 10s hold timer) synchronously before
  // RemoteConfigLoader requests `/config.js`. Waiting on that request yields a
  // causal upper bound on PostHog init, independent of hydration timing after
  // `window.load`.
  async function waitForPostHogInit(timeoutMs = 15_000) {
    if (posthogInitAt !== null) return posthogInitAt;
    let timer;
    try {
      return await Promise.race([
        posthogInitPromise,
        new Promise((_, reject) => {
          timer = setTimeout(
            () =>
              reject(new Error("Timed out waiting for PostHog to initialize")),
            timeoutMs,
          );
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  const page = await context.newPage();
  return {
    context,
    page,
    capturedEvents,
    requestedUrls,
    waitForPostHogInit,
    fulfilledSignInRegions,
    releaseCookieYes,
  };
}

function assertNoGtm(requestedUrls, label) {
  const gtmRequests = requestedUrls.filter(isGtmUrl);
  assert.deepEqual(
    gtmRequests,
    [],
    `Expected no GTM requests on ${label}, got: ${JSON.stringify(gtmRequests)}`,
  );
}

async function waitForSignInProbe(page, fulfilledSignInRegions) {
  const probed = await waitForCondition(
    () => CLOUD_REGION_HOSTS.every((host) => fulfilledSignInRegions.has(host)),
    10_000,
  );
  assert.ok(
    probed,
    `Expected all cloud region sign-in probes (${CLOUD_REGION_HOSTS.join(", ")}) to run, got: ${JSON.stringify([...fulfilledSignInRegions])}`,
  );
  // Wait for Chromium's renderer to receive every region's response and settle
  // fetch().then(r => r.json()) so ConversionTracker's snapshot is resolved.
  await page.waitForFunction(
    (hosts) => {
      const names = new Set(
        performance.getEntriesByType("resource").map((entry) => entry.name),
      );
      return hosts.every((host) =>
        names.has(`https://${host}/api/auth/session`),
      );
    },
    CLOUD_REGION_HOSTS,
    { timeout: 10_000 },
  );
  await page.evaluate(
    () => new Promise((resolve) => setTimeout(() => setTimeout(resolve, 0), 0)),
  );
}

async function clickLaunchAppCta(page) {
  await page.evaluate(() => {
    let btn = document.getElementById("e2e-launch-app-cta");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "e2e-launch-app-cta";
      btn.type = "button";
      btn.setAttribute("data-launch-app-cta", "true");
      btn.textContent = "Launch app";
      document.body.appendChild(btn);
    }
  });
  await page.locator("#e2e-launch-app-cta").click();
}

async function readDataLayerEntries(page) {
  return page.evaluate(() =>
    Array.isArray(window.dataLayer)
      ? window.dataLayer.map((entry) =>
          Array.isArray(entry) ||
          (entry && typeof entry === "object" && "length" in entry)
            ? Array.from(entry)
            : entry,
        )
      : [],
  );
}

// gcd encodes each consent signal as one letter; "r" means denied by default,
// then granted by an update. The first four letters are ad_storage,
// analytics_storage, ad_user_data, and ad_personalization.
function gcdValues(requestedUrls) {
  return requestedUrls
    .map((u) => parseUrl(u)?.searchParams.get("gcd"))
    .filter(Boolean);
}

async function assertGcdGranted(requestedUrls, label) {
  const gotGcd = await waitForCondition(
    () => gcdValues(requestedUrls).length > 0,
    10_000,
  );
  assert.ok(
    gotGcd,
    `Expected a Google Ads hit with gcd (${label}), got: ${JSON.stringify(requestedUrls)}`,
  );
  for (const gcd of gcdValues(requestedUrls)) {
    assert.deepEqual(
      gcd.match(/[a-z]/g)?.slice(0, 4),
      ["r", "r", "r", "r"],
      `Expected gcd letters r (denied default, granted update) (${label}), got ${gcd}`,
    );
  }
  return [...new Set(gcdValues(requestedUrls))].join(", ");
}

async function waitForCondition(predicate, timeoutMs = 10_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

async function inspectStorage(page) {
  return page.evaluate(() => ({
    cookieWrites: [...(window.__cookieWrites ?? [])],
    beaconUrls: [...(window.__beaconUrls ?? [])],
    cookies: document.cookie
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => s.split("=")[0]),
    localStorageKeys: Object.keys(localStorage),
    sessionStorageKeys: Object.keys(sessionStorage),
  }));
}

async function clickAutocaptureTarget(page) {
  await page.evaluate(() => {
    let btn = document.getElementById("e2e-posthog-click-target");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "e2e-posthog-click-target";
      btn.type = "button";
      btn.textContent = "E2E click target";
      document.body.appendChild(btn);
    }
  });
  await page.locator("#e2e-posthog-click-target").click();
}

async function assertNoPostHogStorage(
  page,
  label,
  { checkWrites = true } = {},
) {
  const storage = await inspectStorage(page);
  assert.deepEqual(
    storage.cookies.filter((c) => c.startsWith("ph_")),
    [],
    `Expected no ph_* cookies on ${label}, got: ${JSON.stringify(storage.cookies)}`,
  );
  if (checkWrites) {
    assert.deepEqual(
      storage.cookieWrites.filter(
        (w) =>
          w.startsWith("ph_") ||
          w.startsWith("__ph_cookie_support_") ||
          w.startsWith("dmn_chk_"),
      ),
      [],
      `Expected no PostHog cookie writes on ${label}, got: ${JSON.stringify(storage.cookieWrites)}`,
    );
  }
  assert.deepEqual(
    storage.localStorageKeys.filter(isPostHogStorageKey),
    [],
    `Expected no PostHog localStorage keys (including __ph_opt_in_out_*) on ${label}, got: ${JSON.stringify(storage.localStorageKeys)}`,
  );
  assert.deepEqual(
    storage.sessionStorageKeys.filter(isPostHogStorageKey),
    [],
    `Expected no PostHog sessionStorage keys on ${label}, got: ${JSON.stringify(storage.sessionStorageKeys)}`,
  );
  return storage;
}

async function navigateDocsLink(page) {
  const targetPathname = await page.evaluate(() => {
    const link = Array.from(document.querySelectorAll("a[href]")).find((a) => {
      const href = a.getAttribute("href") || "";
      return (
        href.startsWith("/docs/") &&
        href !== "/docs" &&
        !href.includes("#") &&
        !href.includes("?")
      );
    });
    if (!link) throw new Error("No internal /docs/* link found to click");
    const href = link.getAttribute("href");
    link.click();
    return href;
  });
  await page.waitForURL((u) => new URL(u).pathname === targetPathname, {
    timeout: 20_000,
  });
  return targetPathname;
}

// Waits for the first-visit stub's initial events, so a test can answer the
// banner only after CookieYes has reported its defaults, as a visitor would.
async function waitForCookieYesFirstVisitEvents(page) {
  await page.waitForFunction(() => window.__ckyFirstVisitPending !== true, {
    timeout: 10_000 + COOKIEYES_DELAY_MS,
  });
}

// The visitor answers the banner (or edits it in the preference center):
// CookieYes updates its API and cookie, then fires `cookieyes_consent_update`.
async function dispatchConsentUpdate(page, { analytics }) {
  await waitForCookieYesFirstVisitEvents(page);
  await page.evaluate((granted) => {
    const optional = [
      "functional",
      "analytics",
      "performance",
      "advertisement",
      "other",
    ];
    window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories: Object.fromEntries([
        ["necessary", true],
        ...optional.map((category) => [category, granted]),
      ]),
      isUserActionCompleted: true,
    });
    const flag = granted ? "yes" : "no";
    document.cookie = `cookieyes-consent=consentid:test,consent:${flag},action:yes,necessary:yes,${optional.map((category) => `${category}:${flag}`).join(",")}; path=/`;
    window.__ckyConsentModeUpdate(window.getCkyConsent().categories);
    document.dispatchEvent(
      new CustomEvent("cookieyes_consent_update", {
        detail: {
          accepted: granted ? ["necessary", ...optional] : ["necessary"],
          rejected: granted ? [] : optional,
        },
      }),
    );
  }, analytics);
}

// Stub for the CookieYes banner script on a first visit, matching what the
// real script does: it writes its cookie with an empty `action:`, reports the
// default state (every optional category rejected, no user action), and about
// 2s after load fires `cookieyes_consent_update` with those defaults, then
// `cookieyes_banner_load`, before the visitor has done anything.
const FIRST_VISIT_COOKIEYES_SCRIPT = `(() => {
  const optional = ["functional", "analytics", "performance", "advertisement", "other"];
  const categories = Object.fromEntries([
    ["necessary", true],
    ...optional.map((category) => [category, false]),
  ]);
  document.cookie = "cookieyes-consent=consentid:test,consent:no,action:,necessary:yes," + optional.map((category) => category + ":no").join(",") + "; path=/";
  window.getCkyConsent = () => ({
    activeLaw: "gdpr",
    categories,
    isUserActionCompleted: false,
  });
  window.__ckyFirstVisitPending = true;
  const fire = () => {
    window.__ckyConsentModeUpdate(categories);
    document.dispatchEvent(
      new CustomEvent("cookieyes_consent_update", {
        detail: { accepted: ["necessary"], rejected: optional },
      }),
    );
    document.dispatchEvent(new CustomEvent("cookieyes_banner_load"));
    window.__ckyFirstVisitPending = false;
  };
  // Loaded async, so the page may already have finished loading.
  if (document.readyState === "complete") {
    setTimeout(fire, 2000);
  } else {
    window.addEventListener("load", () => setTimeout(fire, 2000));
  }
})();`;

const FIRST_VISIT_CONTEXT = {
  cookieyesScriptBody: FIRST_VISIT_COOKIEYES_SCRIPT,
};

// First visit plus the parts of the CookieYes banner that ConsentEmbed uses.
// As in production, script.js only loads banner.js, which defines the API, so
// the API appears after script.js has loaded. `revisitCkyConsent()` opens the
// preference center, and
// `performBannerAction("accept_partial")` saves each optional category as
// checked or unchecked in its `#ckySwitch{slug}` toggle, then writes the
// cookie and fires `cookieyes_consent_update`. The toggles are added with the
// banner, after load.
const FIRST_VISIT_WITH_PREFERENCES_COOKIEYES_SCRIPT = `${FIRST_VISIT_COOKIEYES_SCRIPT}
(() => {
  const banner = document.createElement("script");
  banner.id = "cookieyes-banner";
  banner.async = true;
  banner.src = ${JSON.stringify(COOKIEYES_SCRIPT_URL.replace(/script\.js$/, "banner.js"))};
  document.head.appendChild(banner);
})();`;

const FIRST_VISIT_WITH_PREFERENCES_COOKIEYES_BANNER = `(() => {
  const optional = ["functional", "analytics", "performance", "advertisement", "other"];
  window.__ckyActions = [];
  window.__ckyRevisits = 0;
  window.revisitCkyConsent = () => {
    window.__ckyRevisits += 1;
  };
  window.performBannerAction = (action) => {
    window.__ckyActions.push(action);
    const categories = { necessary: true };
    for (const slug of optional) {
      categories[slug] =
        action === "accept_all" ||
        (action === "accept_partial" &&
          document.getElementById("ckySwitch" + slug)?.checked === true);
    }
    window.getCkyConsent = () => ({
      activeLaw: "gdpr",
      categories,
      isUserActionCompleted: true,
    });
    const consent = action === "reject" ? "no" : "yes";
    document.cookie = "cookieyes-consent=consentid:test,consent:" + consent + ",action:yes,necessary:yes," + optional.map((slug) => slug + ":" + (categories[slug] ? "yes" : "no")).join(",") + "; path=/";
    window.__ckyConsentModeUpdate(categories);
    document.dispatchEvent(
      new CustomEvent("cookieyes_consent_update", {
        detail: {
          accepted: Object.keys(categories).filter((slug) => categories[slug]),
          rejected: optional.filter((slug) => !categories[slug]),
        },
      }),
    );
  };
  const addModal = () => {
    if (document.querySelector(".cky-modal")) return;
    const modal = document.createElement("div");
    modal.className = "cky-modal";
    modal.hidden = true;
    for (const slug of ["necessary", ...optional]) {
      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.id = "ckySwitch" + slug;
      toggle.checked = slug === "necessary";
      toggle.disabled = slug === "necessary";
      modal.appendChild(toggle);
    }
    document.body.appendChild(modal);
  };
  if (window.__ckyFirstVisitPending === false) {
    addModal();
  } else {
    document.addEventListener("cookieyes_banner_load", addModal, { once: true });
  }
})();`;

const FIRST_VISIT_WITH_PREFERENCES_CONTEXT = {
  cookieyesScriptBody: FIRST_VISIT_WITH_PREFERENCES_COOKIEYES_SCRIPT,
  cookieyesBannerBody: FIRST_VISIT_WITH_PREFERENCES_COOKIEYES_BANNER,
};

// CookieYes in an opt-out region ("US State Laws"): `activeLaw: "ccpa"`, every
// category granted before any action, or every category denied when the
// browser sends Global Privacy Control, with no user action either way. The
// opt-out panel has no category toggles; `revisitCkyConsent()` opens it.
// The cookie's `consent:` flag is the inverse of the categories, as written by
// the real script. After an opt-out in the panel (`action:yes` in the cookie),
// it reads the stored choice and fires no consent update, like the real script.
function optOutCookieYesScript({ gpc }) {
  const flag = gpc ? "no" : "yes";
  return `(() => {
  const optional = ["functional", "analytics", "performance", "advertisement", "other"];
  window.__ckyRevisits = 0;
  window.revisitCkyConsent = () => {
    window.__ckyRevisits += 1;
  };
  const stored = document.cookie.split("; ").find((c) => c.startsWith("cookieyes-consent="));
  if (stored && stored.includes("action:yes")) {
    const categories = Object.fromEntries([
      ["necessary", true],
      ...optional.map((category) => [category, stored.includes(category + ":yes")]),
    ]);
    window.getCkyConsent = () => ({
      activeLaw: "ccpa",
      categories,
      isUserActionCompleted: true,
    });
    window.__ckyConsentModeUpdate(categories);
    window.__ckyBannerLoadedAt = Date.now();
    document.dispatchEvent(new CustomEvent("cookieyes_banner_load"));
    return;
  }
  const categories = Object.fromEntries([
    ["necessary", true],
    ...optional.map((category) => [category, ${!gpc}]),
  ]);
  document.cookie = "cookieyes-consent=consentid:test,consent:${gpc ? "yes" : "no"},action:,necessary:yes," + optional.map((category) => category + ":${flag}").join(",") + "; path=/";
  window.getCkyConsent = () => ({
    activeLaw: "ccpa",
    categories,
    isUserActionCompleted: false,
  });
  window.__ckyConsentModeUpdate(categories);
  window.__ckyBannerLoadedAt = Date.now();
  document.dispatchEvent(
    new CustomEvent("cookieyes_consent_update", {
      detail: {
        accepted: Object.keys(categories).filter((slug) => categories[slug]),
        rejected: optional.filter((slug) => !categories[slug]),
      },
    }),
  );
  document.dispatchEvent(new CustomEvent("cookieyes_banner_load"));
})();`;
}

// Stub for Common Room's signals.js that sends to its API host on load, on
// `signals.page()`, and when the page closes, so a script that keeps running
// after a withdrawal shows up as a request to api.cr-relay.com. Playwright
// does not see requests sent while a document unloads, so the page-close
// handler also counts the beacons the browser accepted in sessionStorage,
// which survives a reload.
const COMMON_ROOM_SIGNALS_STUB = `(() => {
  const apiHost = (window.signals && window.signals._opts && window.signals._opts.apiHost) || "https://api.cr-relay.com";
  const send = (type) =>
    fetch(apiHost + "/e2e/" + type, { method: "POST", mode: "no-cors", keepalive: true, body: "{}" });
  window.signals.page = () => send("page");
  window.signals.identify = () => send("identify");
  window.signals.form = () => {};
  send("page");
  window.addEventListener("pagehide", () => {
    if (!navigator.sendBeacon(apiHost + "/e2e/pagehide", "{}")) return;
    const sent = Number(sessionStorage.getItem("e2e_common_room_beacons") || 0);
    sessionStorage.setItem("e2e_common_room_beacons", String(sent + 1));
  });
})();`;

const readCommonRoomBeacons = (page) =>
  page.evaluate(() =>
    Number(sessionStorage.getItem("e2e_common_room_beacons") || 0),
  );

function commonRoomApiRequests(requestedUrls) {
  return requestedUrls.filter((u) => isHostOrSubdomain(u, "api.cr-relay.com"));
}

// Runs `action`, which must make the page reload, and waits for the reload.
async function expectReload(page, action, label) {
  await page.evaluate(() => {
    window.__e2eBeforeReload = true;
  });
  const navigated = page.waitForEvent("framenavigated", {
    predicate: (frame) => frame === page.mainFrame(),
    timeout: 10_000,
  });
  await action().catch((err) => {
    if (!/Execution context was destroyed/.test(err.message)) throw err;
  });
  await navigated;
  await page.waitForLoadState("load");
  assert.equal(
    await page.evaluate(() => window.__e2eBeforeReload),
    undefined,
    `Expected the page to reload (${label})`,
  );
}

// Scripts the ad and analytics gates load once their category is granted.
const GATED_VENDOR_HOSTS = {
  advertisement: [
    "www.googletagmanager.com",
    "snap.licdn.com",
    "www.redditstatic.com",
    "static.ads-twitter.com",
    "pixel.byspotify.com",
  ],
  analytics: ["static.reo.dev", "cdn.cr-relay.com"],
};

function requestedGatedVendors(requestedUrls) {
  const hosts = Object.values(GATED_VENDOR_HOSTS).flat();
  return [
    ...new Set(
      requestedUrls
        .map((u) => parseUrl(u)?.hostname)
        .filter((host) => hosts.includes(host)),
    ),
  ];
}

function embedRegion(page, embedPage) {
  return page.getByRole("region", { name: embedPage.region });
}

// Scrolls the embed (or its placeholder) into view so a lazy iframe would load.
async function scrollToEmbed(page, embedPage) {
  await page
    .locator(
      `[data-consent-embed-placeholder="${embedPage.provider}"], ${embedPage.iframeSelector}`,
    )
    .first()
    .scrollIntoViewIfNeeded();
}

async function assertEmbedBlocked(
  page,
  context,
  requestedUrls,
  embedPage,
  label,
) {
  const region = embedRegion(page, embedPage);
  await region.waitFor({ state: "visible", timeout: 10_000 });
  await region.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1_500);
  assert.equal(
    await page.locator(embedPage.iframeSelector).count(),
    0,
    `Expected no ${embedPage.provider} iframe on ${label}`,
  );
  const providerRequests = requestedUrls.filter((u) =>
    EMBED_PROVIDER_DOMAINS.some((domain) => isHostOrSubdomain(u, domain)),
  );
  assert.deepEqual(
    providerRequests,
    [],
    `Expected no embed provider requests on ${label}, got: ${JSON.stringify(providerRequests)}`,
  );
  const providerCookies = await context.cookies(EMBED_PROVIDER_COOKIE_URLS);
  assert.deepEqual(
    providerCookies.map((c) => `${c.domain}:${c.name}`),
    [],
    `Expected no embed provider cookies on ${label}`,
  );
  return region;
}

async function waitForEmbedLoaded(page, context, requestedUrls, embedPage) {
  const iframe = page.locator(embedPage.iframeSelector);
  await iframe.waitFor({ state: "attached", timeout: 10_000 });
  await scrollToEmbed(page, embedPage);
  const host = new URL(await iframe.getAttribute("src")).hostname;
  const requested = await waitForCondition(
    () => requestedUrls.some((u) => isHostOrSubdomain(u, host)),
    10_000,
  );
  assert.ok(requested, `Expected a request to ${host} once the embed loads`);
  assert.equal(
    await page
      .locator(`[data-consent-embed-placeholder="${embedPage.provider}"]`)
      .count(),
    0,
    `Expected the ${embedPage.provider} placeholder to be gone`,
  );
  // The stubbed provider document sets its cookie, so the absence checks in
  // the blocked scenarios would catch a pre-consent load.
  const gotCookie = await waitForCondition(
    async () => (await context.cookies(EMBED_PROVIDER_COOKIE_URLS)).length > 0,
    5_000,
  );
  assert.ok(gotCookie, `Expected the stubbed ${host} cookie after loading`);
}

async function readConsentCookie(context, baseUrl) {
  const cookie = (await context.cookies(baseUrl)).find(
    (c) => c.name === "cookieyes-consent",
  );
  return cookie?.value ?? "";
}

const GRANTED_CONTEXT = {
  cookieyesCookie:
    "consentid:test,consent:yes,action:yes,necessary:yes,functional:yes,analytics:yes,advertisement:yes",
  initialConsent: {
    activeLaw: "gdpr",
    categories: {
      necessary: true,
      functional: true,
      analytics: true,
      advertisement: true,
    },
    isUserActionCompleted: true,
  },
};

// Returning visitor with stored consent, with CookieYes as it really loads:
// its API and its Consent Mode update only arrive once its script runs.
const RETURNING_GRANTED_COOKIEYES_SCRIPT = `(() => {
  const consent = ${JSON.stringify(GRANTED_CONTEXT.initialConsent)};
  window.getCkyConsent = () => consent;
  window.revisitCkyConsent = () => {};
  window.__ckyConsentModeUpdate(consent.categories);
  document.dispatchEvent(new CustomEvent("cookieyes_banner_load"));
})();`;

const RETURNING_GRANTED_CONTEXT = {
  cookieyesCookie: GRANTED_CONTEXT.cookieyesCookie,
  cookieyesScriptBody: RETURNING_GRANTED_COOKIEYES_SCRIPT,
  realGtag: true,
};

const DENIED_CONTEXT = {
  cookieyesCookie:
    "consentid:test,consent:no,action:yes,necessary:yes,functional:no,analytics:no,advertisement:no",
  initialConsent: {
    activeLaw: "gdpr",
    categories: {
      necessary: true,
      functional: false,
      analytics: false,
      advertisement: false,
    },
    isUserActionCompleted: true,
  },
};

async function runConcurrently(tasks, limit = SCENARIO_CONCURRENCY) {
  const queue = [...tasks];
  await Promise.all(
    Array.from({ length: Math.min(limit, queue.length) }, async () => {
      while (queue.length) await queue.shift()();
    }),
  );
}

async function run() {
  const externalBaseUrl = process.env.COOKIE_CONSENT_E2E_URL;
  const started = externalBaseUrl ? null : await startLocalServer();
  const baseUrl = externalBaseUrl ?? started.baseUrl;
  const browser = await launchChromium();

  try {
    await runConcurrently([
      ...consentScenarios(browser, baseUrl),
      ...embedScenarios(browser, baseUrl),
      ...optOutScenarios(browser, baseUrl),
    ]);

    assert.deepEqual(
      allGtmRequests,
      [],
      `Expected zero GTM requests across all scenarios, got: ${JSON.stringify(allGtmRequests)}`,
    );
  } finally {
    await browser.close();
    stopProcessTree(started?.proc);
  }
}

// Consent Mode, Google Ads, and PostHog consent scenarios.
function consentScenarios(browser, baseUrl) {
  return [
    // 8-10. Timeout scenarios, first because each waits out the 10s hold:
    // - No answer (~10s cookieless)
    // - CookieYes blocked (~10s cookieless)
    // - Accept after timeout (no resend for current page; next navigation is identified)
    async () => {
      const { context, page, capturedEvents, waitForPostHogInit } =
        await createIsolatedContext(browser, baseUrl, FIRST_VISIT_CONTEXT);
      try {
        const loadStart = Date.now();
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const posthogInitAt = await waitForPostHogInit();
        await page.waitForTimeout(
          Math.max(0, posthogInitAt + 5_000 - Date.now()),
        );
        assert.deepEqual(
          capturedEvents,
          [],
          "Expected no events at 5s while no answer",
        );

        const gotTimeout = await waitForCondition(
          () => capturedEvents.some((ev) => ev.event === "$pageview"),
          10_000,
        );
        assert.ok(gotTimeout, "Expected cookieless $pageview at ~10s");
        await clickAutocaptureTarget(page);
        await page.waitForTimeout(800);

        assert.equal(capturedEvents.length, 1);
        assert.equal(capturedEvents[0].event, "$pageview");
        assert.equal(capturedEvents[0].cookieless, true);
        assert.equal(capturedEvents[0].distinct_id, "$posthog_cookieless");
        assert.equal(capturedEvents[0].current_url, `${baseUrl}/docs`);
        assert.equal(capturedEvents[0].pathname, "/docs");
        const elapsed = capturedEvents[0].receivedAt - posthogInitAt;
        assert.ok(
          elapsed >= 9_000 && elapsed <= 15_000,
          `Expected ~10s flush on no answer, got ${elapsed}ms`,
        );
        const ts = Date.parse(capturedEvents[0].timestamp);
        assert.ok(
          ts >= loadStart - 500 && ts <= posthogInitAt + 500,
          `Expected original load timestamp (${loadStart}..${posthogInitAt}) on no answer, got ${ts}`,
        );
        await assertNoPostHogStorage(page, "no answer timeout");
        console.log("PASS: no answer (10s timeout)");
      } finally {
        await context.close();
      }
    },
    async () => {
      const {
        context,
        page,
        capturedEvents,
        requestedUrls,
        waitForPostHogInit,
      } = await createIsolatedContext(browser, baseUrl, {
        blockCookieYes: true,
      });
      try {
        const loadStart = Date.now();
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const posthogInitAt = await waitForPostHogInit();
        await page.waitForTimeout(
          Math.max(0, posthogInitAt + 5_000 - Date.now()),
        );
        assert.deepEqual(
          capturedEvents,
          [],
          "Expected no events at 5s when CookieYes is blocked",
        );

        const gotTimeout = await waitForCondition(
          () => capturedEvents.some((ev) => ev.event === "$pageview"),
          10_000,
        );
        assert.ok(
          gotTimeout,
          "Expected cookieless $pageview at ~10s when CookieYes is blocked",
        );
        await clickAutocaptureTarget(page);
        await page.waitForTimeout(800);

        assert.equal(capturedEvents.length, 1);
        assert.equal(capturedEvents[0].event, "$pageview");
        assert.equal(capturedEvents[0].cookieless, true);
        assert.equal(capturedEvents[0].distinct_id, "$posthog_cookieless");
        assert.equal(capturedEvents[0].current_url, `${baseUrl}/docs`);
        assert.equal(capturedEvents[0].pathname, "/docs");
        const elapsed = capturedEvents[0].receivedAt - posthogInitAt;
        assert.ok(
          elapsed >= 9_000 && elapsed <= 15_000,
          `Expected ~10s flush when CookieYes is blocked, got ${elapsed}ms`,
        );
        const ts = Date.parse(capturedEvents[0].timestamp);
        assert.ok(
          ts >= loadStart - 500 && ts <= posthogInitAt + 500,
          `Expected original load timestamp (${loadStart}..${posthogInitAt}) when CookieYes is blocked, got ${ts}`,
        );
        await assertNoPostHogStorage(page, "CookieYes blocked timeout");
        assertNoGtm(requestedUrls, "CookieYes blocked timeout");
        console.log("PASS: CookieYes blocked (10s timeout)");
      } finally {
        await context.close();
      }
    },
    async () => {
      const { context, page, capturedEvents, waitForPostHogInit } =
        await createIsolatedContext(browser, baseUrl, FIRST_VISIT_CONTEXT);
      try {
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        await waitForPostHogInit();
        const gotTimeout = await waitForCondition(
          () =>
            capturedEvents.some(
              (ev) => ev.event === "$pageview" && ev.cookieless === true,
            ),
          15_000,
        );
        assert.ok(gotTimeout, "Expected timeout cookieless $pageview first");

        // Accept after timeout: no second $pageview for /docs
        await dispatchConsentUpdate(page, { analytics: true });
        await page.waitForTimeout(1_000);
        assert.equal(
          capturedEvents.filter((ev) => ev.event === "$pageview").length,
          1,
          `Expected no duplicate $pageview after late accept, got: ${JSON.stringify(capturedEvents)}`,
        );
        const storage = await inspectStorage(page);
        assert.ok(storage.cookies.includes(POSTHOG_COOKIE_NAME));

        // Next navigation sends identified $pageview
        const beforeNav = capturedEvents.length;
        const nextPathname = await navigateDocsLink(page);
        const gotNext = await waitForCondition(
          () =>
            capturedEvents
              .slice(beforeNav)
              .some(
                (ev) =>
                  ev.event === "$pageview" &&
                  ev.cookieless === false &&
                  ev.pathname === nextPathname,
              ),
          6_000,
        );
        assert.ok(
          gotNext,
          `Expected identified $pageview on next nav after late accept, got: ${JSON.stringify(capturedEvents.slice(beforeNav))}`,
        );
        const nextPageview = capturedEvents
          .slice(beforeNav)
          .find((ev) => ev.event === "$pageview");
        assert.equal(nextPageview.current_url, `${baseUrl}${nextPathname}`);
        assert.notEqual(nextPageview.distinct_id, "$posthog_cookieless");
        assert.ok(nextPageview.session_id);
        console.log("PASS: accept after timeout");
      } finally {
        await context.close();
      }
    },

    // 0a. Production HTML has no GTM; Consent Mode defaults run before CookieYes in <head>,
    // no Google requests fire before consent, and pre-consent CTA clicks do not push conversions.
    async () => {
      const htmlRes = await fetch(`${baseUrl}/docs`);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.equal(
        html.includes("GTM-NGLK4TZX"),
        false,
        "Production HTML must not contain GTM-NGLK4TZX",
      );
      assert.equal(
        html.includes("googletagmanager.com/gtm.js"),
        false,
        "Production HTML must not reference googletagmanager.com/gtm.js",
      );
      const headCloseIdx = html.indexOf("</head>");
      const consentDefaultsHtmlIdx = html.indexOf('id="consent-defaults"');
      // Next.js puts its own async chunks first in <head>.
      const firstHeadScriptIdx = html.search(
        /<script\b(?![^>]*\bsrc="\/_next\/)/,
      );
      assert.ok(
        consentDefaultsHtmlIdx !== -1 && consentDefaultsHtmlIdx < headCloseIdx,
        "Expected #consent-defaults inside SSR <head>",
      );
      assert.ok(
        html.lastIndexOf("<script", consentDefaultsHtmlIdx) ===
          firstHeadScriptIdx,
        "Expected #consent-defaults to be the first script in SSR <head>",
      );
      assert.doesNotMatch(
        html,
        /<script\b[^>]*\bsrc="https:\/\/cdn-cookieyes\.com\//,
        "Expected no parser-blocking CookieYes <script> in the SSR HTML",
      );

      const { context, page, requestedUrls, fulfilledSignInRegions } =
        await createIsolatedContext(browser, baseUrl, {
          cookieyesScriptBody:
            "window.__dataLayerAtCookieYesRun = Array.isArray(window.dataLayer) ? window.dataLayer.map((e) => Array.from(e)) : null;\n" +
            "window.__cookieYesRanAt = performance.now();\n" +
            'window.__hydratedAtCookieYesRun = Object.keys(document.getElementById("consent-defaults") ?? {}).some((key) => key.startsWith("__reactFiber$"));\n' +
            FIRST_VISIT_COOKIEYES_SCRIPT,
        });
      try {
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const cookieYesRan = await waitForCondition(
          () =>
            page.evaluate(() => window.__dataLayerAtCookieYesRun !== undefined),
          6_000 + COOKIEYES_DELAY_MS,
        );
        assert.ok(cookieYesRan, "Expected CookieYes script to execute");

        const headOrder = await page.evaluate(() => {
          const defaults = document.getElementById("consent-defaults");
          const cookieYes = document.getElementById("cookieyes");
          const allScripts = Array.from(
            document.querySelectorAll("script"),
          ).map((el) => ({ id: el.id || null, src: el.src || null }));
          return {
            defaultsInHead: defaults?.parentElement === document.head,
            defaultsIsFirstHeadScript:
              Array.from(document.head.querySelectorAll("script")).find(
                (el) => !el.src.startsWith(`${window.location.origin}/_next/`),
              ) === defaults,
            cookieYes: cookieYes && {
              src: cookieYes.src,
              async: cookieYes.async,
              afterDefaults: Boolean(
                defaults &&
                defaults.compareDocumentPosition(cookieYes) &
                  Node.DOCUMENT_POSITION_FOLLOWING,
              ),
            },
            allScripts,
            dataLayerAtCookieYesRun: window.__dataLayerAtCookieYesRun,
            cookieYesRanAt: window.__cookieYesRanAt,
            hydratedAtCookieYesRun: window.__hydratedAtCookieYesRun,
          };
        });

        assert.ok(
          headOrder.defaultsInHead,
          "Expected #consent-defaults in <head>",
        );
        assert.ok(
          headOrder.defaultsIsFirstHeadScript,
          `Expected #consent-defaults to be the first script in <head>, got: ${JSON.stringify(headOrder.allScripts)}`,
        );
        assert.equal(
          headOrder.hydratedAtCookieYesRun,
          true,
          "Expected CookieYes to run after hydration",
        );
        assert.ok(
          headOrder.cookieYesRanAt >= COOKIEYES_DELAY_MS,
          `Expected CookieYes to run after the ${COOKIEYES_DELAY_MS}ms delay, ran at ${headOrder.cookieYesRanAt}ms`,
        );
        assert.deepEqual(headOrder.cookieYes, {
          src: COOKIEYES_SCRIPT_URL,
          async: true,
          afterDefaults: true,
        });
        assert.equal(
          headOrder.allScripts.some((s) => Boolean(s.src && isGtmUrl(s.src))),
          false,
          `Expected no GTM script tags in DOM, got: ${JSON.stringify(headOrder.allScripts)}`,
        );

        assert.deepEqual(
          headOrder.dataLayerAtCookieYesRun[0],
          EXPECTED_CONSENT_DEFAULT,
          `Expected first dataLayer entry before CookieYes runs to be Consent Mode default, got: ${JSON.stringify(headOrder.dataLayerAtCookieYesRun)}`,
        );
        assert.deepEqual(headOrder.dataLayerAtCookieYesRun[1], [
          "set",
          "url_passthrough",
          true,
        ]);

        await waitForSignInProbe(page, fulfilledSignInRegions);
        await clickLaunchAppCta(page);
        await page.waitForTimeout(300);
        const entriesPreConsent = await readDataLayerEntries(page);
        assert.equal(
          entriesPreConsent.some(
            (e) =>
              Array.isArray(e) && e[0] === "event" && e[1] === "conversion",
          ),
          false,
          `Expected no pre-consent Google Ads conversion in dataLayer, got: ${JSON.stringify(entriesPreConsent)}`,
        );

        assertNoGtm(requestedUrls, "undecided consent defaults");
        assert.deepEqual(
          requestedUrls.filter((u) =>
            isHostOrSubdomain(u, "googletagmanager.com"),
          ),
          [],
          `Expected zero Google requests before consent, got: ${JSON.stringify(requestedUrls)}`,
        );
        console.log(
          "PASS: Consent Mode defaults set before CookieYes in <head> and no GTM/Google pre-consent",
        );
      } finally {
        await context.close();
      }
    },

    // 0b. Reject keeps Google unrequested; Accept loads gtag.js after defaults and fires launchApp conversion.
    async () => {
      const { context, page, requestedUrls, fulfilledSignInRegions } =
        await createIsolatedContext(browser, baseUrl, FIRST_VISIT_CONTEXT);
      try {
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        await dispatchConsentUpdate(page, { analytics: false });
        await waitForSignInProbe(page, fulfilledSignInRegions);
        await clickLaunchAppCta(page);
        await page.waitForTimeout(300);

        assertNoGtm(requestedUrls, "reject Google Ads check");
        assert.deepEqual(
          requestedUrls.filter((u) =>
            isHostOrSubdomain(u, "googletagmanager.com"),
          ),
          [],
          `Expected zero Google requests after Reject, got: ${JSON.stringify(requestedUrls)}`,
        );
        const entries = await readDataLayerEntries(page);
        assert.equal(
          entries.some(
            (e) =>
              Array.isArray(e) && e[0] === "event" && e[1] === "conversion",
          ),
          false,
          `Expected no conversion event after Reject, got: ${JSON.stringify(entries)}`,
        );
      } finally {
        await context.close();
      }
    },

    async () => {
      const { context, page, requestedUrls, fulfilledSignInRegions } =
        await createIsolatedContext(browser, baseUrl, {
          ...FIRST_VISIT_CONTEXT,
          realGtag: true,
        });
      try {
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        await waitForSignInProbe(page, fulfilledSignInRegions);

        await dispatchConsentUpdate(page, { analytics: true });
        const gtagLoaded = await waitForCondition(
          () => requestedUrls.includes(GOOGLE_ADS_TAG_URL),
          6_000,
        );
        assert.ok(
          gtagLoaded,
          `Expected ${GOOGLE_ADS_TAG_URL} after Accept, got: ${JSON.stringify(requestedUrls)}`,
        );
        assertNoGtm(requestedUrls, "accept Google Ads check");

        const configured = await waitForCondition(async () => {
          const entries = await readDataLayerEntries(page);
          return entries.some(
            (e) =>
              Array.isArray(e) && e[0] === "config" && e[1] === GOOGLE_ADS_ID,
          );
        }, 6_000);
        assert.ok(configured, "Expected gtag config call after Accept");

        await clickLaunchAppCta(page);
        const entries = await readDataLayerEntries(page);
        assert.deepEqual(entries[0], EXPECTED_CONSENT_DEFAULT);
        const configIdx = entries.findIndex(
          (e) =>
            Array.isArray(e) && e[0] === "config" && e[1] === GOOGLE_ADS_ID,
        );
        assert.ok(
          configIdx > 0,
          `Expected gtag config after consent default, got: ${JSON.stringify(entries)}`,
        );
        const conversionEntry = entries.find(
          (e) =>
            Array.isArray(e) &&
            e[0] === "event" &&
            e[1] === "conversion" &&
            e[2]?.send_to === `${GOOGLE_ADS_ID}/Lb8RCKvkmqkcEKb4uLgo`,
        );
        assert.deepEqual(conversionEntry, [
          "event",
          "conversion",
          {
            send_to: `${GOOGLE_ADS_ID}/Lb8RCKvkmqkcEKb4uLgo`,
            transport_type: "beacon",
            value: 1,
            currency: "USD",
          },
        ]);

        const gcd = await assertGcdGranted(requestedUrls, "after Accept");
        console.log(
          `PASS: Google Ads tag, gcd (${gcd}), and launchApp conversion gated on advertisement consent`,
        );
      } finally {
        await context.close();
      }
    },

    // 1. Returning visitor with stored consent: identified pageview immediately, no delay.
    async () => {
      const {
        context,
        page,
        capturedEvents,
        requestedUrls,
        waitForPostHogInit,
      } = await createIsolatedContext(browser, baseUrl, GRANTED_CONTEXT);
      try {
        const startAt = Date.now();
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const posthogInitAt = await waitForPostHogInit();
        const gotPageview = await waitForCondition(
          () => capturedEvents.some((ev) => ev.event === "$pageview"),
          4_000,
        );
        assert.ok(
          gotPageview,
          `Expected immediate identified $pageview for returning granted visitor, got: ${JSON.stringify(capturedEvents)}`,
        );
        await page.waitForTimeout(500);

        const pageviews = capturedEvents.filter(
          (ev) => ev.event === "$pageview",
        );
        assert.equal(pageviews.length, 1);
        assert.equal(pageviews[0].cookieless, false);
        assert.notEqual(pageviews[0].distinct_id, "$posthog_cookieless");
        assert.ok(pageviews[0].session_id);
        assert.equal(pageviews[0].current_url, `${baseUrl}/docs`);
        assert.equal(pageviews[0].pathname, "/docs");
        assert.ok(
          pageviews[0].receivedAt - posthogInitAt < 4_000,
          `Expected immediate send (no 10s wait), took ${pageviews[0].receivedAt - posthogInitAt}ms after PostHog init`,
        );
        const ts = Date.parse(pageviews[0].timestamp);
        assert.ok(
          ts >= startAt - 1_000 && ts <= pageviews[0].receivedAt + 1_000,
        );

        await clickAutocaptureTarget(page);
        const gotAutocapture = await waitForCondition(
          () =>
            capturedEvents.some(
              (ev) => ev.event === "$autocapture" && !ev.cookieless,
            ),
          6_000,
        );
        assert.ok(gotAutocapture, "Expected $autocapture on granted consent");

        const storage = await inspectStorage(page);
        assert.ok(storage.cookies.includes(POSTHOG_COOKIE_NAME));

        // Pre-warm the first internal /docs/* link and confirm no GTM request.
        await navigateDocsLink(page);
        assertNoGtm(requestedUrls, "returning visitor with stored consent");
        console.log("PASS: returning visitor with stored consent");
      } finally {
        await context.close();
      }
    },

    // 1b. Returning visitor with stored ad consent: the stored grant reaches
    // dataLayer before gtag.js, even when CookieYes loads after it.
    async () => {
      const { context, page, requestedUrls, fulfilledSignInRegions } =
        await createIsolatedContext(
          browser,
          baseUrl,
          RETURNING_GRANTED_CONTEXT,
        );
      try {
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const configured = await waitForCondition(async () => {
          const entries = await readDataLayerEntries(page);
          return entries.some(
            (e) =>
              Array.isArray(e) && e[0] === "config" && e[1] === GOOGLE_ADS_ID,
          );
        }, 6_000);
        assert.ok(configured, "Expected gtag config for a returning visitor");
        await waitForSignInProbe(page, fulfilledSignInRegions);
        await clickLaunchAppCta(page);

        const entries = await readDataLayerEntries(page);
        assert.deepEqual(entries[0], EXPECTED_CONSENT_DEFAULT);
        const updateIdx = entries.findIndex(
          (e) => Array.isArray(e) && e[0] === "consent" && e[1] === "update",
        );
        const configIdx = entries.findIndex(
          (e) =>
            Array.isArray(e) && e[0] === "config" && e[1] === GOOGLE_ADS_ID,
        );
        assert.ok(
          updateIdx > 0 && updateIdx < configIdx,
          `Expected the stored consent update before gtag config, got: ${JSON.stringify(entries)}`,
        );
        assert.equal(entries[updateIdx][2].ad_storage, "granted");
        const gcd = await assertGcdGranted(requestedUrls, "returning visitor");
        assertNoGtm(requestedUrls, "returning visitor Google Ads check");
        console.log(
          `PASS: returning visitor's stored ad consent applied before gtag.js, gcd (${gcd})`,
        );
      } finally {
        await context.close();
      }
    },

    // 2. Returning visitor who rejected earlier: cookieless pageview immediately, no delay.
    async () => {
      const { context, page, capturedEvents, waitForPostHogInit } =
        await createIsolatedContext(browser, baseUrl, DENIED_CONTEXT);
      try {
        const startAt = Date.now();
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const posthogInitAt = await waitForPostHogInit();
        const gotPageview = await waitForCondition(
          () => capturedEvents.some((ev) => ev.event === "$pageview"),
          4_000,
        );
        assert.ok(
          gotPageview,
          `Expected immediate cookieless $pageview for returning denied visitor, got: ${JSON.stringify(capturedEvents)}`,
        );
        await clickAutocaptureTarget(page);
        await page.waitForTimeout(800);

        assert.equal(capturedEvents.length, 1);
        assert.equal(capturedEvents[0].event, "$pageview");
        assert.equal(capturedEvents[0].cookieless, true);
        assert.equal(capturedEvents[0].distinct_id, "$posthog_cookieless");
        assert.equal(capturedEvents[0].current_url, `${baseUrl}/docs`);
        assert.equal(capturedEvents[0].pathname, "/docs");
        assert.ok(
          capturedEvents[0].receivedAt - posthogInitAt < 4_000,
          `Expected immediate send (no 10s wait), took ${capturedEvents[0].receivedAt - posthogInitAt}ms after PostHog init`,
        );
        const ts = Date.parse(capturedEvents[0].timestamp);
        assert.ok(
          ts >= startAt - 1_000 && ts <= capturedEvents[0].receivedAt + 1_000,
        );
        await assertNoPostHogStorage(page, "returning denied visitor");
        console.log("PASS: returning visitor who rejected earlier");
      } finally {
        await context.close();
      }
    },

    // 3. Accept 5s after load, after CookieYes's initial default consent update: exactly one identified $pageview with original load timestamp and URL; no cookieless pageview.
    async () => {
      const { context, page, capturedEvents, waitForPostHogInit } =
        await createIsolatedContext(browser, baseUrl, FIRST_VISIT_CONTEXT);
      try {
        const loadStart = Date.now();
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const posthogInitAt = await waitForPostHogInit();
        await waitForCookieYesFirstVisitEvents(page);
        await page.waitForTimeout(
          Math.max(0, posthogInitAt + 5_000 - Date.now()),
        );
        assert.deepEqual(
          capturedEvents,
          [],
          "Expected zero events while waiting for consent choice",
        );
        await assertNoPostHogStorage(page, "undecided before accept");

        const acceptAt = Date.now();
        await dispatchConsentUpdate(page, { analytics: true });
        const gotPageview = await waitForCondition(
          () => capturedEvents.some((ev) => ev.event === "$pageview"),
          6_000,
        );
        assert.ok(gotPageview, "Expected identified $pageview after accept");
        await page.waitForTimeout(800);

        const pageviews = capturedEvents.filter(
          (ev) => ev.event === "$pageview",
        );
        assert.equal(
          pageviews.length,
          1,
          `Expected exactly one $pageview on accept within 10s, got: ${JSON.stringify(pageviews)}`,
        );
        assert.equal(pageviews[0].cookieless, false);
        assert.notEqual(pageviews[0].distinct_id, "$posthog_cookieless");
        assert.ok(pageviews[0].session_id);
        assert.equal(pageviews[0].current_url, `${baseUrl}/docs`);
        assert.equal(pageviews[0].pathname, "/docs");
        const ts = Date.parse(pageviews[0].timestamp);
        assert.ok(
          ts >= loadStart - 500 &&
            ts <= posthogInitAt + 500 &&
            ts <= acceptAt - 1_000,
          `Expected original load timestamp (${loadStart}..${posthogInitAt}, well before accept ${acceptAt}), got ${ts}`,
        );

        const storage = await inspectStorage(page);
        assert.ok(storage.cookies.includes(POSTHOG_COOKIE_NAME));
        console.log("PASS: accept 5s after load");
      } finally {
        await context.close();
      }
    },

    // 4. Reject 5s after load, after CookieYes's initial default consent update: exactly one cookieless $pageview, sent on the reject, with original timestamp and URL.
    async () => {
      const { context, page, capturedEvents, waitForPostHogInit } =
        await createIsolatedContext(browser, baseUrl, FIRST_VISIT_CONTEXT);
      try {
        const loadStart = Date.now();
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const posthogInitAt = await waitForPostHogInit();
        await waitForCookieYesFirstVisitEvents(page);
        await page.waitForTimeout(
          Math.max(0, posthogInitAt + 5_000 - Date.now()),
        );
        assert.deepEqual(capturedEvents, []);

        const rejectAt = Date.now();
        await dispatchConsentUpdate(page, { analytics: false });
        const gotPageview = await waitForCondition(
          () => capturedEvents.some((ev) => ev.event === "$pageview"),
          6_000,
        );
        assert.ok(gotPageview, "Expected cookieless $pageview after reject");
        await clickAutocaptureTarget(page);
        await page.waitForTimeout(800);

        assert.equal(capturedEvents.length, 1);
        assert.equal(capturedEvents[0].event, "$pageview");
        assert.equal(capturedEvents[0].cookieless, true);
        assert.equal(capturedEvents[0].distinct_id, "$posthog_cookieless");
        assert.equal(capturedEvents[0].current_url, `${baseUrl}/docs`);
        assert.equal(capturedEvents[0].pathname, "/docs");
        assert.ok(
          capturedEvents[0].receivedAt >= rejectAt,
          `Expected the cookieless $pageview to be sent on the reject (${rejectAt}), got ${capturedEvents[0].receivedAt}`,
        );
        const ts = Date.parse(capturedEvents[0].timestamp);
        assert.ok(
          ts >= loadStart - 500 &&
            ts <= posthogInitAt + 500 &&
            ts <= rejectAt - 1_000,
          `Expected original load timestamp (${loadStart}..${posthogInitAt}, well before reject ${rejectAt}), got ${ts}`,
        );
        await assertNoPostHogStorage(page, "reject within 10s");
        console.log("PASS: reject 5s after load");
      } finally {
        await context.close();
      }
    },

    // 5. Page hidden (visibilitychange) or left (pagehide) before 10s: one cookieless $pageview via beacon.
    ...["visibilitychange", "pagehide"].map((exitKind) => async () => {
      const { context, page, capturedEvents, waitForPostHogInit } =
        await createIsolatedContext(browser, baseUrl, FIRST_VISIT_CONTEXT);
      try {
        const loadStart = Date.now();
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const posthogInitAt = await waitForPostHogInit();
        await waitForCookieYesFirstVisitEvents(page);
        await page.waitForTimeout(500);
        assert.deepEqual(capturedEvents, []);

        const exitAt = Date.now();
        await page.evaluate((kind) => {
          if (kind === "visibilitychange") {
            Object.defineProperty(document, "visibilityState", {
              configurable: true,
              get: () => "hidden",
            });
            document.dispatchEvent(new Event("visibilitychange"));
          } else {
            window.dispatchEvent(new PageTransitionEvent("pagehide"));
          }
        }, exitKind);

        const gotBeacon = await waitForCondition(
          () => capturedEvents.some((ev) => ev.event === "$pageview"),
          6_000,
        );
        assert.ok(
          gotBeacon,
          `Expected cookieless $pageview via beacon on ${exitKind}`,
        );
        await page.waitForTimeout(500);

        assert.equal(capturedEvents.length, 1);
        assert.equal(capturedEvents[0].event, "$pageview");
        assert.equal(capturedEvents[0].cookieless, true);
        assert.equal(capturedEvents[0].distinct_id, "$posthog_cookieless");
        assert.equal(capturedEvents[0].current_url, `${baseUrl}/docs`);
        assert.equal(capturedEvents[0].pathname, "/docs");
        const ts = Date.parse(capturedEvents[0].timestamp);
        assert.ok(
          ts >= loadStart - 500 &&
            ts <= posthogInitAt + 500 &&
            ts <= exitAt - 800,
          `Expected original load timestamp (${loadStart}..${posthogInitAt}, before exit ${exitAt}) on ${exitKind}, got ${ts}`,
        );

        const storage = await assertNoPostHogStorage(page, exitKind);
        assert.ok(
          storage.beaconUrls.some((u) => isHostOrSubdomain(u, "posthog.com")),
          `Expected navigator.sendBeacon call to PostHog on ${exitKind}, got: ${JSON.stringify(storage.beaconUrls)}`,
        );
        console.log(`PASS: page exit before 10s (${exitKind})`);
      } finally {
        await context.close();
      }
    }),

    // 6. Client-side navigation during the wait, then accept: two identified pageviews with own URLs and timestamps in order.
    async () => {
      const { context, page, capturedEvents, waitForPostHogInit } =
        await createIsolatedContext(browser, baseUrl, FIRST_VISIT_CONTEXT);
      try {
        const loadStart = Date.now();
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        const posthogInitAt = await waitForPostHogInit();
        const firstTitle = await page.title();
        await page.waitForTimeout(1_000);
        assert.deepEqual(capturedEvents, []);

        const navStart = Date.now();
        const secondPathname = await navigateDocsLink(page);
        const titleChanged = await waitForCondition(async () => {
          const title = await page.title();
          return Boolean(title) && title !== firstTitle;
        }, 5_000);
        assert.ok(
          titleChanged,
          `Expected page title to change from ${JSON.stringify(firstTitle)} after SPA navigation`,
        );
        // Yield a macrotask so PostHogProvider's passive [pathname] effect has
        // queued the second pageview before we record navEnd.
        await page.evaluate(
          () => new Promise((resolve) => setTimeout(resolve, 0)),
        );
        const navEnd = Date.now();
        const secondTitle = await page.title();
        assert.notEqual(
          secondTitle,
          firstTitle,
          `Expected distinct page titles across SPA navigation, both were ${JSON.stringify(firstTitle)}`,
        );
        await waitForCookieYesFirstVisitEvents(page);
        await page.waitForTimeout(Math.max(0, navEnd + 1_000 - Date.now()));
        assert.deepEqual(
          capturedEvents,
          [],
          "Expected both pageviews queued while consent is still unknown",
        );

        const acceptAt = Date.now();
        await dispatchConsentUpdate(page, { analytics: true });
        const gotBoth = await waitForCondition(
          () =>
            capturedEvents.filter((ev) => ev.event === "$pageview").length >= 2,
          6_000,
        );
        assert.ok(
          gotBoth,
          `Expected 2 identified $pageviews after SPA nav + accept, got: ${JSON.stringify(capturedEvents)}`,
        );
        await page.waitForTimeout(800);

        const pageviews = capturedEvents.filter(
          (ev) => ev.event === "$pageview",
        );
        assert.equal(pageviews.length, 2);
        assert.equal(pageviews[0].cookieless, false);
        assert.equal(pageviews[0].pathname, "/docs");
        assert.equal(pageviews[0].current_url, `${baseUrl}/docs`);
        assert.equal(
          pageviews[0].title,
          firstTitle,
          `Expected first queued $pageview to keep its original title ${JSON.stringify(firstTitle)}, got ${JSON.stringify(pageviews[0].title)}`,
        );
        assert.ok(pageviews[0].session_id);

        assert.equal(pageviews[1].cookieless, false);
        assert.equal(pageviews[1].pathname, secondPathname);
        assert.equal(pageviews[1].current_url, `${baseUrl}${secondPathname}`);
        assert.equal(
          pageviews[1].title,
          secondTitle,
          `Expected second queued $pageview to keep its original title ${JSON.stringify(secondTitle)}, got ${JSON.stringify(pageviews[1].title)}`,
        );
        assert.ok(pageviews[1].session_id);

        const ts0 = Date.parse(pageviews[0].timestamp);
        const ts1 = Date.parse(pageviews[1].timestamp);
        assert.ok(
          ts0 >= loadStart - 500 && ts0 <= posthogInitAt + 500,
          `Expected first pageview timestamp near load (${loadStart}..${posthogInitAt}), got ${ts0}`,
        );
        assert.ok(
          ts1 > ts0 &&
            ts1 >= navStart - 500 &&
            ts1 <= navEnd + 500 &&
            ts1 <= acceptAt - 500,
          `Expected second pageview timestamp (${ts1}) after first (${ts0}), near nav (${navStart}..${navEnd}), and before accept (${acceptAt})`,
        );

        const storage = await inspectStorage(page);
        assert.ok(storage.cookies.includes(POSTHOG_COOKIE_NAME));
        console.log("PASS: client-side navigation during wait then accept");
      } finally {
        await context.close();
      }
    },

    // 7. Revoke after granting: cookie removed, no resend for current page, next navigation is cookieless.
    async () => {
      const { context, page, capturedEvents, waitForPostHogInit } =
        await createIsolatedContext(browser, baseUrl, GRANTED_CONTEXT);
      try {
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        await waitForPostHogInit();
        const gotInitial = await waitForCondition(
          () =>
            capturedEvents.some(
              (ev) => ev.event === "$pageview" && !ev.cookieless,
            ),
          6_000,
        );
        assert.ok(gotInitial);
        let storage = await inspectStorage(page);
        assert.ok(storage.cookies.includes(POSTHOG_COOKIE_NAME));

        const countBeforeRevoke = capturedEvents.filter(
          (ev) => ev.event === "$pageview",
        ).length;
        await dispatchConsentUpdate(page, { analytics: false });
        await page.waitForTimeout(800);

        assert.equal(
          capturedEvents.filter((ev) => ev.event === "$pageview").length,
          countBeforeRevoke,
          "Expected no resend on revoke",
        );
        await assertNoPostHogStorage(page, "after revoke", {
          checkWrites: false,
        });

        const beforeNav = capturedEvents.length;
        const nextPathname = await navigateDocsLink(page);
        const gotCookieless = await waitForCondition(
          () =>
            capturedEvents
              .slice(beforeNav)
              .some((ev) => ev.event === "$pageview"),
          6_000,
        );
        assert.ok(gotCookieless, "Expected cookieless $pageview after revoke");
        await clickAutocaptureTarget(page);
        await page.waitForTimeout(800);

        const postRevoke = capturedEvents.slice(beforeNav);
        assert.equal(postRevoke.length, 1);
        assert.equal(postRevoke[0].event, "$pageview");
        assert.equal(postRevoke[0].cookieless, true);
        assert.equal(postRevoke[0].distinct_id, "$posthog_cookieless");
        assert.equal(postRevoke[0].pathname, nextPathname);
        assert.equal(postRevoke[0].current_url, `${baseUrl}${nextPathname}`);
        await assertNoPostHogStorage(page, "navigation after revoke", {
          checkWrites: false,
        });
        console.log("PASS: revoke after granting");
      } finally {
        await context.close();
      }
    },

    // 7b. Grant, then withdraw on the same page: the page reloads once, and
    // Common Room sends nothing after the withdrawal, not even on page close.
    async () => {
      const { context, page, requestedUrls } = await createIsolatedContext(
        browser,
        baseUrl,
        FIRST_VISIT_CONTEXT,
      );
      try {
        await page.goto(`${baseUrl}/docs`, { waitUntil: "load" });
        await waitForCookieYesFirstVisitEvents(page);
        await page.evaluate(() => {
          window.__e2eBeforeGrant = true;
        });
        await dispatchConsentUpdate(page, { analytics: true });
        const commonRoomSent = await waitForCondition(
          () => commonRoomApiRequests(requestedUrls).length > 0,
          10_000,
        );
        assert.ok(
          commonRoomSent,
          `Expected Common Room to send after the grant, got: ${JSON.stringify(requestedUrls)}`,
        );
        assert.equal(
          await page.evaluate(() => window.__e2eBeforeGrant),
          true,
          "Expected no reload on the first consent update or on a grant",
        );

        const withdrawnAt = requestedUrls.length;
        await expectReload(
          page,
          () => dispatchConsentUpdate(page, { analytics: false }),
          "withdraw analytics",
        );
        assert.equal(
          await readCommonRoomBeacons(page),
          0,
          "Expected no Common Room beacon while the page reloads",
        );
        await navigateDocsLink(page);
        await page.evaluate(() => {
          window.dispatchEvent(new PageTransitionEvent("pagehide"));
        });
        await page.waitForTimeout(1_500);

        const afterWithdrawal = requestedUrls.slice(withdrawnAt);
        assert.deepEqual(
          commonRoomApiRequests(afterWithdrawal),
          [],
          "Expected no Common Room requests after the withdrawal",
        );
        assert.deepEqual(
          requestedGatedVendors(afterWithdrawal),
          [],
          "Expected no ad or analytics vendor to load after the withdrawal",
        );
        console.log("PASS: withdraw after granting on the same page reloads");
      } finally {
        await context.close();
      }
    },
  ];
}

// Google and Hex embeds only load with functional consent (ConsentEmbed).
function embedScenarios(browser, baseUrl) {
  return EMBED_PAGES.flatMap((embedPage) => {
    const url = `${baseUrl}${embedPage.path}`;

    return [
      // E0. The server-rendered HTML has the placeholder and no provider iframe.
      async () => {
        const res = await fetch(url);
        assert.equal(res.status, 200);
        const html = await res.text();
        assert.ok(
          html.includes(
            `data-consent-embed-placeholder="${embedPage.provider}"`,
          ),
          `Expected the ${embedPage.provider} placeholder in the SSR HTML of ${embedPage.path}`,
        );
        // Links (`<a>`) to the provider are fine; anything the browser fetches is not.
        assert.doesNotMatch(
          html,
          /<(iframe|img|link|script|source)\b[^>]*\b(src|href|srcset)="https:\/\/([a-z0-9-]+\.)*(google\.com|hex\.tech|hex\.site)\//,
          `Expected no provider resource in the SSR HTML of ${embedPage.path}`,
        );
        assert.doesNotMatch(
          html,
          /HL\[\\?"https:\/\/([a-z0-9-]+\.)*(google\.com|hex\.tech|hex\.site)\//,
          `Expected no provider preload hint in the SSR HTML of ${embedPage.path}`,
        );
      },

      // E1. No choice, Reject, and CookieYes blocked: placeholder only, nothing
      // requested from or stored by the provider.
      ...["no choice", "reject", "CookieYes blocked"].map(
        (scenario) => async () => {
          const label = `${embedPage.label}, ${scenario}`;
          const { context, page, requestedUrls } = await createIsolatedContext(
            browser,
            baseUrl,
            scenario === "CookieYes blocked"
              ? { blockCookieYes: true }
              : FIRST_VISIT_WITH_PREFERENCES_CONTEXT,
          );
          try {
            await page.goto(url, { waitUntil: "load" });
            if (scenario !== "CookieYes blocked") {
              await waitForCookieYesFirstVisitEvents(page);
            }
            if (scenario === "reject") {
              await dispatchConsentUpdate(page, { analytics: false });
            }
            const region = await assertEmbedBlocked(
              page,
              context,
              requestedUrls,
              embedPage,
              label,
            );
            const allow = region.getByRole("button", {
              name: "Allow functional cookies",
            });
            if (scenario === "CookieYes blocked") {
              await region
                .getByText(
                  "Cookie settings are unavailable, possibly because a browser extension blocks them.",
                )
                .waitFor({ state: "visible", timeout: 10_000 });
              assert.equal(await allow.count(), 0);
              assert.equal(
                await region
                  .getByRole("button", { name: "Cookie settings" })
                  .count(),
                0,
              );
            } else {
              assert.ok(
                await allow.isVisible(),
                `Expected Allow button on ${label}`,
              );
            }
            assert.ok(
              await region
                .getByRole("link", { name: "Cookie Policy" })
                .isVisible(),
            );
            assert.ok(
              await region
                .getByRole("link", {
                  name: /^(Open in Google Slides|Open on Hex)/,
                })
                .isVisible(),
            );
            if (scenario === "no choice") {
              await page.setViewportSize({ width: 360, height: 800 });
              const fit = await region.evaluate((el) => {
                const box = el.getBoundingClientRect();
                const clipped = [...el.querySelectorAll("p, button, a")]
                  .filter((child) => {
                    const r = child.getBoundingClientRect();
                    return r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5;
                  })
                  .map((child) => child.textContent.trim());
                return {
                  overflows: el.scrollHeight > el.clientHeight + 1,
                  clipped,
                };
              });
              assert.deepEqual(
                fit,
                { overflows: false, clipped: [] },
                `Expected the placeholder content to fit at 360px on ${label}`,
              );
              await page.setViewportSize({ width: 1280, height: 720 });
            }
            // Rechecked after the wait above, in case anything loaded late.
            await assertEmbedBlocked(
              page,
              context,
              requestedUrls,
              embedPage,
              label,
            );
            console.log(`PASS: embed blocked (${label})`);
          } finally {
            await context.close();
          }
        },
      ),

      // E2. Allow from the placeholder: functional only, saved through CookieYes,
      // and the iframe loads without a reload and receives focus.
      async () => {
        const { context, page, requestedUrls, capturedEvents } =
          await createIsolatedContext(
            browser,
            baseUrl,
            FIRST_VISIT_WITH_PREFERENCES_CONTEXT,
          );
        try {
          await page.goto(url, { waitUntil: "load" });
          await waitForCookieYesFirstVisitEvents(page);
          await page.evaluate(() => {
            window.__e2eSamePage = true;
          });
          const region = embedRegion(page, embedPage);
          await region.scrollIntoViewIfNeeded();
          await region
            .getByRole("button", { name: "Allow functional cookies" })
            .click();

          await waitForEmbedLoaded(page, context, requestedUrls, embedPage);
          assert.equal(
            await page.evaluate(() => window.__e2eSamePage),
            true,
            "Expected no page reload after Allow",
          );
          assert.deepEqual(
            await page.evaluate(() => ({
              actions: window.__ckyActions,
              revisits: window.__ckyRevisits,
            })),
            { actions: ["accept_partial"], revisits: 0 },
          );
          const consentCookie = await readConsentCookie(context, baseUrl);
          for (const expected of [
            "action:yes",
            "functional:yes",
            "analytics:no",
            "advertisement:no",
          ]) {
            assert.ok(
              consentCookie.includes(expected),
              `Expected ${expected} in cookieyes-consent, got ${consentCookie}`,
            );
          }
          const focused = await page.evaluate(() => {
            const el = document.activeElement;
            return el?.tagName === "IFRAME" ? el.getAttribute("src") : null;
          });
          assert.ok(
            focused &&
              (await page
                .locator(embedPage.iframeSelector)
                .getAttribute("src")) === focused,
            `Expected focus on the ${embedPage.provider} iframe, got ${focused}`,
          );
          // Analytics and ads stay off
          await page.waitForTimeout(500);
          assert.equal(
            requestedUrls.some((u) =>
              isHostOrSubdomain(u, "googletagmanager.com"),
            ),
            false,
            "Expected no Google Ads tag after allowing functional cookies only",
          );
          assert.equal(
            capturedEvents.some((ev) => !ev.cookieless),
            false,
            "Expected no identified PostHog events after allowing functional cookies only",
          );
          console.log(`PASS: allow from placeholder (${embedPage.label})`);
        } finally {
          await context.close();
        }
      },

      // E2b. Cookie settings clicked while CookieYes is still loading opens the
      // preference center once it loads, instead of reporting it blocked.
      async () => {
        const { context, page, releaseCookieYes } = await createIsolatedContext(
          browser,
          baseUrl,
          { ...FIRST_VISIT_WITH_PREFERENCES_CONTEXT, holdCookieYes: true },
        );
        try {
          await page.goto(url, { waitUntil: "domcontentloaded" });
          await page.waitForSelector("script#cookieyes", { state: "attached" });
          const region = embedRegion(page, embedPage);
          const settings = region.getByRole("button", {
            name: "Cookie settings",
          });
          await settings.scrollIntoViewIfNeeded();
          assert.equal(
            await page.evaluate(
              () => typeof window.revisitCkyConsent === "function",
            ),
            false,
            "Expected CookieYes to still be loading at the click",
          );
          await settings.click();
          releaseCookieYes();
          const opened = await waitForCondition(
            () => page.evaluate(() => window.__ckyRevisits === 1),
            6_000 + COOKIEYES_DELAY_MS,
          );
          assert.ok(
            opened,
            `Expected the preference center after an early click (${embedPage.label})`,
          );
          assert.equal(
            await region.getByText("Cookie settings are unavailable").count(),
            0,
          );
          console.log(
            `PASS: early Cookie settings click waits for CookieYes (${embedPage.label})`,
          );
        } finally {
          releaseCookieYes();
          await context.close();
        }
      },

      // E3. Accept All, as a returning visitor and in the banner: the iframe
      // renders directly. E4. Withdrawing functional brings the placeholder back.
      ...["returning visitor", "banner"].map((scenario) => async () => {
        const label = `${embedPage.label}, Accept All (${scenario})`;
        const { context, page, requestedUrls } = await createIsolatedContext(
          browser,
          baseUrl,
          scenario === "returning visitor"
            ? GRANTED_CONTEXT
            : FIRST_VISIT_WITH_PREFERENCES_CONTEXT,
        );
        try {
          await page.goto(url, { waitUntil: "load" });
          if (scenario === "banner") {
            await waitForCookieYesFirstVisitEvents(page);
            await page.evaluate(() => window.performBannerAction("accept_all"));
          }
          await waitForEmbedLoaded(page, context, requestedUrls, embedPage);
          console.log(`PASS: ${label}`);

          await page.evaluate(() => {
            window.getCkyConsent = () => ({
              activeLaw: "gdpr",
              categories: {
                necessary: true,
                functional: false,
                analytics: true,
                performance: true,
                advertisement: true,
                other: true,
              },
              isUserActionCompleted: true,
            });
            document.cookie =
              "cookieyes-consent=consentid:test,consent:yes,action:yes,necessary:yes,functional:no,analytics:yes,performance:yes,advertisement:yes,other:yes; path=/";
            document.dispatchEvent(
              new CustomEvent("cookieyes_consent_update", {
                detail: {
                  accepted: [
                    "necessary",
                    "analytics",
                    "performance",
                    "advertisement",
                    "other",
                  ],
                  rejected: ["functional"],
                },
              }),
            );
          });
          await embedRegion(page, embedPage).waitFor({
            state: "visible",
            timeout: 5_000,
          });
          assert.equal(
            await page.locator(embedPage.iframeSelector).count(),
            0,
            `Expected the ${embedPage.provider} iframe to unmount after withdrawal`,
          );
          console.log(`PASS: withdraw functional (${label})`);
        } finally {
          await context.close();
        }
      }),
    ];
  });
}

// Opt-out regions (activeLaw "ccpa"): everything loads on page load unless the
// browser sends Global Privacy Control or the visitor opts out in the panel.
function optOutScenarios(browser, baseUrl) {
  return EMBED_PAGES.flatMap((embedPage) => {
    const url = `${baseUrl}${embedPage.path}`;

    return [
      // O1. No GPC: no click needed. Vendors and embeds load, PostHog sends one
      // identified pageview. O3. Opting out in the panel then stops it all.
      async () => {
        const label = `opt-out without GPC (${embedPage.label})`;
        const {
          context,
          page,
          capturedEvents,
          requestedUrls,
          waitForPostHogInit,
        } = await createIsolatedContext(browser, baseUrl, {
          cookieyesScriptBody: optOutCookieYesScript({ gpc: false }),
          realGtag: true,
        });
        try {
          await page.goto(url, { waitUntil: "load" });
          await waitForPostHogInit();
          await waitForEmbedLoaded(page, context, requestedUrls, embedPage);

          const vendorsLoaded = await waitForCondition(() => {
            const loaded = requestedGatedVendors(requestedUrls);
            return Object.values(GATED_VENDOR_HOSTS)
              .flat()
              .every((host) => loaded.includes(host));
          }, 10_000);
          assert.ok(
            vendorsLoaded,
            `Expected every ad and analytics vendor on ${label}, got: ${JSON.stringify(requestedGatedVendors(requestedUrls))}`,
          );
          const gcd = await assertGcdGranted(requestedUrls, label);

          const gotPageview = await waitForCondition(
            () => capturedEvents.some((ev) => ev.event === "$pageview"),
            6_000,
          );
          assert.ok(gotPageview, `Expected a $pageview on ${label}`);
          await page.waitForTimeout(800);
          const pageviews = capturedEvents.filter(
            (ev) => ev.event === "$pageview",
          );
          assert.equal(pageviews.length, 1);
          assert.equal(pageviews[0].cookieless, false);
          assert.notEqual(pageviews[0].distinct_id, "$posthog_cookieless");
          assert.equal(pageviews[0].pathname, embedPage.path);
          const storage = await inspectStorage(page);
          assert.ok(storage.cookies.includes(POSTHOG_COOKIE_NAME));
          console.log(`PASS: ${label}, gcd (${gcd})`);

          // "Do Not Sell or Share" in the opt-out panel turns every category off,
          // which reloads the page.
          const beforeOptOut = capturedEvents.length;
          const requestsBeforeOptOut = requestedUrls.length;
          await expectReload(
            page,
            () =>
              page.evaluate(() => {
                const optional = [
                  "functional",
                  "analytics",
                  "performance",
                  "advertisement",
                  "other",
                ];
                const categories = Object.fromEntries([
                  ["necessary", true],
                  ...optional.map((category) => [category, false]),
                ]);
                window.getCkyConsent = () => ({
                  activeLaw: "ccpa",
                  categories,
                  isUserActionCompleted: true,
                });
                document.cookie = `cookieyes-consent=consentid:test,consent:no,action:yes,necessary:yes,${optional.map((category) => `${category}:no`).join(",")}; path=/`;
                window.__ckyConsentModeUpdate(categories);
                document.dispatchEvent(
                  new CustomEvent("cookieyes_consent_update", {
                    detail: { accepted: ["necessary"], rejected: optional },
                  }),
                );
              }),
            `opt-out in the panel (${embedPage.label})`,
          );

          const region = embedRegion(page, embedPage);
          await region.waitFor({ state: "visible", timeout: 5_000 });
          assert.equal(
            await page.locator(embedPage.iframeSelector).count(),
            0,
            `Expected no ${embedPage.provider} iframe after opting out`,
          );
          await region
            .getByText(
              "To show it here, turn off Do Not Sell or Share in Cookie settings.",
              { exact: false },
            )
            .waitFor({
              state: "visible",
              timeout: 10_000 + COOKIEYES_DELAY_MS,
            });
          const buttons = region.getByRole("button");
          assert.deepEqual(await buttons.allTextContents(), [
            "Cookie settings",
          ]);
          await buttons.first().click();
          const opened = await waitForCondition(
            () => page.evaluate(() => window.__ckyRevisits === 1),
            5_000,
          );
          assert.ok(
            opened,
            `Expected Cookie settings to open the opt-out panel (${embedPage.label})`,
          );

          await assertNoPostHogStorage(page, `after opting out (${label})`, {
            checkWrites: false,
          });
          const gotReloadPageview = await waitForCondition(
            () =>
              capturedEvents
                .slice(beforeOptOut)
                .some((ev) => ev.event === "$pageview"),
            6_000,
          );
          assert.ok(
            gotReloadPageview,
            `Expected a $pageview for the reloaded page after opting out`,
          );
          const reloadPageviews = capturedEvents.slice(beforeOptOut);
          assert.equal(reloadPageviews.length, 1);
          assert.equal(reloadPageviews[0].cookieless, true);
          assert.equal(reloadPageviews[0].pathname, embedPage.path);
          assert.deepEqual(
            requestedGatedVendors(requestedUrls.slice(requestsBeforeOptOut)),
            [],
            `Expected no ad or analytics vendor to load after opting out`,
          );
          const beforeNav = capturedEvents.length;
          const nextPathname = await navigateDocsLink(page);
          const gotNext = await waitForCondition(
            () =>
              capturedEvents
                .slice(beforeNav)
                .some((ev) => ev.event === "$pageview"),
            6_000,
          );
          assert.ok(gotNext, `Expected a $pageview after opting out`);
          await clickAutocaptureTarget(page);
          await page.waitForTimeout(800);
          const afterOptOut = capturedEvents.slice(beforeNav);
          assert.equal(afterOptOut.length, 1);
          assert.equal(afterOptOut[0].event, "$pageview");
          assert.equal(afterOptOut[0].cookieless, true);
          assert.equal(afterOptOut[0].pathname, nextPathname);
          console.log(`PASS: opt-out in the panel (${embedPage.label})`);
        } finally {
          await context.close();
        }
      },

      // O2. GPC: nothing loads, one cookieless pageview as soon as CookieYes
      // has loaded, and the placeholder explains GPC without buttons.
      async () => {
        const label = `opt-out with GPC (${embedPage.label})`;
        const {
          context,
          page,
          capturedEvents,
          requestedUrls,
          waitForPostHogInit,
        } = await createIsolatedContext(browser, baseUrl, {
          cookieyesScriptBody: optOutCookieYesScript({ gpc: true }),
          gpc: true,
        });
        try {
          await page.goto(url, { waitUntil: "load" });
          const posthogInitAt = await waitForPostHogInit();
          await page.waitForFunction(
            () => typeof window.__ckyBannerLoadedAt === "number",
            null,
            { timeout: 10_000 + COOKIEYES_DELAY_MS },
          );
          const bannerLoadedAt = await page.evaluate(
            () => window.__ckyBannerLoadedAt,
          );
          const gotPageview = await waitForCondition(
            () => capturedEvents.some((ev) => ev.event === "$pageview"),
            6_000,
          );
          assert.ok(gotPageview, `Expected a cookieless $pageview on ${label}`);

          const region = await assertEmbedBlocked(
            page,
            context,
            requestedUrls,
            embedPage,
            label,
          );
          await region
            .getByText(
              "Your browser's Global Privacy Control setting is on, so this content is not loaded here.",
            )
            .waitFor({ state: "visible", timeout: 5_000 });
          assert.equal(await region.getByRole("button").count(), 0);
          assert.ok(
            await region
              .getByRole("link", {
                name: /^(Open in Google Slides|Open on Hex)/,
              })
              .isVisible(),
          );

          await clickAutocaptureTarget(page);
          await page.waitForTimeout(800);
          assert.equal(capturedEvents.length, 1);
          assert.equal(capturedEvents[0].event, "$pageview");
          assert.equal(capturedEvents[0].cookieless, true);
          assert.equal(capturedEvents[0].distinct_id, "$posthog_cookieless");
          assert.equal(capturedEvents[0].pathname, embedPage.path);
          const sinceBanner = capturedEvents[0].receivedAt - bannerLoadedAt;
          assert.ok(
            sinceBanner >= 0 && sinceBanner < 2_000,
            `Expected the $pageview right after CookieYes loaded, got ${sinceBanner}ms after it (${capturedEvents[0].receivedAt - posthogInitAt}ms after PostHog init)`,
          );
          await assertNoPostHogStorage(page, label);
          assert.deepEqual(
            requestedGatedVendors(requestedUrls),
            [],
            `Expected no ad or analytics vendors on ${label}`,
          );
          console.log(`PASS: ${label}`);
        } finally {
          await context.close();
        }
      },
    ];
  });
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
