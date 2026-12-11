"use client";

import { useEffect } from "react";
import {
  type ConsentState,
  readAdvertisementConsent,
  readAnalyticsConsent,
} from "@/lib/cookie-consent";

// AnalyticsConsentGate and AdConsentGate cannot unload the scripts they have
// run, and those scripts keep sending, for example when the page closes. When
// the visitor withdraws analytics or advertisement consent that was granted
// earlier on this page, the page reloads once, so it starts again with the
// gates closed.
//
// The first `cookieyes_consent_update` of a page only sets the baseline: on a
// first visit CookieYes fires it with its defaults before the visitor acts.
//
// The reload is itself a page close. Vendors' unload listeners on window run
// before any added later, so instead the two ways a request can outlive the
// page, `sendBeacon` and `fetch` with `keepalive`, are turned off first.
const READERS: Record<string, () => ConsentState> = {
  analytics: readAnalyticsConsent,
  advertisement: readAdvertisementConsent,
};

function disableUnloadRequests() {
  try {
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: () => false,
    });
  } catch {
    // the reload still happens
  }
  const fetch = window.fetch;
  window.fetch = (input, init) =>
    init?.keepalive
      ? Promise.reject(new TypeError("The page is reloading"))
      : fetch(input, init);
}

export function ConsentWithdrawalReload() {
  useEffect(() => {
    let previous: Record<string, ConsentState> | null = null;
    let reloading = false;

    const onConsentUpdate = () => {
      const current = Object.fromEntries(
        Object.entries(READERS).map(([category, read]) => [category, read()]),
      );
      const withdrawn =
        previous !== null &&
        Object.keys(READERS).some(
          (category) =>
            previous?.[category] === "granted" &&
            current[category] === "denied",
        );
      previous = current;
      if (!withdrawn || reloading) return;

      reloading = true;
      disableUnloadRequests();
      window.location.reload();
    };

    document.addEventListener("cookieyes_consent_update", onConsentUpdate);
    return () => {
      document.removeEventListener("cookieyes_consent_update", onConsentUpdate);
    };
  }, []);

  return null;
}
