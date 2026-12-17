"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import { useWrappedData } from "./WrappedDataContext";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ShipHighlight {
  id: string;
  shortLabel: string;
  date: string;
  tag: string;
  title: string;
  summary: string;
  points: string[];
  image: string;
  imageAlt: string;
  changelogUrl: string;
  docsUrl?: string;
}

const shipHighlights: ShipHighlight[] = [
  {
    id: "langfuse-v4",
    shortLabel: "Langfuse v4",
    date: "August 2026",
    tag: "Scale & Architecture",
    title: "Langfuse v4: built to handle data at scale",
    summary:
      "Langfuse v4 moved the platform to an observations-first architecture so large production projects stay fast as trace volumes grow.",
    points: [
      "Millisecond initial table loads and at least 10x faster dashboards on large projects",
      "Unified Events table and v2 Observations API removing separate trace/observation joins",
      "Zero-downtime rollout across Langfuse Cloud and self-hosted Helm and Docker deployments",
    ],
    image: "/images/changelog/2026-08-17-langfuse-v4/langfuse-v4-bento.png",
    imageAlt: "Langfuse v4 observations-first architecture overview",
    changelogUrl: "/changelog/2026-08-17-langfuse-v4",
    docsUrl: "/docs/observability/overview",
  },
  {
    id: "new-eval-experience",
    shortLabel: "New Eval experience",
    date: "August 2026",
    tag: "Evaluations",
    title: "Reusable evaluators",
    summary:
      "Evaluations now use reusable evaluators, live tests against real data, and rules that score production traffic and experiments the same way.",
    points: [
      "Create and iterate on LLM-as-a-Judge and Python or TypeScript code evaluators in one flow",
      "Preview evaluator output on real observations before turning rules live",
      "Rebuilt experiment comparison and CI gating to catch regressions before release",
    ],
    image: "/images/changelog/2026-08-22-evaluation-experience.png",
    imageAlt: "Rebuilt Langfuse Evaluation experience with reusable evaluators",
    changelogUrl: "/changelog/2026-08-22-reusable-evaluators-and-rules",
    docsUrl: "/docs/evaluation/overview",
  },
  {
    id: "halo",
    shortLabel: "Halo",
    date: "September 2026",
    tag: "AI Assistant",
    title: "Halo: your in-app AI engineering partner",
    summary:
      "Halo brings the same Langfuse project tools used by external coding agents directly into the Langfuse UI so teams can investigate issues, build datasets, and author dashboards conversationally.",
    points: [
      "Runs Python analysis over thousands of observations inside an isolated sandbox",
      "Builds custom dashboards, creates evaluation datasets, and surfaces failure patterns",
      "Available across Langfuse Cloud and self-hosted deployments",
    ],
    image: "/images/blog/2026-10-23-halo/halo-engineering.png",
    imageAlt: "Halo AI assistant analyzing Langfuse observations in-app",
    changelogUrl: "/changelog/2026-09-03-langfuse-assistant",
    docsUrl: "/docs/api-and-data-platform/features/halo",
  },
  {
    id: "langfuse-skill",
    shortLabel: "Langfuse Skill",
    date: "May 2026",
    tag: "Coding Agents",
    title: "The Langfuse Skill",
    summary:
      "An open Agent Skills playbook (npx skills add langfuse/skills) that teaches Claude Code, Cursor, Codex, and other coding agents how to instrument apps, manage prompts, and run evals end to end.",
    points: [
      "Downloaded 23,800 times on skills.sh across 7 official skills in 2026",
      "Pairs with the Langfuse CLI and MCP server so agents inspect real traces as they code",
      "Built for Claude Code, Cursor, OpenAI Codex, GitHub Copilot, and OpenCode",
    ],
    image: "/images/blog/2026-05-31-langfuse-may-update/agent-skill.png",
    imageAlt: "The official Langfuse Skill for coding agents",
    changelogUrl: "/changelog/2026-05-26-langfuse-agent-skill",
    docsUrl: "/docs/api-and-data-platform/features/agent-skill",
  },
  {
    id: "mcp-server",
    shortLabel: "MCP server",
    date: "May 2026",
    tag: "Coding Agents",
    title: "Langfuse MCP server",
    summary:
      "Agents can read observations, metrics, scores, datasets, and comments through the hosted MCP server.",
    points: [
      "Works in tools that cannot install the CLI, such as Claude Desktop",
      "Read and write access follows the project API key",
      "The same project tools the Langfuse skill uses, over MCP",
    ],
    image: "/images/changelog/2026-12-02-mcp-apps-widgets.png",
    imageAlt:
      "Interactive Langfuse model distribution chart rendered inline in chat via the MCP server",
    changelogUrl: "/changelog/2026-05-29-mcp-update",
    docsUrl: "/docs/api-and-data-platform/features/mcp-server",
  },
  {
    id: "skill-management",
    shortLabel: "Skill Management",
    date: "November 2026",
    tag: "Prompt & Skill Management",
    title: "Skill Management: version and trace agent skills",
    summary:
      "Alongside Prompt Management, Langfuse now lets teams centrally store, version, label, and iterate on multi-file agent skills — and trace every skill loaded in production.",
    points: [
      "Version SKILL.md instructions and supporting files with labels and file diffs across UI, CLI, SDKs, API, and MCP",
      "Link generations and skill-loading tool calls to exact skill versions inside traces",
      "Track skill usage counts, loaded files, and linked observations from one Usage tab",
    ],
    image:
      "/images/blog/2026-10-31-langfuse-october-update/skill-management.png",
    imageAlt:
      "Skill Management in Langfuse for versioning and tracing agent skills",
    changelogUrl: "/changelog/2026-11-03-skill-management",
    docsUrl: "/docs/skill-management/overview",
  },
  {
    id: "topics",
    shortLabel: "Topics",
    date: "November 2026",
    tag: "Observability",
    title: "Topics: know what users actually do",
    summary:
      "Topics continuously groups production traces into named, evolving clusters so engineering and product teams spot emerging user intents and failure modes without reading every trace.",
    points: [
      "Automatically labels incoming traces and tracks volume, latency, cost, and sentiment per topic",
      "Surfaces unexpected shifts and broken agent flows before users report them",
      "Jump directly from any topic cluster into the underlying traces and evaluation sets",
    ],
    image: "/images/blog/2026-11-30-langfuse-november-update/topics.png",
    imageAlt: "Topics clustering production traces in Langfuse",
    changelogUrl: "/changelog/2026-11-24-topics",
    docsUrl: "/docs/observability/features/topics",
  },
  {
    id: "jev-as-a-judge",
    shortLabel: "Jev as a judge",
    date: "September 2026",
    tag: "Evaluations",
    title: "Jev as a judge: fast, calibrated decision models",
    summary:
      "We partnered with TypeSafe to bring System One decision models natively into Langfuse evaluators, giving teams deterministic, calibrated judgment at a fraction of LLM-as-a-Judge cost and latency.",
    points: [
      "Ask typed boolean, categorical, or numeric questions with calibrated probability scores",
      "Sub-second evaluation latency at $0.042 per million input tokens",
      "Run across production observations, traces, and experiments alongside LLM and code judges",
    ],
    image:
      "/images/blog/2026-09-30-langfuse-september-update/jev-as-a-judge.png",
    imageAlt: "Jev as a judge decision model evaluator in Langfuse",
    changelogUrl: "/changelog/2026-09-22-jev-as-a-judge",
    docsUrl: "/docs/evaluation/evaluation-methods/decision-models",
  },
  {
    id: "trace-level-evals",
    shortLabel: "Trace-level evals",
    date: "December 2026",
    tag: "Evaluations",
    title: "Trace-level evaluations for multi-step agents",
    summary:
      "Agents do not fail in a single model call. They fail across tool calls and handoffs. Trace-level evals score the whole agent run, with every tool call and intermediate step in view.",
    points: [
      "Scores the full agent run from the trace's messages, with repeated history removed",
      "Works with LLM-as-a-Judge, Jev decision models, and Python or TypeScript code evaluators",
      "Configurable across UI, Public API, and the Langfuse MCP server",
    ],
    image: "/images/docs/observability/messages-view-single-thread.png",
    imageAlt:
      "Langfuse trace Messages tab showing system prompt, user question, reasoning, tool calls, and final answer",
    changelogUrl: "/changelog/2026-12-04-trace-evaluations-beta",
    docsUrl: "/docs/evaluation/get-started/evaluate-production-traffic",
  },
  {
    id: "ai-gateway",
    shortLabel: "AI Gateway",
    date: "November 2026",
    tag: "AI Gateway",
    title: "Langfuse AI Gateway",
    summary:
      "Route OpenAI, Anthropic, Bedrock, Vertex, and Azure traffic through Langfuse to trace every call, centralize provider keys, enforce spend budgets, and run guardrails with zero SDK changes.",
    points: [
      "Per-user and service-account gateway keys with spend caps and usage analytics",
      "Virtual models with weighted load balancing and ordered cross-provider fallbacks",
      "Built-in guardrails for PII redaction, secrets, and prompt injection plus native coding-agent support",
    ],
    image: "/images/docs/ai-gateway/analytics.png",
    imageAlt: "Langfuse AI Gateway analytics and model routing",
    changelogUrl: "/changelog/2026-11-04-ai-gateway-public-beta",
    docsUrl: "/docs/gateway/overview",
  },
  {
    id: "enterprise",
    shortLabel: "Enterprise",
    date: "October to December 2026",
    tag: "Enterprise & Security",
    title: "Enterprise scale, security, and governance",
    summary:
      "Built for regulated and large-scale engineering organizations running Langfuse across thousands of engineers on Cloud or inside their own VPCs.",
    points: [
      "FIPS 140-3 mode with hardened UBI 9 images for regulated and government deployments",
      "Read-access audit logs recording every trace, observation, score, and export across UI, API, and MCP",
      "SCIM groups with Microsoft Entra ID, org-wide API keys, self-service SSO, and IAM role auth for S3 and Bedrock",
    ],
    image: "/images/changelog/2026-11-17-read-access-audit-logs.png",
    imageAlt: "Enterprise read-access audit logs and governance in Langfuse",
    changelogUrl: "/changelog/2026-11-17-read-access-audit-logs",
    docsUrl: "/docs/administration/audit-logs",
  },
];

function HighlightsCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const total = shipHighlights.length;
  const active = shipHighlights[activeIndex];

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label="2026 flagship ships"
      className="border border-line-structure bg-surface-bg focus:outline-none focus-visible:border-line-cta"
    >
      <div className="border-b border-line-structure px-5 py-3.5 lg:px-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {shipHighlights.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Show ${item.shortLabel}`}
              aria-current={idx === activeIndex ? "true" : undefined}
              className={cn(
                "px-2.5 py-1 rounded-[2px] border text-[12px] font-medium transition-colors cursor-pointer",
                idx === activeIndex
                  ? "border-line-cta bg-surface-1 text-text-primary"
                  : "border-line-structure bg-surface-bg text-text-tertiary hover:text-text-primary hover:bg-surface-1",
              )}
            >
              {item.shortLabel}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          <span className="text-[12px] font-mono tabular-nums text-text-tertiary mr-1">
            {activeIndex + 1} / {total}
          </span>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous highlight"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next highlight"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={active.id}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 lg:p-6 items-center"
        >
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[12px]">
                <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 font-medium text-text-primary">
                  {active.tag}
                </span>
                <span className="text-text-tertiary">{active.date}</span>
              </div>
              <h3 className="mt-3 text-[24px] sm:text-[30px] font-medium font-analog text-text-primary leading-[112%] text-balance">
                {active.title}
              </h3>
              <p className="mt-3 text-[14px] text-text-secondary leading-relaxed">
                {active.summary}
              </p>
              <ul className="mt-4 space-y-2 text-[13px] text-text-secondary">
                {active.points.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-text-tertiary shrink-0" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button
                variant="primary"
                size="small"
                href={active.changelogUrl}
                wrapperClassName="w-auto"
              >
                Read changelog
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
              {active.docsUrl && (
                <Button
                  variant="secondary"
                  size="small"
                  href={active.docsUrl}
                  wrapperClassName="w-auto"
                >
                  View docs
                </Button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <Link
              href={active.changelogUrl}
              className="flex items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 overflow-hidden aspect-[16/9] p-2 group"
            >
              <img
                src={active.image}
                alt={active.imageAlt}
                className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
              />
            </Link>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

interface LaunchItemProps {
  title: string;
  route: string;
}

function LaunchItem({ title, route }: LaunchItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPermanent, setIsPermanent] = useState(false);
  const [justLockedIn, setJustLockedIn] = useState(false);
  const hoverTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isHovered && !isPermanent) {
      hoverTimerRef.current = setTimeout(() => {
        setIsPermanent(true);
        setJustLockedIn(true);
        setTimeout(() => setJustLockedIn(false), 1000);
      }, 750);
    } else {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
    }

    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
    };
  }, [isHovered, isPermanent]);

  const shouldShowStar = isHovered || isPermanent;

  return (
    <Link
      href={route}
      className="group relative flex items-center py-1.5 px-2.5 -mx-2.5 rounded-[2px] hover:bg-surface-1 transition-colors text-[13px] text-text-secondary hover:text-text-primary no-underline"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span className="mr-2 flex-shrink-0 relative w-4 flex items-center justify-start">
        <motion.span
          initial={{ opacity: 0, scale: 0.5, x: -4 }}
          animate={
            shouldShowStar
              ? { opacity: 1, scale: 1, x: 0 }
              : { opacity: 0, scale: 0.5, x: -4 }
          }
          transition={{
            duration: 0.2,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute left-0 text-base leading-none z-10"
        >
          <motion.span
            animate={
              justLockedIn
                ? {
                    scale: [1, 1.4, 1.2, 1.3, 1],
                    rotate: [0, 15, -15, 10, 0],
                  }
                : {}
            }
            transition={{
              duration: 0.6,
              ease: [0.34, 1.56, 0.64, 1],
            }}
            className="inline-block"
          >
            ⭐
          </motion.span>
          {justLockedIn && (
            <>
              {[...Array(6)].map((_, i) => (
                <motion.span
                  key={i}
                  className="absolute text-xs"
                  initial={{ opacity: 1, scale: 0, x: 0, y: 0 }}
                  animate={{
                    opacity: [1, 1, 0],
                    scale: [0, 1, 0.8],
                    x: Math.cos((i * Math.PI * 2) / 6) * 16,
                    y: Math.sin((i * Math.PI * 2) / 6) * 16,
                  }}
                  transition={{
                    duration: 0.8,
                    delay: i * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{
                    left: "50%",
                    top: "50%",
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  ✨
                </motion.span>
              ))}
            </>
          )}
        </motion.span>
        <span className={shouldShowStar ? "opacity-0" : "opacity-100"}>-</span>
      </span>
      <span className="truncate">{title}</span>
    </Link>
  );
}

interface MonthlyLaunchesCarouselProps {
  months: string[];
  launchesByMonth: Record<
    string,
    Array<{
      title: string;
      route: string;
    }>
  >;
  totalLaunches: number;
}

function MonthlyLaunchesCarousel({
  months,
  launchesByMonth,
  totalLaunches,
}: MonthlyLaunchesCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const total = months.length;
  const activeKey = months[activeIndex];
  const [yearStr, monthStr] = activeKey.split("-");
  const activeDate = new Date(parseInt(yearStr), parseInt(monthStr) - 1, 1);
  const activeMonthName = activeDate.toLocaleDateString("en-US", {
    month: "long",
  });
  const activeLaunches = launchesByMonth[activeKey] ?? [];

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  const getMonthHighlight = (month: string) => {
    if (month === "08") {
      return {
        label: "Langfuse v4",
        url: "/changelog/2026-08-17-langfuse-v4",
      };
    }
    if (month === "11") {
      return {
        label: "AI Gateway & Skill Management",
        url: "/changelog/2026-11-04-ai-gateway-public-beta",
      };
    }
    return null;
  };

  const highlight = getMonthHighlight(monthStr);

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="region"
      aria-roledescription="carousel"
      aria-label="2026 launches by month"
      className="border border-t-0 border-line-structure bg-surface-bg focus:outline-none focus-visible:border-line-cta"
    >
      <div className="border-b border-line-structure px-5 py-4 lg:px-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[20px] sm:text-[22px] font-medium font-analog text-text-primary leading-[120%]">
              All {totalLaunches} launches by month
            </h3>
            <p className="hidden lg:block mt-0.5 text-[12px] text-text-tertiary">
              Flip through each month of 2026, or hold hover to star your
              favorite launches
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[12px] font-mono tabular-nums text-text-tertiary mr-1">
              {activeIndex + 1} / {total}
            </span>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {months.map((monthKey, idx) => {
            const [y, m] = monthKey.split("-");
            const shortName = new Date(
              parseInt(y),
              parseInt(m) - 1,
              1,
            ).toLocaleDateString("en-US", { month: "short" });
            const count = launchesByMonth[monthKey]?.length ?? 0;

            return (
              <button
                key={monthKey}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Show ${shortName} launches`}
                aria-current={idx === activeIndex ? "true" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-[12px] font-medium transition-colors cursor-pointer",
                  idx === activeIndex
                    ? "border-line-cta bg-surface-1 text-text-primary"
                    : "border-line-structure bg-surface-bg text-text-tertiary hover:text-text-primary hover:bg-surface-1",
                )}
              >
                <span>{shortName}</span>
                <span className="font-mono text-[11px] tabular-nums text-text-tertiary">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeKey}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="p-5 lg:p-6"
        >
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <h4 className="text-[22px] sm:text-[26px] font-medium font-analog text-text-primary leading-[115%]">
              {activeMonthName} {yearStr}
            </h4>
            <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 text-[12px] font-mono tabular-nums text-text-secondary">
              {activeLaunches.length}{" "}
              {activeLaunches.length === 1 ? "launch" : "launches"}
            </span>
            {highlight && (
              <Link
                href={highlight.url}
                className="inline-flex items-center px-2 py-0.5 text-[12px] font-medium rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors no-underline"
              >
                {highlight.label}
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-0.5">
            {activeLaunches.map((launch) => (
              <LaunchItem key={launch.route} {...launch} />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export function Launches() {
  const allPages = useWrappedData()
    .changelogPages.filter(
      (page) =>
        page.frontMatter?.date &&
        new Date(page.frontMatter.date as string).getUTCFullYear() === 2026,
    )
    .sort(
      (a, b) =>
        new Date(a.frontMatter?.date as string).getTime() -
        new Date(b.frontMatter?.date as string).getTime(),
    );

  const launchesByMonth = allPages.reduce(
    (acc, page) => {
      const date = new Date(page.frontMatter?.date as string);
      const month = String(date.getUTCMonth() + 1).padStart(2, "0");
      const key = `${date.getUTCFullYear()}-${month}`;

      if (!acc[key]) {
        acc[key] = [];
      }

      acc[key].push({
        title:
          (page.frontMatter?.title as string | undefined) ||
          page.name ||
          "Untitled",
        route: page.route,
      });

      return acc;
    },
    {} as Record<
      string,
      Array<{
        title: string;
        route: string;
      }>
    >,
  );

  const months = Object.keys(launchesByMonth).sort((a, b) =>
    a.localeCompare(b),
  );

  return (
    <WrappedSection>
      <SectionHeading
        id="year-in-ships"
        title="Year in ships"
        subtitle={`Flagship ships, plus all ${allPages.length} launches below.`}
      />

      <HighlightsCarousel />

      {months.length > 0 && (
        <MonthlyLaunchesCarousel
          months={months}
          launchesByMonth={launchesByMonth}
          totalLaunches={allPages.length}
        />
      )}
    </WrappedSection>
  );
}
