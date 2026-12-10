"use client";

import { useEffect, useState } from "react";
import { readFunctionalConsent, type ConsentState } from "@/lib/cookie-consent";

// CookieYes "functional" consent as React state. Starts as "unknown" so the
// server render and the first client render agree, then follows the banner:
// `cookieyes_banner_load` makes the state readable, and
// `cookieyes_consent_update` reports grants and withdrawals.
export function useFunctionalConsent(): ConsentState {
  const [state, setState] = useState<ConsentState>("unknown");

  useEffect(() => {
    const check = () => setState(readFunctionalConsent());

    check();
    document.addEventListener("cookieyes_banner_load", check);
    document.addEventListener("cookieyes_consent_update", check);
    return () => {
      document.removeEventListener("cookieyes_banner_load", check);
      document.removeEventListener("cookieyes_consent_update", check);
    };
  }, []);

  return state;
}
