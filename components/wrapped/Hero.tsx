"use client";

import { WrappedStatTile } from "./components/WrappedStatTile";
import { Heading } from "@/components/ui/heading";
import { TextHighlight } from "@/components/ui/text-highlight";
import { Button } from "@/components/ui/button";

const almanacStats = [
  {
    value: "417.1M",
    delta: "6.0x vs 2025",
    label: "SDK downloads (PyPI + npm)",
    href: "#adoption",
  },
  {
    value: "8,761",
    delta: "2.2x vs 2025",
    label: "Merged PRs across 8 repos",
    href: "#shipping-velocity",
  },
  {
    value: "135",
    delta: "+17% vs 2025",
    label: "Shipped changelog launches",
    href: "#shipping-velocity",
  },
  {
    value: "371",
    delta: "+59% vs 2025",
    label: "Community PRs (236 builders)",
    href: "#community-contributions",
  },
];

export function Hero({
  onNavigateSection,
}: {
  onNavigateSection?: (href: string) => void;
}) {
  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    if (onNavigateSection) {
      e.preventDefault();
      onNavigateSection(href);
    }
  };

  return (
    <div className="flex flex-col">
      <div>
        <Heading
          as="h1"
          size="big"
          className="text-left font-medium leading-[105%] tracking-tight"
        >
          Langfuse{" "}
          <TextHighlight
            highlightClassName="mix-blend-multiply dark:mix-blend-normal"
            className="whitespace-nowrap dark:text-surface-bg"
          >
            Wrapped
          </TextHighlight>{" "}
          2026
        </Heading>
        <p className="mt-4 text-left max-w-[640px] font-sans text-[17px] sm:text-[19px] font-normal leading-snug text-text-secondary">
          2026 was the year coding agents joined the team in full force.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="small"
            onClick={() => onNavigateSection?.("#adoption")}
            wrapperClassName="w-auto"
          >
            Start the trace
          </Button>
          <Button
            variant="secondary"
            size="small"
            onClick={() => onNavigateSection?.("#your-contributor-card")}
            wrapperClassName="w-auto"
          >
            Your contributor card
          </Button>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-line-structure divide-y sm:divide-y-0 lg:divide-x divide-line-structure">
        {almanacStats.map((stat) => (
          <WrappedStatTile
            key={stat.label}
            value={stat.value}
            delta={stat.delta}
            label={stat.label}
            href={stat.href}
            onClick={(e) => handleAnchorClick(e, stat.href)}
            className="sm:px-4 lg:px-5 lg:first:pl-0 lg:last:pr-0"
          />
        ))}
      </div>
    </div>
  );
}
