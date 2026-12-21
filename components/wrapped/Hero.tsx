"use client";

import { ArrowUpRight, Play } from "lucide-react";
import { WrappedSection } from "./components/WrappedSection";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { TextHighlight } from "@/components/ui/text-highlight";
import { CornerBox } from "@/components/ui/corner-box";
import { Button } from "@/components/ui/button";
import { ObservationTree, type ObservationNode } from "./ObservationTree";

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
        name: "agents-and-humans",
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
            meta: "Top 10 + wall",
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
        meta: "14 customers",
        href: "#thank-you",
      },
    ],
  },
];

const almanacStats = [
  {
    value: "417.1M",
    label: "SDK downloads",
    sub: "PyPI & npm, peaked at 23.3/s in Nov",
    href: "#adoption",
  },
  {
    value: "8,761",
    label: "Merged PRs",
    sub: "9,908 commits, 2.2x vs 2025",
    href: "#shipping-velocity",
  },
  {
    value: "135",
    label: "Major launches",
    sub: "1 every 2.6 days, +17% vs 2025",
    href: "#shipping-velocity",
  },
  {
    value: "371",
    label: "Community PRs",
    sub: "+59% vs 2025, 236 builders",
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

  const content = (
    <div className="flex flex-col">
      <CornerBox className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch divide-y lg:divide-y-0 lg:divide-x divide-line-structure">
          <div
            className={
              inStory
                ? "lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between gap-4"
                : "lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-5"
            }
          >
            <div>
              <Heading
                as="h1"
                size="big"
                className="text-left font-medium leading-[100%] tracking-tight"
              >
                <span className="block">Langfuse</span>
                <span className="block mt-1">
                  <TextHighlight
                    highlightClassName="mix-blend-multiply dark:mix-blend-normal"
                    className="whitespace-nowrap dark:text-surface-bg"
                  >
                    Wrapped
                  </TextHighlight>
                </span>
                <span className="block mt-1 tabular-nums">2026</span>
              </Heading>
              <Text className="mt-4 text-left max-w-lg text-[17px] sm:text-[19px] leading-snug text-text-primary text-balance">
                2026 was the year coding agents joined the engineering team full
                force.
              </Text>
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
                  Run as trace
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="small"
                  onClick={() => onNavigateSection?.("#adoption")}
                  wrapperClassName="w-auto"
                >
                  Start recap
                </Button>
              )}
              <Button
                variant="secondary"
                size="small"
                href={onNavigateSection ? undefined : "#community-charts"}
                onClick={
                  onNavigateSection
                    ? () => onNavigateSection("#community-charts")
                    : undefined
                }
                wrapperClassName="w-auto"
              >
                Community charts
              </Button>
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
                Contributor Trace
              </Button>
            </div>
          </div>

          <div
            className={
              inStory
                ? "lg:col-span-6 p-3 sm:p-3.5 bg-surface-1/40 flex flex-col justify-center"
                : "lg:col-span-6 p-4 sm:p-5 bg-surface-1/40 flex flex-col justify-center"
            }
          >
            <div className="rounded-[2px] border border-line-structure bg-surface-bg overflow-hidden">
              <ObservationTree
                nodes={wrappedObservations}
                onSelectHref={onNavigateSection}
              />
            </div>
          </div>
        </div>
      </CornerBox>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 -mt-px border-l border-t border-line-structure">
        {almanacStats.map((stat) => (
          <a
            key={stat.label}
            href={stat.href}
            onClick={(e) => handleAnchorClick(e, stat.href)}
            className="group border-r border-b border-line-structure bg-surface-bg p-3.5 sm:p-4 hover:bg-surface-1 transition-colors no-underline flex flex-col justify-between gap-2"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="font-analog font-medium text-[24px] sm:text-[28px] leading-none tabular-nums text-text-primary">
                {stat.value}
              </span>
              <ArrowUpRight className="w-4 h-4 text-text-tertiary group-hover:text-text-primary transition-colors shrink-0" />
            </div>
            <div>
              <div className="text-[13.5px] font-medium text-text-primary">
                {stat.label}
              </div>
              <div className="text-[12px] text-text-tertiary mt-0.5">
                {stat.sub}
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );

  if (inStory) {
    return (
      <div className="flex flex-col">
        <CornerBox className="overflow-hidden">
          <div className="p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-7">
            <div>
              <Heading
                as="h1"
                size="big"
                className="text-left font-medium leading-[100%] tracking-tight"
              >
                <span className="block">Langfuse</span>
                <span className="block mt-1">
                  <TextHighlight
                    highlightClassName="mix-blend-multiply dark:mix-blend-normal"
                    className="whitespace-nowrap dark:text-surface-bg"
                  >
                    Wrapped
                  </TextHighlight>
                </span>
                <span className="block mt-1 tabular-nums">2026</span>
              </Heading>
              <Text className="mt-5 text-left max-w-2xl text-[18px] sm:text-[21px] leading-snug text-text-primary text-balance">
                2026 was the year coding agents joined the engineering team full
                force.
              </Text>
              <p className="mt-2.5 text-[13px] text-text-tertiary max-w-xl">
                Follow the live trace on the left as it steps through the year,
                or click any span to jump straight to its data.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="small"
                onClick={() => onNavigateSection?.("#adoption")}
                wrapperClassName="w-auto"
              >
                Step into adoption
              </Button>
              <Button
                variant="secondary"
                size="small"
                onClick={() => onNavigateSection?.("#community-charts")}
                wrapperClassName="w-auto"
              >
                Community charts
              </Button>
              <Button
                variant="secondary"
                size="small"
                onClick={() => onNavigateSection?.("#your-contributor-card")}
                wrapperClassName="w-auto"
              >
                Contributor Trace
              </Button>
            </div>
          </div>
        </CornerBox>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 -mt-px border-l border-t border-line-structure">
          {almanacStats.map((stat) => (
            <a
              key={stat.label}
              href={stat.href}
              onClick={(e) => handleAnchorClick(e, stat.href)}
              className="group border-r border-b border-line-structure bg-surface-bg p-4 hover:bg-surface-1 transition-colors no-underline flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-analog font-medium text-[24px] sm:text-[28px] leading-none tabular-nums text-text-primary">
                  {stat.value}
                </span>
                <ArrowUpRight className="w-4 h-4 text-text-tertiary group-hover:text-text-primary transition-colors shrink-0" />
              </div>
              <div>
                <div className="text-[13.5px] font-medium text-text-primary">
                  {stat.label}
                </div>
                <div className="text-[12px] text-text-tertiary mt-0.5">
                  {stat.sub}
                </div>
              </div>
            </a>
          ))}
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
