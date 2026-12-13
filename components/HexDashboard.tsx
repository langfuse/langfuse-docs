// A client component so the Hex badge image is not in the server-rendered
// payload, where React would add a preload for it before consent.
"use client";

import { ConsentEmbed } from "@/components/consent/ConsentEmbed";
import { cn } from "@/lib/utils";

const HEX_PUBLIC_METRICS_EMBED_URL =
  "https://app.hex.tech/clickhouse-analytics/app/0349rZiOtG8QDXATQrRCSI/latest?embedded=true";
const HEX_PUBLIC_METRICS_URL =
  "https://app.hex.tech/clickhouse-analytics/app/0349rZiOtG8QDXATQrRCSI/latest";

interface HexDashboardProps {
  title?: string;
  height?: string | number;
  className?: string;
}

export default function HexDashboard({
  title = "Langfuse Public Metrics Dashboard",
  height = 1200,
  className,
}: HexDashboardProps) {
  return (
    <div
      className={cn(
        "relative mt-5 w-full overflow-hidden rounded border bg-card",
        className,
      )}
    >
      <ConsentEmbed
        provider="hex"
        src={HEX_PUBLIC_METRICS_EMBED_URL}
        title={title}
        externalUrl={HEX_PUBLIC_METRICS_URL}
        height={height}
        loading="lazy"
      >
        {/* The badge image loads from Hex, so it only renders with the iframe. */}
        <a
          href="https://hex.tech/?embed"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-[18px] left-4"
        >
          <img
            src="https://static.hex.site/embed/hex-logo-embed.png"
            alt="Hex - a modern data workspace for collaborative notebooks, data apps, dashboards, and reports."
            className="h-[14px] w-[36.4px] bg-background"
          />
        </a>
      </ConsentEmbed>
    </div>
  );
}
