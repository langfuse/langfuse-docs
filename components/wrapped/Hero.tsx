"use client";

import { ArrowUpRight } from "lucide-react";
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
    chips: [{ label: "sdk-growth: 6.0x" }, { label: "+6" }],
    children: [
      {
        id: "adoption",
        name: "adoption",
        kind: "span",
        meta: "417.1M",
        secondaryMeta: "13.9/s",
        href: "#adoption",
      },
      {
        id: "shipping",
        name: "shipping-velocity",
        kind: "span",
        meta: "8,711 PRs",
        secondaryMeta: "2.2x",
        href: "#shipping-velocity",
      },
      {
        id: "agents",
        name: "agents-and-humans",
        kind: "agent",
        meta: "114K/day",
        chips: [{ label: "skills: 23,800" }],
        href: "#agents-and-humans",
        children: [
          {
            id: "doc-reads",
            name: "doc-reads",
            kind: "tool",
            meta: "114K/day",
            href: "#agents-and-humans",
          },
          {
            id: "langfuse-skills",
            name: "langfuse-skills",
            kind: "tool",
            meta: "23,800",
            href: "#agents-and-humans",
          },
        ],
      },
      {
        id: "community",
        name: "community",
        kind: "generation",
        meta: "359 PRs",
        secondaryMeta: "234 builders",
        href: "#community-contributions",
      },
      {
        id: "ships",
        name: "year-in-ships",
        kind: "generation",
        meta: "133 launches",
        href: "#year-in-ships",
      },
      {
        id: "customers",
        name: "customers",
        kind: "span",
        meta: "14 stories",
        secondaryMeta: "3.5x",
        href: "#customers",
      },
    ],
  },
];

const almanacStats = [
  {
    value: "417.1M",
    label: "SDK downloads",
    sub: "Peaked at 23.3/sec in Nov",
    href: "#adoption",
  },
  {
    value: "8,711",
    label: "Merged PRs",
    sub: "9,779 commits, 133 launches",
    href: "#shipping-velocity",
  },
  {
    value: "114K/day",
    label: "Agent doc reads",
    sub: "23,800 skill downloads",
    href: "#agents-and-humans",
  },
  {
    value: "359",
    label: "Community PRs",
    sub: "+53% vs 2025, 234 builders",
    href: "#community-contributions",
  },
];

export function Hero() {
  return (
    <WrappedSection id="overview" className="pt-8 sm:pt-12 md:pt-14 pb-6">
      <div className="flex flex-col">
        <CornerBox className="overflow-hidden">
          <div className="border-b border-line-structure px-5 py-3 sm:px-8 flex flex-wrap items-center justify-between gap-2 text-[12px] text-text-tertiary">
            <span>Langfuse Annual Review</span>
            <span>Edition 02 (2026)</span>
            <span>Open Source Agent Evals &amp; Observability</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch divide-y lg:divide-y-0 lg:divide-x divide-line-structure">
            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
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
                <Text className="mt-5 text-left max-w-lg text-[17px] sm:text-[20px] leading-snug text-text-primary text-balance">
                  2026 was the year coding agents joined the engineering team
                  full force.
                </Text>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  size="small"
                  href="#year-in-ships"
                  wrapperClassName="w-auto"
                >
                  Year in ships
                </Button>
                <Button
                  variant="secondary"
                  size="small"
                  href="#community-contributions"
                  wrapperClassName="w-auto"
                >
                  Contributor Trace
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6 p-5 sm:p-6 bg-surface-1/40 flex flex-col justify-center">
              <div className="rounded-[2px] border border-line-structure bg-surface-bg overflow-hidden">
                <ObservationTree nodes={wrappedObservations} />
              </div>
            </div>
          </div>
        </CornerBox>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 -mt-px border-l border-t border-line-structure">
          {almanacStats.map((stat) => (
            <a
              key={stat.label}
              href={stat.href}
              className="group border-r border-b border-line-structure bg-surface-bg p-5 hover:bg-surface-1 transition-colors no-underline flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-analog font-medium text-[28px] sm:text-[32px] leading-none tabular-nums text-text-primary">
                  {stat.value}
                </span>
                <ArrowUpRight className="w-4 h-4 text-text-tertiary group-hover:text-text-primary transition-colors shrink-0" />
              </div>
              <div>
                <div className="text-[14px] font-medium text-text-primary">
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
    </WrappedSection>
  );
}
