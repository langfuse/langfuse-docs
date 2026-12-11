"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type IframeHTMLAttributes,
  type ReactNode,
} from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  COOKIEYES_LOAD_TIMEOUT_MS,
  grantConsentCategory,
  hasGlobalPrivacyControl,
  openCookieSettings,
  readActiveLaw,
  waitForCookieYes,
} from "@/lib/cookie-consent";
import { cn } from "@/lib/utils";
import { useFunctionalConsent } from "./useFunctionalConsent";

// Every provider here must have its cookies listed in CookieYes under
// Functional (see components/analytics/README.md#embeds).
export const CONSENT_EMBED_PROVIDERS = {
  "google-docs": {
    name: "Google Docs",
    company: "Google",
    content: "document",
    openLabel: "Open in Google Docs",
  },
  "google-slides": {
    name: "Google Slides",
    company: "Google",
    content: "presentation",
    openLabel: "Open in Google Slides",
  },
  "google-sheets": {
    name: "Google Sheets",
    company: "Google",
    content: "spreadsheet",
    openLabel: "Open in Google Sheets",
  },
  hex: {
    name: "Hex",
    company: "Hex Technologies",
    content: "dashboard",
    openLabel: "Open on Hex",
  },
} as const;

export type ConsentEmbedProvider = keyof typeof CONSENT_EMBED_PROVIDERS;

const PLACEHOLDER_MAX_HEIGHT = 480;

type EmbedSize =
  | { height: number | string; aspectRatio?: never }
  | { aspectRatio: number | string; height?: never };

export type ConsentEmbedProps = EmbedSize &
  Omit<
    IframeHTMLAttributes<HTMLIFrameElement>,
    "src" | "title" | "height" | "width" | "className" | "children"
  > & {
    provider: ConsentEmbedProvider;
    src: string;
    title: string;
    externalUrl: string;
    /** Applied to the wrapper, in both the placeholder and the iframe state. */
    className?: string;
    iframeClassName?: string;
    /**
     * Rendered next to the iframe only once it loads, e.g. provider attribution.
     * Create provider-hosted images here in a client component: an `<img>` from a
     * server component gets a preload in the server payload before consent.
     */
    children?: ReactNode;
  };

// Renders a third-party iframe only when the CookieYes "functional" category is
// granted. Otherwise, including before CookieYes has answered and when it is
// blocked, it renders a placeholder that requests nothing from the provider.
export function ConsentEmbed({
  provider,
  src,
  title,
  externalUrl,
  height,
  aspectRatio,
  className,
  iframeClassName,
  children,
  style,
  ...iframeProps
}: ConsentEmbedProps) {
  const consent = useFunctionalConsent();
  const granted = consent === "granted";
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const focusOnGrantRef = useRef(false);

  useEffect(() => {
    if (!granted || !focusOnGrantRef.current) return;
    focusOnGrantRef.current = false;
    iframeRef.current?.focus();
  }, [granted]);

  const sizeStyle: CSSProperties =
    aspectRatio !== undefined ? { aspectRatio } : { height };

  return (
    <div className={cn("relative w-full", className)}>
      {granted ? (
        <>
          <iframe
            ref={iframeRef}
            src={src}
            title={title}
            className={cn("block w-full border-0", iframeClassName)}
            style={{ ...sizeStyle, ...style }}
            {...iframeProps}
          />
          {children}
        </>
      ) : (
        <ConsentEmbedPlaceholder
          provider={provider}
          externalUrl={externalUrl}
          style={
            aspectRatio !== undefined
              ? { aspectRatio, maxHeight: PLACEHOLDER_MAX_HEIGHT }
              : { minHeight: capHeight(height) }
          }
          onAllow={async () => {
            await waitForCookieYes();
            focusOnGrantRef.current = true;
            const result = grantConsentCategory("functional");
            if (result !== "granted") focusOnGrantRef.current = false;
            return result;
          }}
        />
      )}
    </div>
  );
}

function capHeight(height: number | string) {
  return typeof height === "number"
    ? Math.min(height, PLACEHOLDER_MAX_HEIGHT)
    : `min(${height}, ${PLACEHOLDER_MAX_HEIGHT}px)`;
}

function ConsentEmbedPlaceholder({
  provider,
  externalUrl,
  style,
  onAllow,
}: {
  provider: ConsentEmbedProvider;
  externalUrl: string;
  style: CSSProperties;
  onAllow: () => Promise<ReturnType<typeof grantConsentCategory>>;
}) {
  const { name, company, content, openLabel } =
    CONSENT_EMBED_PROVIDERS[provider];
  const headingId = useId();
  const { cookieYes, setCookieYes, banner } = useCookieYes();
  const openSettings = async () => {
    if (!(await waitForCookieYes()) || !openCookieSettings()) {
      setCookieYes("unavailable");
    }
  };

  return (
    <div
      role="region"
      aria-labelledby={headingId}
      data-consent-embed-placeholder={provider}
      className="flex w-full flex-col items-center justify-center gap-3 bg-surface-1 px-6 py-8 text-center"
      style={style}
    >
      <p
        id={headingId}
        className="text-[15px] font-medium leading-[150%] text-text-primary"
      >
        This {content} is hosted on {name}
      </p>
      <p className="max-w-md text-[14px] leading-[150%] text-text-tertiary">
        Loading it lets {company} set cookies and receive data such as your IP
        address.
        {banner === "gpc"
          ? null
          : banner === "opt-out"
            ? " To show it here, turn off Do Not Sell or Share in Cookie settings."
            : " To show it here, allow functional cookies."}
      </p>
      {banner === "gpc" ? (
        <p className="max-w-md text-[14px] leading-[150%] text-text-tertiary">
          Your browser&apos;s Global Privacy Control setting is on, so this
          content is not loaded here.
        </p>
      ) : cookieYes === "unavailable" ? (
        <p className="max-w-md text-[14px] leading-[150%] text-text-tertiary">
          Cookie settings are unavailable, possibly because a browser extension
          blocks them.
        </p>
      ) : banner === "opt-out" ? (
        // The opt-out panel has no per-category switches to grant from here.
        <Button
          type="button"
          aria-label="Cookie settings"
          className="w-auto"
          onClick={openSettings}
        >
          Cookie settings
        </Button>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-1">
          <Button
            type="button"
            aria-label="Allow functional cookies"
            className="w-auto"
            onClick={async () => {
              if ((await onAllow()) === "unavailable") {
                setCookieYes("unavailable");
              }
            }}
          >
            Allow functional cookies
          </Button>
          <Button
            type="button"
            variant="secondary"
            aria-label="Cookie settings"
            className="w-auto"
            onClick={openSettings}
          >
            Cookie settings
          </Button>
        </div>
      )}
      <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[14px]">
        <Link
          href="/cookie-policy"
          className="text-text-secondary underline underline-offset-2 hover:text-text-primary"
        >
          Cookie Policy
        </Link>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-text-secondary underline underline-offset-2 hover:text-text-primary"
        >
          {openLabel} <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </p>
    </div>
  );
}

type CookieYesAvailability = "pending" | "available" | "unavailable";

// Which CookieYes banner applies, as CookieYes reports it. "opt-in" until
// CookieYes has loaded, so the server render matches the default banner.
type BannerType = "opt-in" | "opt-out" | "gpc";

function readBannerType(): BannerType {
  if (readActiveLaw() !== "ccpa") return "opt-in";
  return hasGlobalPrivacyControl() ? "gpc" : "opt-out";
}

function useCookieYes() {
  const [state, setState] = useState<CookieYesAvailability>("pending");
  const [banner, setBanner] = useState<BannerType>("opt-in");

  useEffect(() => {
    const check = () => {
      setBanner(readBannerType());
      const available = typeof window.revisitCkyConsent === "function";
      if (available) setState("available");
      return available;
    };
    if (check()) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const startTimer = () => {
      timer = setTimeout(() => {
        if (!check()) setState("unavailable");
      }, COOKIEYES_LOAD_TIMEOUT_MS);
    };
    if (document.readyState === "complete") startTimer();
    else window.addEventListener("load", startTimer, { once: true });
    document.addEventListener("cookieyes_banner_load", check);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", startTimer);
      document.removeEventListener("cookieyes_banner_load", check);
    };
  }, []);

  return { cookieYes: state, setCookieYes: setState, banner };
}
