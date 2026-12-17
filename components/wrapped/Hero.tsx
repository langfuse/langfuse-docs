"use client";

import Link from "next/link";
import { WrappedSection } from "./components/WrappedSection";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { ObservationTree, type ObservationNode } from "./ObservationTree";

const yearTrace: ObservationNode[] = [
  {
    id: "year",
    name: "2026",
    kind: "agent",
    meta: "Langfuse",
    children: [
      {
        id: "adoption",
        name: "Adoption",
        kind: "generation",
        meta: "417.1M",
        href: "#adoption",
      },
      {
        id: "shipping",
        name: "Shipping velocity",
        kind: "generation",
        meta: "8,711 PRs",
        href: "#shipping-velocity",
      },
      {
        id: "agents",
        name: "Agents and humans",
        kind: "agent",
        meta: "114K/day",
        href: "#agents-and-humans",
      },
      {
        id: "community",
        name: "Community",
        kind: "generation",
        meta: "359 PRs",
        href: "#community-contributions",
      },
      {
        id: "ships",
        name: "Year in ships",
        kind: "event",
        meta: "133",
        href: "#year-in-ships",
      },
      {
        id: "customers",
        name: "Customers",
        kind: "span",
        meta: "14 stories",
        href: "#customers",
      },
    ],
  },
];

const almanacStats = [
  {
    value: "417.1M",
    label: "SDK downloads",
    delta: "6.0x",
    href: "#adoption",
  },
  {
    value: "8,711",
    label: "Merged PRs",
    delta: "2.2x",
    href: "#shipping-velocity",
  },
  {
    value: "114K/day",
    label: "Agent doc reads",
    delta: "New",
    href: "#agents-and-humans",
  },
  {
    value: "359",
    label: "Community PRs",
    delta: "+53%",
    href: "#community-contributions",
  },
];

export function Hero() {
  return (
    <WrappedSection
      id="overview"
      className="pt-10 sm:pt-14 md:pt-16 pb-6 text-center"
    >
      <Text size="s" className="font-analog text-text-tertiary">
        Langfuse
      </Text>
      <Heading
        as="h1"
        size="big"
        className="mt-2 font-analog text-[4.5rem] leading-none sm:text-[6.5rem]"
      >
        2026
      </Heading>
      <Text className="mx-auto mt-4 max-w-[36ch] text-text-secondary">
        Coding agents joined the engineering team full force.
      </Text>

      <div className="mx-auto mt-10 max-w-[560px] border border-line-structure bg-surface-beige-accent px-2 py-3 text-left">
        <div className="mb-2 px-3 text-left font-analog text-[12px] text-text-tertiary">
          Year trace
        </div>
        <ObservationTree nodes={yearTrace} variant="analog" />
      </div>

      <div className="mx-auto mt-8 grid max-w-[720px] grid-cols-2 gap-px overflow-hidden border border-line-structure bg-line-structure sm:grid-cols-4">
        {almanacStats.map((stat) => (
          <Link
            key={stat.href}
            href={stat.href}
            className="bg-surface-bg px-4 py-4 text-left transition-colors hover:bg-surface-1"
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-analog text-[1.65rem] leading-none text-text-primary">
                {stat.value}
              </span>
              <span className="text-[12px] tabular-nums text-text-tertiary">
                {stat.delta}
              </span>
            </div>
            <div className="mt-2 text-[13px] text-text-secondary">
              {stat.label}
            </div>
          </Link>
        ))}
      </div>
    </WrappedSection>
  );
}
