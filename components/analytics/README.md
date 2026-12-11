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
| Google Docs, Slides, Sheets         | Embedded documents              | Content: `<GoogleEmbed>` in MDX                         | functional                                             | `ConsentEmbed`                                                                                                                                        |
| Hex                                 | Public metrics dashboard        | Code: `components/HexDashboard.tsx`                     | functional                                             | `ConsentEmbed`                                                                                                                                        |
| YouTube (nocookie)                  | Video embeds                    | Content: `youtube-nocookie.com` iframes in MDX          | none                                                   | none (see [Embeds](#embeds))                                                                                                                          |

There is no tag manager. Every tag lives in code and is added through a PR.

In `app/layout.tsx`, the inline `#consent-defaults` script must run first, so Google's denied defaults are in `dataLayer` before anything else. It also applies a choice stored in the `cookieyes-consent` cookie, because `AdConsentGate` can load gtag.js from that cookie before CookieYes runs. CookieYes loads async after it (`next/script`, `afterInteractive`) and sends the Consent Mode update itself. Buttons that open CookieYes wait for it with `waitForCookieYes()`. CookieYes blocks nothing itself: every gate is in code (`AdConsentGate`, `AnalyticsConsentGate`, `ConsentEmbed`, and PostHog's hold). Because CookieYes can finish before or after hydration, every consent reader checks the state on mount and again on `cookieyes_banner_load` and `cookieyes_consent_update`.

The gates cannot unload scripts that already ran. When the visitor withdraws analytics or advertisement consent that was granted earlier on the same page, `ConsentWithdrawalReload` turns off `navigator.sendBeacon` and `fetch` with `keepalive`, so vendors cannot send while the page unloads, and reloads the page once. The first `cookieyes_consent_update` of a page never triggers it, because CookieYes fires one with its defaults on a first visit.

Visitors change their choice with the **Cookie Settings** button in the footer (`components/layout/CookieSettingsButton.tsx`), which opens the CookieYes preference center. CookieYes's floating revisit button is not needed.

## Regions

CookieYes shows one of two banners, depending on where the visitor is:

- **Opt-in** (`getCkyConsent().activeLaw === "gdpr"`): everywhere by default, including the EU, UK, Canada and California. Categories stay off until the visitor accepts.
- **Opt-out** (`activeLaw === "ccpa"`): the other US states, Australia, India, Indonesia, Pakistan and Vietnam.

The region list lives in CookieYes, under **Cookie Banner > General > Customise: US State Laws > Geo-target**.

In opt-out regions, CookieYes reports every category as granted before the visitor acts, so the gates open on page load. CookieYes respects Global Privacy Control, and every category carries **Sells or shares personal data** in CookieYes, so GPC and **Do Not Sell or Share** switch every category off, embeds included. The embed placeholder then opens the cookie settings instead of granting functional cookies, and with GPC on it shows no buttons, because the opt-out panel cannot override GPC.

Never branch on the visitor's country. Read `getCkyConsent()` only (through `lib/cookie-consent.ts`), so the region list can change in CookieYes without a code change.

## Rules

1. Fail closed: before consent, a script may only run if it stores nothing on the device (Ahrefs, Speed Insights, PostHog's cookieless mode) or only stores what the feature the visitor uses needs to work (Inkeep's chat session).
2. Gate on "granted" only. "unknown" (no answer yet, or CookieYes blocked) is treated like "denied".
3. Every new cookie or storage key is added to CookieYes (category, description, script URL pattern) before release.

## Adding a vendor

1. Decide the category: necessary (only what the feature the visitor uses needs to work), functional (embeds), analytics, or advertisement.
2. For analytics or advertisement, add a component in this folder and render it inside `AnalyticsConsentGate` or `AdConsentGate` in `app/layout.tsx`. For an embed, see [Embeds](#embeds).
3. Add its cookies to CookieYes, and update the cookie policy if needed.
4. Test in a clean profile: no choice, Reject, Accept, and with `cdn-cookieyes.com` blocked. To see the opt-out banner against the real CookieYes script, have Playwright answer `https://directory.cookieyes.com/api/v1/ip` with `{"country":"US","region_code":"VA"}` (or `{"country":"DE"}` for opt-in).

## Embeds

Third-party iframes go through `components/consent/ConsentEmbed.tsx`, except YouTube (see below). `ConsentEmbed` renders the iframe only when the CookieYes **functional** category is granted. Otherwise, including on the server and while consent is unknown, it renders a placeholder of the same size (capped at 480px) that requests nothing from the provider. The placeholder names the provider and links to the Cookie Policy and to the content on the provider's site. **Allow functional cookies** saves functional consent through CookieYes while keeping the visitor's other choices, and the iframe replaces the placeholder without a reload. **Cookie settings** opens the CookieYes preference center. If the visitor withdraws functional consent, the iframe unmounts and the placeholder returns.

In MDX, import `GoogleEmbed` from `@/components/consent/GoogleEmbed` and use `<GoogleEmbed provider="docs|slides|sheets" src="…" title="…" externalUrl="…" />` for Google Docs, Slides, and Sheets. `scripts/check-third-party-iframes.mjs` (`pnpm run lint:third-party-iframes`, run in CI) fails on any other raw `<iframe>` in `.mdx` or `.tsx` that loads from outside langfuse.com.

To add a provider:

1. Add an entry to `CONSENT_EMBED_PROVIDERS` in `ConsentEmbed.tsx`. For MDX, add a wrapper like `GoogleEmbed`, import it in the pages that use it (not in `mdx-components.tsx`, to keep it out of the shared bundle), and add a Markdown renderer in `lib/markdown-component-renderers.js`.
2. Add the provider's cookies to CookieYes under **Functional**.
3. Extend the unit tests in `scripts/test-cookie-consent.mjs` and the embed scenarios in `scripts/test-cookie-consent-e2e.mjs`.

Provider-hosted resources next to the iframe, such as an attribution logo, go in `ConsentEmbed`'s `children` and are created in a client component. An `<img>` rendered by a server component gets a preload in the server payload, so it loads before consent.

YouTube embeds from `www.youtube-nocookie.com` are exempt by decision. They set no cookies, but they write localStorage and IndexedDB and contact Google on page load. They could move behind `ConsentEmbed` later with a `YouTubeEmbed` wrapper.
