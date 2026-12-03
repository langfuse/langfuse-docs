# Analytics, ads and consent

langfuse.com uses CookieYes for consent. Every optional script must respect it, and must not run if CookieYes fails to load.

## Where tags live

| Vendor                              | Purpose                         | Lives in                                                | Consent category                                       | Gate                                                                                                                                                  |
| ----------------------------------- | ------------------------------- | ------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| CookieYes                           | Consent manager                 | Code: `app/layout.tsx` (with Consent Mode defaults)     | n/a                                                    | n/a                                                                                                                                                   |
| Google Ads conversions              | Ad conversions                  | Code: `ConversionTracker.tsx` / `lib/ad-conversions.ts` | advertisement                                          | `reportGoogleAdsConversion` checks ad consent; gtag.js only loads behind `AdConsentGate`                                                              |
| Google Ads base tag (gtag)          | Ads, remarketing                | Code: `google-ads.tsx`                                  | advertisement                                          | `AdConsentGate`                                                                                                                                       |
| LinkedIn, Reddit, Spotify, X pixels | Ads                             | Code: `*-ads.tsx`                                       | advertisement                                          | `AdConsentGate`                                                                                                                                       |
| Click-ID cookies (`lf_*`)           | Ad attribution in the cloud app | Code: `ClickIdPersistence.tsx`                          | advertisement                                          | `readAdvertisementConsent`                                                                                                                            |
| PostHog                             | Product analytics               | Code: `PostHogProvider.tsx`                             | analytics                                              | Full with consent; cookieless `$pageview` only otherwise (no storage); pageviews are held up to 10s until the consent choice is known, then sent once |
| Common Room                         | Visitor identification          | Code: `common-room.tsx`                                 | analytics                                              | `AnalyticsConsentGate`                                                                                                                                |
| Reo.dev                             | Visitor identification          | Code: `reo.tsx`                                         | analytics                                              | `AnalyticsConsentGate`                                                                                                                                |
| Inkeep                              | Docs search and Ask AI chat     | Code: `components/inkeep/useInkeepSettings.ts`          | necessary (chat session); analytics (user ID, metrics) | `privacyPreferences` follow `readAnalyticsConsent`                                                                                                    |
| Ahrefs Web Analytics                | Cookieless SEO analytics        | Code: `ahrefs.tsx`                                      | none (legitimate interest)                             | none                                                                                                                                                  |
| Vercel Speed Insights               | Performance, cookieless         | Code: `app/layout.tsx`                                  | none                                                   | none                                                                                                                                                  |

There is no tag manager. Every tag lives in code and is added through a PR.

In `app/layout.tsx`, `#consent-defaults` must come directly before the CookieYes script, and the CookieYes script must stay synchronous (no `async` or `defer`). CookieYes then finds Google's denied defaults in `dataLayer` and sends the Consent Mode update itself, and it can block embeds (YouTube, Loom, Google Docs) in the server-rendered HTML before they load.

Visitors change their choice with the **Cookie Settings** button in the footer (`components/layout/CookieSettingsButton.tsx`), which opens the CookieYes preference center. CookieYes's floating revisit button is not needed.

## Rules

1. Fail closed: before consent, a script may only run if it stores nothing on the device (Ahrefs, Speed Insights, PostHog's cookieless mode) or only stores what the feature the visitor uses needs to work (Inkeep's chat session).
2. Gate on "granted" only. "unknown" (no answer yet, or CookieYes blocked) is treated like "denied".
3. Every new cookie or storage key is added to CookieYes (category, description, script URL pattern) before release.

## Adding a vendor

1. Decide the category: necessary (only what the feature the visitor uses needs to work), analytics, or advertisement.
2. For analytics or advertisement, add a component in this folder and render it inside `AnalyticsConsentGate` or `AdConsentGate` in `app/layout.tsx`.
3. Add its cookies to CookieYes, and update the cookie policy if needed.
4. Test in a clean profile: no choice, Reject, Accept, and with `cdn-cookieyes.com` blocked.
