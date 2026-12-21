"use client";

import { Play } from "lucide-react";
import { WrappedSection } from "./components/WrappedSection";
import { WrappedStatTile } from "./components/WrappedStatTile";
import { Heading } from "@/components/ui/heading";
import { TextHighlight } from "@/components/ui/text-highlight";
import { Button } from "@/components/ui/button";
import {
  ObservationIcon,
  ObservationTree,
  type ObservationKind,
  type ObservationNode,
} from "./ObservationTree";

const wrappedObservations: ObservationNode[] = [
  {
    id: "root",
    name: "langfuse-wrapped-2026",
    kind: "agent",
    meta: "365d",
    selected: true,
    chips: [{ label: "sdk-growth: 6.0x" }, { label: "+5" }],
    children: [
      {
        id: "adoption",
        name: "adoption",
        kind: "span",
        meta: "417.1M downloads",
        secondaryMeta: "13.9/s",
        href: "#adoption",
      },
      {
        id: "shipping",
        name: "shipping-velocity",
        kind: "span",
        meta: "8,761 PRs",
        secondaryMeta: "2.2x",
        href: "#shipping-velocity",
      },
      {
        id: "agents",
        name: "agents and their humans",
        kind: "agent",
        meta: "24.7K skills",
        secondaryMeta: "2,360 MCP/d",
        href: "#agents-and-humans",
      },
      {
        id: "community",
        name: "community",
        kind: "generation",
        meta: "371 PRs",
        secondaryMeta: "236 builders",
        href: "#community-contributions",
        children: [
          {
            id: "helpful-charts",
            name: "tool:helpful_charts",
            kind: "tool",
            meta: "4 charts",
            href: "#community-charts",
          },
          {
            id: "contributors",
            name: "tool:contributors",
            kind: "tool",
            meta: "Top 5 + wall",
            href: "#community-contributors",
          },
          {
            id: "your-card",
            name: "tool:your_2026_card",
            kind: "tool",
            meta: "trace card",
            href: "#your-contributor-card",
          },
        ],
      },
      {
        id: "thank-you",
        name: "thank-you",
        kind: "span",
        meta: "more in 2027",
        href: "#thank-you",
      },
    ],
  },
];

const almanacStats = [
  {
    value: "417.1M",
    delta: "6.0x vs 2025",
    label: "SDK downloads across PyPI and npm",
    href: "#adoption",
  },
  {
    value: "8,761",
    delta: "2.2x vs 2025",
    label: "Merged PRs across 8 core repos",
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
    label: "Community PRs from 236 builders",
    href: "#community-contributions",
  },
];

const timelineWaterfall: Array<{
  id: string;
  name: string;
  kind: ObservationKind;
  metric: string;
  startPct: number;
  widthPct: number;
  href: string;
}> = [
  {
    id: "adoption",
    name: "adoption",
    kind: "span",
    metric: "417.1M downloads",
    startPct: 0,
    widthPct: 100,
    href: "#adoption",
  },
  {
    id: "shipping-velocity",
    name: "shipping-velocity",
    kind: "span",
    metric: "8,761 PRs",
    startPct: 0,
    widthPct: 100,
    href: "#shipping-velocity",
  },
  {
    id: "agents",
    name: "agents and their humans",
    kind: "agent",
    metric: "24.7K skills (Aug–Dec)",
    startPct: 58,
    widthPct: 42,
    href: "#agents-and-humans",
  },
  {
    id: "community",
    name: "community",
    kind: "generation",
    metric: "371 PRs, 236 builders",
    startPct: 0,
    widthPct: 100,
    href: "#community-contributions",
  },
];

export function Hero({
  onNavigateSection,
  onStartStory,
  inStory = false,
}: {
  onNavigateSection?: (href: string) => void;
  onStartStory?: () => void;
  inStory?: boolean;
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

  const headline = (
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
  );

  const subheading = (
    <p className="mt-4 text-left max-w-[640px] font-sans text-[17px] sm:text-[19px] font-normal leading-snug text-text-secondary">
      2026 was the year coding agents joined the team in full force.
    </p>
  );

  const content = (
    <div className="flex flex-col">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center py-4 sm:py-6">
        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div>
            {headline}
            {subheading}
          </div>

          <div className="flex flex-wrap gap-2">
            {onStartStory ? (
              <Button
                variant="primary"
                size="small"
                onClick={onStartStory}
                wrapperClassName="w-auto"
              >
                <Play className="w-3.5 h-3.5" />
                Start the trace
              </Button>
            ) : (
              <Button
                variant="primary"
                size="small"
                onClick={() => onNavigateSection?.("#adoption")}
                wrapperClassName="w-auto"
              >
                Start the trace
              </Button>
            )}
            <Button
              variant="secondary"
              size="small"
              href={onNavigateSection ? undefined : "#your-contributor-card"}
              onClick={
                onNavigateSection
                  ? () => onNavigateSection("#your-contributor-card")
                  : undefined
              }
              wrapperClassName="w-auto"
            >
              Your contributor card
            </Button>
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col justify-center">
          <div className="rounded-[2px] border border-line-structure bg-surface-bg overflow-hidden">
            <ObservationTree
              nodes={wrappedObservations}
              onSelectHref={onNavigateSection}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-line-structure divide-y sm:divide-y-0 lg:divide-x divide-line-structure">
        {almanacStats.map((stat) => (
          <WrappedStatTile
            key={stat.label}
            value={stat.value}
            delta={stat.delta}
            label={stat.label}
            href={stat.href}
            onClick={(e) => handleAnchorClick(e, stat.href)}
            className="sm:px-4 lg:first:pl-0 lg:last:pr-0"
          />
        ))}
      </div>
    </div>
  );

  if (inStory) {
    return (
      <div className="flex flex-col">
        <div>
          {headline}
          {subheading}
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

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-line-structure divide-y sm:divide-y-0 lg:divide-x divide-line-structure">
          {almanacStats.map((stat) => (
            <WrappedStatTile
              key={stat.label}
              value={stat.value}
              delta={stat.delta}
              label={stat.label}
              href={stat.href}
              onClick={(e) => handleAnchorClick(e, stat.href)}
              className="lg:px-5 lg:first:pl-0 lg:last:pr-0"
            />
          ))}
        </div>

        <div className="mt-7">
          <div className="grid grid-cols-12 items-center gap-3 text-[11px] font-mono text-text-tertiary pb-2 border-b border-line-structure">
            <span className="col-span-5 sm:col-span-4">
              2026 trace timeline
            </span>
            <div className="col-span-4 sm:col-span-5 grid grid-cols-4">
              <span>Q1</span>
              <span>Q2</span>
              <span>Q3</span>
              <span>Q4</span>
            </div>
            <span className="col-span-3 text-right">2026 total</span>
          </div>
          <div className="divide-y divide-line-structure/70">
            {timelineWaterfall.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => onNavigateSection?.(row.href)}
                className="w-full py-2.5 px-1.5 -mx-1.5 rounded-[2px] hover:bg-surface-1/60 transition-colors grid grid-cols-12 items-center gap-3 text-left cursor-pointer"
              >
                <span className="col-span-5 sm:col-span-4 flex items-center gap-2 min-w-0">
                  <ObservationIcon kind={row.kind} />
                  <span className="font-mono text-[12px] text-text-primary truncate">
                    {row.name}
                  </span>
                </span>
                <span className="col-span-4 sm:col-span-5 relative h-2.5 rounded-[2px] bg-surface-1 overflow-hidden">
                  <span
                    className="absolute top-0 bottom-0 rounded-[2px] bg-text-primary/80"
                    style={{
                      left: `${row.startPct}%`,
                      width: `${row.widthPct}%`,
                    }}
                  />
                </span>
                <span className="col-span-3 text-right font-mono text-[11px] tabular-nums text-text-tertiary truncate">
                  {row.metric}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <WrappedSection id="overview" className="pt-4 sm:pt-6 pb-4">
      {content}
    </WrappedSection>
  );
}
