import { cn } from "@/lib/utils";
import { ConsentEmbed, type ConsentEmbedProvider } from "./ConsentEmbed";

type GoogleEmbedProvider = "docs" | "slides" | "sheets";

const PROVIDERS: Record<
  GoogleEmbedProvider,
  {
    provider: ConsentEmbedProvider;
    size: { height: number } | { aspectRatio: string };
  }
> = {
  docs: { provider: "google-docs", size: { height: 800 } },
  slides: { provider: "google-slides", size: { aspectRatio: "16 / 9" } },
  sheets: { provider: "google-sheets", size: { height: 600 } },
};

// Google Docs, Slides, or Sheets embed behind functional-cookie consent.
// Available in MDX without an import.
export function GoogleEmbed({
  provider,
  src,
  title,
  externalUrl,
  className,
}: {
  provider: GoogleEmbedProvider;
  src: string;
  title: string;
  externalUrl: string;
  className?: string;
}) {
  const { provider: consentProvider, size } = PROVIDERS[provider];
  return (
    <ConsentEmbed
      provider={consentProvider}
      src={src}
      title={title}
      externalUrl={externalUrl}
      className={cn("overflow-hidden rounded", className)}
      loading="lazy"
      allowFullScreen={provider === "slides"}
      {...size}
    />
  );
}
