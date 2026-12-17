"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  GitCommitHorizontal,
  Activity,
  Terminal,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { WrappedSection } from "./components/WrappedSection";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { TextHighlight } from "@/components/ui/text-highlight";
import { CornerBox } from "@/components/ui/corner-box";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ObservationTree, type ObservationNode } from "./ObservationTree";

type HeroVariation = "trace" | "diff" | "almanac" | "pulse";

const variations: Array<{
  id: HeroVariation;
  label: string;
  subtitle: string;
  icon: typeof Activity;
}> = [
  {
    id: "trace",
    label: "1. Trace of 2026",
    subtitle: "Observation tree",
    icon: Activity,
  },
  {
    id: "diff",
    label: "2. 2025 -> 2026 Diff",
    subtitle: "Side-by-side developer diff",
    icon: Terminal,
  },
  {
    id: "almanac",
    label: "3. Editorial Almanac",
    subtitle: "Swiss broadsheet + KPI strip",
    icon: BookOpen,
  },
  {
    id: "pulse",
    label: "4. Live Pace Ticker",
    subtitle: "Real-time 23.3/sec counter",
    icon: Sparkles,
  },
];

const wrappedObservations: ObservationNode[] = [
  {
    id: "root",
    name: "langfuse.wrapped.2026",
    kind: "agent",
    meta: "365d",
    chips: [{ label: "vs_2025: 6.0x" }],
    children: [
      {
        id: "adoption",
        name: "adoption",
        kind: "span",
        meta: "417.1M",
        href: "#adoption",
        chips: [{ label: "vs_2025: 6.0x" }],
      },
      {
        id: "shipping",
        name: "shipping_velocity",
        kind: "span",
        meta: "8,711 PRs",
        href: "#shipping-velocity",
        chips: [{ label: "vs_2025: 2.2x" }],
        children: [
          {
            id: "commits",
            name: "commits",
            kind: "generation",
            meta: "9,779",
            href: "#shipping-velocity",
          },
          {
            id: "launches",
            name: "launches",
            kind: "event",
            meta: "133",
            href: "#year-in-ships",
          },
        ],
      },
      {
        id: "agents",
        name: "agents_and_humans",
        kind: "agent",
        meta: "114K/day",
        href: "#agents-and-humans",
        chips: [{ label: "new_in_2026: true" }, { label: "+23,800" }],
        children: [
          {
            id: "docs",
            name: "doc_reads",
            kind: "tool",
            meta: "114K/day",
            href: "#agents-and-humans",
          },
          {
            id: "skills",
            name: "skill_downloads",
            kind: "tool",
            meta: "23,800",
            href: "#agents-and-humans",
          },
        ],
      },
      {
        id: "community",
        name: "community",
        kind: "span",
        meta: "359 PRs",
        href: "#community-contributions",
        chips: [{ label: "vs_2025: +53%" }],
      },
      {
        id: "customers",
        name: "customers",
        kind: "span",
        meta: "15 stories",
        href: "#customers",
        chips: [{ label: "vs_2025: 3.8x" }],
      },
    ],
  },
];

function VariationTrace() {
  return (
    <CornerBox className="overflow-hidden">
      <div className="border-b border-line-structure bg-surface-1 px-4 py-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-[12px] font-mono">
        <div className="flex items-center gap-2 text-text-primary">
          <span className="inline-block h-2 w-2 rounded-full bg-text-primary" />
          <span>trace: langfuse-wrapped-2026</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-text-tertiary">
          <span>duration: 365d</span>
          <span>scale: 6.0x vs 2025</span>
          <span className="rounded-[2px] border border-line-structure bg-surface-bg px-1.5 py-0.5 text-text-primary">
            status: shipped
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-line-structure">
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div>
            <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2.5 py-1 text-[12px] font-mono text-text-secondary">
              Year in Review (2026)
            </span>
            <Heading
              as="h1"
              size="big"
              className="mt-5 text-left font-medium leading-[102%] tracking-tight"
            >
              <span className="block">Langfuse</span>
              <span className="mt-1 flex flex-wrap items-baseline gap-x-3">
                <TextHighlight
                  highlightClassName="mix-blend-multiply"
                  className="whitespace-nowrap"
                >
                  Wrapped
                </TextHighlight>
                <span className="tabular-nums">2026</span>
              </span>
            </Heading>
            <Text className="mt-5 text-left max-w-lg text-[16px] sm:text-[18px] leading-relaxed text-text-secondary">
              2026 was the year coding agents joined the engineering team full
              force.
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="primary"
              size="default"
              href="#adoption"
              wrapperClassName="w-auto"
            >
              Explore the trace
            </Button>
            <Button
              variant="secondary"
              size="default"
              href="#community-contributions"
              wrapperClassName="w-auto"
            >
              Get your Contributor Card
            </Button>
          </div>
        </div>

        <div className="lg:col-span-6 p-5 sm:p-6 lg:p-7 bg-surface-1/40 flex flex-col justify-center">
          <div className="rounded-[2px] border border-line-structure bg-surface-bg overflow-hidden">
            <ObservationTree nodes={wrappedObservations} />
          </div>
        </div>
      </div>
    </CornerBox>
  );
}

const diffRows = [
  {
    key: "sdk_downloads",
    y2025: "69.1M (2.2/s)",
    y2026: "417.1M (23.3/s peak)",
    delta: "6.0x",
  },
  {
    key: "github_stars",
    y2025: "19,603",
    y2026: "38,586 (+55/day)",
    delta: "+97%",
  },
  {
    key: "merged_prs",
    y2025: "3,981",
    y2026: "8,711 (9,779 commits)",
    delta: "2.2x",
  },
  {
    key: "agent_docs",
    y2025: "0",
    y2026: "114K/day in Nov",
    delta: "New",
  },
  {
    key: "skills",
    y2025: "0",
    y2026: "23,800 downloads",
    delta: "New",
  },
  {
    key: "community_prs",
    y2025: "235 (171 builders)",
    y2026: "359 (229 builders)",
    delta: "+53%",
  },
];

function VariationDiff() {
  return (
    <div className="flex flex-col">
      <CornerBox
        withStripes
        className="px-6 py-8 sm:px-10 sm:py-12 flex flex-col items-center text-center gap-4"
      >
        <div className="inline-flex items-center gap-2 rounded-[2px] border border-line-structure bg-surface-bg px-3 py-1 text-[12px] font-mono text-text-secondary">
          <GitCommitHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span className="whitespace-pre [font-variant-ligatures:none] [font-feature-settings:'calt'_0,'liga'_0]">
            git diff 2025..2026 --stat
          </span>
        </div>
        <Heading
          as="h1"
          size="big"
          className="font-medium leading-[104%] text-center"
        >
          Langfuse{" "}
          <TextHighlight
            highlightClassName="mix-blend-multiply"
            className="whitespace-nowrap"
          >
            Wrapped
          </TextHighlight>{" "}
          <span className="tabular-nums">2026</span>
        </Heading>
        <Text className="max-w-xl text-center text-[16px] sm:text-[18px] text-text-secondary">
          2026 was the year coding agents joined the engineering team full
          force.
        </Text>
      </CornerBox>

      <CornerBox className="-mt-px overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line-structure">
          <div className="p-5 sm:p-6 bg-surface-1/40">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-line-structure">
              <span className="font-mono text-[13px] font-medium text-text-tertiary">
                --- 2025
              </span>
              <span className="text-[12px] text-text-tertiary">
                Humans wired up SDKs
              </span>
            </div>
            <div className="flex flex-col gap-2 font-mono text-[12px] sm:text-[13px]">
              {diffRows.map((row) => (
                <div
                  key={row.key}
                  className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-3 rounded-[2px] border border-line-structure/60 bg-surface-bg/70 px-3 py-2 text-text-tertiary"
                >
                  <span className="whitespace-nowrap">- {row.key}</span>
                  <span className="tabular-nums whitespace-nowrap">
                    {row.y2025}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 sm:p-6 bg-surface-bg">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-line-structure">
              <span className="font-mono text-[13px] font-medium text-text-primary">
                +++ 2026
              </span>
              <span className="text-[12px] font-medium text-text-primary">
                Coding agents joined the team
              </span>
            </div>
            <div className="flex flex-col gap-2 font-mono text-[12px] sm:text-[13px]">
              {diffRows.map((row) => (
                <div
                  key={row.key}
                  className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-3 rounded-[2px] border border-line-structure bg-surface-1 px-3 py-2 text-text-primary"
                >
                  <span className="whitespace-nowrap">+ {row.key}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="tabular-nums font-medium whitespace-nowrap">
                      {row.y2026}
                    </span>
                    <span className="rounded-[2px] border border-line-structure bg-surface-bg px-1.5 py-0.5 text-[11px] tabular-nums text-text-secondary">
                      {row.delta}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </CornerBox>
    </div>
  );
}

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
    sub: "+53% vs 2025, 229 builders",
    href: "#community-contributions",
  },
];

function VariationAlmanac() {
  return (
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
                <span className="mt-1 flex flex-wrap items-baseline gap-x-3">
                  <TextHighlight
                    highlightClassName="mix-blend-multiply"
                    className="whitespace-nowrap"
                  >
                    Wrapped
                  </TextHighlight>
                  <span className="tabular-nums">2026</span>
                </span>
              </Heading>
              <Text className="mt-5 text-left max-w-lg text-[17px] sm:text-[20px] leading-snug text-text-primary text-balance">
                2026 was the year coding agents joined the engineering team full
                force.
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
  );
}

function VariationPulse() {
  const [paceMode, setPaceMode] = useState<"november" | "year">("november");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveDownloads, setLiveDownloads] = useState(0);
  const [liveDocReads, setLiveDocReads] = useState(0);

  const paceRef = useRef(paceMode);
  paceRef.current = paceMode;

  useEffect(() => {
    let lastTime = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const sdkRate = paceRef.current === "november" ? 23.3 : 13.9;
      const docsRate = paceRef.current === "november" ? 1.32 : 0.85;
      setElapsedSeconds((prev) => prev + dt);
      setLiveDownloads((prev) => prev + sdkRate * dt);
      setLiveDocReads((prev) => prev + docsRate * dt);
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const sdkPerSec = paceMode === "november" ? 23.3 : 13.9;
  const wholeSeconds = Math.floor(elapsedSeconds);

  return (
    <CornerBox className="overflow-hidden">
      <div className="border-b border-line-structure bg-surface-1 px-5 py-3 sm:px-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[12px] text-text-secondary">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-text-primary opacity-40" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-text-primary" />
          </span>
          <span className="tabular-nums">
            Live 2026 pace ({wholeSeconds}s elapsed)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPaceMode("november")}
            className={cn(
              "px-2.5 py-1 rounded-[2px] border text-[12px] font-medium transition-colors cursor-pointer",
              paceMode === "november"
                ? "border-line-cta bg-surface-bg text-text-primary"
                : "border-line-structure bg-transparent text-text-tertiary hover:text-text-primary",
            )}
          >
            November peak (23.3/sec)
          </button>
          <button
            type="button"
            onClick={() => setPaceMode("year")}
            className={cn(
              "px-2.5 py-1 rounded-[2px] border text-[12px] font-medium transition-colors cursor-pointer",
              paceMode === "year"
                ? "border-line-cta bg-surface-bg text-text-primary"
                : "border-line-structure bg-transparent text-text-tertiary hover:text-text-primary",
            )}
          >
            2026 average (13.9/sec)
          </button>
        </div>
      </div>

      <div className="p-6 sm:p-8 lg:p-10 flex flex-col gap-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div>
            <Heading
              as="h1"
              size="big"
              className="text-left font-medium leading-[102%] flex flex-wrap items-baseline gap-x-3"
            >
              <span>Langfuse</span>
              <TextHighlight
                highlightClassName="mix-blend-multiply"
                className="whitespace-nowrap"
              >
                Wrapped
              </TextHighlight>
              <span className="tabular-nums">2026</span>
            </Heading>
            <Text className="mt-4 text-left max-w-xl text-[16px] sm:text-[18px] text-text-secondary">
              2026 was the year coding agents joined the engineering team full
              force.
            </Text>
          </div>
          <Button
            variant="primary"
            size="default"
            href="#adoption"
            wrapperClassName="w-auto shrink-0"
          >
            See the full breakdown
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-line-structure">
          <div className="border-r border-b border-line-structure bg-surface-1 p-5 flex flex-col justify-between gap-2">
            <div className="text-[12px] text-text-tertiary">
              Estimated SDK downloads while you read
            </div>
            <div className="font-analog font-medium text-[36px] sm:text-[42px] leading-none tabular-nums text-text-primary">
              +{Intl.NumberFormat("en-US").format(Math.floor(liveDownloads))}
            </div>
            <div className="text-[12px] font-mono text-text-secondary">
              {sdkPerSec}/sec (vs 2.2/sec in 2025)
            </div>
          </div>

          <div className="border-r border-b border-line-structure bg-surface-1 p-5 flex flex-col justify-between gap-2">
            <div className="text-[12px] text-text-tertiary">
              Estimated AI agent markdown doc reads
            </div>
            <div className="font-analog font-medium text-[36px] sm:text-[42px] leading-none tabular-nums text-text-primary">
              +{Intl.NumberFormat("en-US").format(Math.floor(liveDocReads))}
            </div>
            <div className="text-[12px] font-mono text-text-secondary">
              114K/day peak in November (0 in 2025)
            </div>
          </div>

          <div className="border-r border-b border-line-structure bg-surface-1 p-5 flex flex-col justify-between gap-3">
            <div className="text-[12px] text-text-tertiary">
              SDK download pace acceleration
            </div>
            <div className="flex flex-col gap-2 text-[11px] font-mono">
              <div className="flex items-center gap-2">
                <span className="w-16 text-text-tertiary shrink-0">2025</span>
                <div className="flex-1 h-2 bg-surface-bg border border-line-structure">
                  <div className="h-full bg-text-tertiary/50 w-[10%]" />
                </div>
                <span className="w-14 text-right tabular-nums text-text-tertiary">
                  2.2/s
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-16 text-text-secondary shrink-0">
                  2026 avg
                </span>
                <div className="flex-1 h-2 bg-surface-bg border border-line-structure">
                  <div className="h-full bg-text-secondary w-[60%]" />
                </div>
                <span className="w-14 text-right tabular-nums text-text-secondary">
                  13.9/s
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-16 text-text-primary font-medium shrink-0">
                  Nov peak
                </span>
                <div className="flex-1 h-2 bg-surface-bg border border-line-structure">
                  <div className="h-full bg-text-primary w-full" />
                </div>
                <span className="w-14 text-right tabular-nums text-text-primary font-medium">
                  23.3/s
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </CornerBox>
  );
}

export function Hero() {
  const [active, setActive] = useState<HeroVariation>("almanac");

  return (
    <WrappedSection
      id="overview"
      className="pt-5 sm:pt-8 md:pt-[44px] lg:pt-[48px] pb-4"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-line-structure bg-surface-1 px-3 py-2">
        <span className="text-[12px] font-medium text-text-secondary px-1">
          Hero preview (4 variations)
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {variations.map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setActive(v.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-[12px] font-medium transition-colors cursor-pointer",
                  active === v.id
                    ? "border-line-cta bg-surface-bg text-text-primary"
                    : "border-line-structure bg-transparent text-text-tertiary hover:text-text-primary hover:bg-surface-bg/60",
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{v.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={active}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          {active === "trace" && <VariationTrace />}
          {active === "diff" && <VariationDiff />}
          {active === "almanac" && <VariationAlmanac />}
          {active === "pulse" && <VariationPulse />}
        </motion.div>
      </AnimatePresence>
    </WrappedSection>
  );
}
