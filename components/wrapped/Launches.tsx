"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Sparkles,
  CalendarDays,
} from "lucide-react";
import { useWrappedData } from "./WrappedDataContext";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ShipHighlight {
  id: string;
  shortLabel: string;
  date: string;
  title: string;
  tag: string;
  summary: string;
  points: string[];
  image: string;
  imageAlt: string;
  changelogUrl: string;
  docsUrl?: string;
}

const shipHighlights: ShipHighlight[] = [
  {
    id: "v4",
    shortLabel: "Langfuse v4",
    date: "August 2026",
    title: "Langfuse v4",
    tag: "Core Platform",
    summary:
      "Rebuilt around observations as first-class primitives, backed by a flat ClickHouse events table for sub-second analytics at billion-event scale.",
    points: [
      "Up to 10x faster queries across traces, observations, and dashboards",
      "Direct observation-level filtering, scoring, and evaluation without trace joins",
      "Unified v4 data model across Cloud and self-hosted deployments",
    ],
    image: "/images/changelog/2026-08-17-langfuse-v4/langfuse-v4-bento.png",
    imageAlt: "Langfuse v4 architecture and observations-first UI",
    changelogUrl: "/changelog/2026-08-17-langfuse-v4",
    docsUrl: "/docs/observability/data-model",
  },
  {
    id: "evals",
    shortLabel: "Eval Engine",
    date: "August 2026",
    title: "Reusable Evaluators & Rules",
    tag: "Evaluation",
    summary:
      "Separated reusable evaluator definitions from execution rules so teams can score live observations, traces, and experiments with one shared library.",
    points: [
      "Run LLM-as-a-judge, Python/TypeScript code evaluators, and decision models",
      "Attach one evaluator to multiple rules, queues, and CI/CD experiments",
      "Calibrate judges against human scores with built-in agreement analytics",
    ],
    image: "/images/changelog/2026-08-22-evaluation-experience.png",
    imageAlt: "Langfuse reusable evaluators and rules experience",
    changelogUrl: "/changelog/2026-08-22-reusable-evaluators-and-rules",
    docsUrl: "/docs/evaluation/overview",
  },
  {
    id: "halo",
    shortLabel: "Halo",
    date: "September 2026",
    title: "Halo (Langfuse AI Assistant)",
    tag: "AI Assistant",
    summary:
      "An agent built directly into the Langfuse UI that queries traces, inspects failures, creates evaluators, and builds dashboards using the same tools as external coding agents.",
    points: [
      "Investigates live production traces, costs, latencies, and error spikes",
      "Generates and iterates on datasets, evaluators, and custom dashboard widgets",
      "Available on Langfuse Cloud and self-hosted deployments",
    ],
    image: "/images/blog/2026-10-23-halo/halo-engineering.png",
    imageAlt: "Halo AI assistant inside the Langfuse UI",
    changelogUrl: "/changelog/2026-09-03-langfuse-assistant",
    docsUrl: "/docs/api-and-data-platform/features/halo",
  },
  {
    id: "agent-skills",
    shortLabel: "Agent Skills",
    date: "May 2026",
    title: "Langfuse Agent Skill & CLI",
    tag: "For Coding Agents",
    summary:
      "Shipped the official Langfuse Agent Skill and CLI so Claude Code, Cursor, Codex, and OpenCode can instrument apps, inspect traces, and manage prompts autonomously.",
    points: [
      "23,800 downloads of official langfuse/skills across coding-agent ecosystems",
      "Full public API access via npx @langfuse/cli for agents and power users",
      "Closed the loop between production traces and automated PR fixes",
    ],
    image: "/images/blog/2026-05-31-langfuse-may-update/agent-skill.png",
    imageAlt: "Langfuse Agent Skill for coding agents",
    changelogUrl: "/changelog/2026-05-26-langfuse-agent-skill",
    docsUrl: "/docs/api-and-data-platform/features/agent-skill",
  },
  {
    id: "mcp-server",
    shortLabel: "MCP Server",
    date: "May 2026",
    title: "Langfuse MCP Server & Apps",
    tag: "For Coding Agents",
    summary:
      "Expanded the Langfuse MCP server across prompts, datasets, experiments, evaluators, traces, and metrics, with interactive MCP widgets directly inside agent clients.",
    points: [
      "Read and write prompts, datasets, scores, observations, and metrics via MCP",
      "Interactive MCP Apps widgets for traces and scores inside Claude and Cursor",
      "Bundled Langfuse skills delivered natively to MCP-compatible clients",
    ],
    image: "/images/changelog/2026-12-02-mcp-apps-widgets.png",
    imageAlt: "Langfuse MCP server and interactive MCP widgets",
    changelogUrl: "/changelog/2026-05-29-mcp-update",
    docsUrl: "/docs/api-and-data-platform/features/mcp-server",
  },
  {
    id: "skill-management",
    shortLabel: "Skill Mgmt",
    date: "November 2026",
    title: "Skill Management",
    tag: "Prompts & Skills",
    summary:
      "Extended Prompt Management to version, label, and distribute full multi-file agent skills with supporting assets and trace linkage.",
    points: [
      "Version agent instructions and supporting files together with promotion labels",
      "Load versioned skills from the CLI, Python SDK, JS/TS SDK, or REST API",
      "Inspect which skills were available and loaded on every traced generation",
    ],
    image:
      "/images/blog/2026-10-31-langfuse-october-update/skill-management.png",
    imageAlt: "Langfuse Skill Management",
    changelogUrl: "/changelog/2026-11-03-skill-management",
    docsUrl: "/docs/skill-management/overview",
  },
  {
    id: "topics",
    shortLabel: "Topics",
    date: "November 2026",
    title: "Topics",
    tag: "Observability",
    summary:
      "Continuously clusters production traces into emerging themes so teams spot new user intents, failure modes, and regressions without manual tagging.",
    points: [
      "Automatic semantic clustering across high-volume agent traffic",
      "Surface spikes in errors, latency, cost, or low scores by topic",
      "Jump straight from a topic cluster to representative traces and datasets",
    ],
    image: "/images/blog/2026-11-30-langfuse-november-update/topics.png",
    imageAlt: "Langfuse Topics clustering in production traces",
    changelogUrl: "/changelog/2026-11-24-topics",
    docsUrl: "/docs/observability/features/topics",
  },
  {
    id: "jev",
    shortLabel: "Jev Decision Model",
    date: "September 2026",
    title: "Decision Model Evaluators (Jev)",
    tag: "Evaluation",
    summary:
      "Introduced Jev, a fast, deterministic decision model for typed, structured evaluation judgments without fragile free-form judge prompts.",
    points: [
      "Ask typed boolean or categorical questions over traces and observations",
      "Lower latency and cost than frontier LLM judges for high-volume traffic",
      "Writes native Langfuse scores with full rubric traceability",
    ],
    image:
      "/images/blog/2026-09-30-langfuse-september-update/jev-as-a-judge.png",
    imageAlt: "Jev decision model evaluator in Langfuse",
    changelogUrl: "/changelog/2026-09-22-jev-as-a-judge",
    docsUrl: "/docs/evaluation/evaluation-methods/decision-models",
  },
  {
    id: "trace-evals",
    shortLabel: "Trace Evals",
    date: "December 2026",
    title: "Full-Trace Agent Evaluations",
    tag: "Evaluation",
    summary:
      "Evaluate complete multi-step agent trajectories end to end with tool calls, intermediate thoughts, and full execution context in a single pass.",
    points: [
      "Score multi-turn agent reasoning, tool selection, and final outcomes together",
      "Run across live production traces and offline dataset experiments",
      "Pinpoint exactly which step in a trajectory caused a quality drop",
    ],
    image: "/images/docs/observability/messages-view-single-thread.png",
    imageAlt: "Full-trace evaluations in Langfuse",
    changelogUrl: "/changelog/2026-12-04-trace-evaluations-beta",
    docsUrl: "/docs/evaluation/get-started/evaluate-production-traffic",
  },
  {
    id: "ai-gateway",
    shortLabel: "AI Gateway",
    date: "November 2026",
    title: "Langfuse AI Gateway",
    tag: "AI Gateway",
    summary:
      "One endpoint for OpenAI and Anthropic calls that traces every request with usage and cost, enforces budgets and guardrails, and routes virtual models with zero SDK changes.",
    points: [
      "Works out of the box with Claude Code, Codex, Copilot, OpenCode, and Pi",
      "Per-key, per-user, and org-wide spend budgets plus built-in guardrails",
      "Virtual models with weighted load balancing and ordered provider fallbacks",
    ],
    image: "/images/docs/ai-gateway/analytics.png",
    imageAlt: "Langfuse AI Gateway",
    changelogUrl: "/changelog/2026-11-04-ai-gateway-public-beta",
    docsUrl: "/docs/gateway/overview",
  },
  {
    id: "security-enterprise",
    shortLabel: "Enterprise & Security",
    date: "Q3-Q4 2026",
    title: "Enterprise Security & Governance",
    tag: "Enterprise",
    summary:
      "Expanded enterprise governance with read-access audit logs, FIPS 140-3 mode, Japan cloud region, SCIM provisioning, and fine-grained RBAC.",
    points: [
      "Read-access audit logs tracking who viewed traces, observations, and scores",
      "FIPS 140-3 validated mode for self-hosted regulated deployments",
      "New Japan Cloud region alongside EU, US, and HIPAA cloud regions",
    ],
    image: "/images/changelog/2026-11-17-read-access-audit-logs.png",
    imageAlt: "Langfuse enterprise read-access audit logs",
    changelogUrl: "/changelog/2026-11-17-read-access-audit-logs",
    docsUrl: "/docs/administration/audit-logs",
  },
];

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
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
      }
    };
  }, []);

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (!isPermanent) {
      hoverTimerRef.current = setTimeout(() => {
        setIsPermanent(true);
        setJustLockedIn(true);
        setTimeout(() => {
          setJustLockedIn(false);
        }, 600);
      }, 1500);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const shouldShowStar = isHovered || isPermanent;

  return (
    <Link
      href={route}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="flex items-center gap-2 py-1 text-[13px] text-text-secondary hover:text-text-primary transition-colors no-underline"
    >
      <span className="inline-flex items-center justify-center w-3 h-3 shrink-0 relative">
        <AnimatePresence>
          {shouldShowStar && (
            <motion.span
              key="star"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={
                justLockedIn
                  ? {
                      opacity: 1,
                      scale: [1, 1.5, 1.15, 1],
                      rotate: [0, -15, 15, 0],
                    }
                  : { opacity: 1, scale: 1 }
              }
              exit={{ opacity: 0, scale: 0.8 }}
              transition={
                justLockedIn
                  ? { duration: 0.6, ease: [0.34, 1.56, 0.64, 1] }
                  : { duration: 0.15, ease: "easeOut" }
              }
              className="absolute inset-0 flex items-center justify-center"
            >
              <Star
                className={cn(
                  "w-3 h-3 transition-colors duration-200",
                  isPermanent
                    ? "fill-current text-text-primary"
                    : "text-text-tertiary",
                )}
              />
            </motion.span>
          )}
        </AnimatePresence>
        <span className={shouldShowStar ? "opacity-0" : "opacity-100"}>-</span>
      </span>
      <span className="truncate">{title}</span>
    </Link>
  );
}

export function Launches({ inStory = false }: { inStory?: boolean }) {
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
    {} as Record<string, Array<{ title: string; route: string }>>,
  );

  const months = Object.keys(launchesByMonth).sort((a, b) =>
    a.localeCompare(b),
  );

  const [mode, setMode] = useState<"flagship" | "monthly">("flagship");
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [monthIdx, setMonthIdx] = useState(0);

  const activeHighlight = shipHighlights[highlightIdx];
  const activeMonthKey = months[monthIdx];
  const [yearStr, monthStr] = activeMonthKey
    ? activeMonthKey.split("-")
    : ["2026", "01"];
  const activeMonthName = new Date(
    parseInt(yearStr),
    parseInt(monthStr) - 1,
    1,
  ).toLocaleDateString("en-US", { month: "long" });
  const activeLaunches = activeMonthKey
    ? (launchesByMonth[activeMonthKey] ?? [])
    : [];

  const totalItems =
    mode === "flagship" ? shipHighlights.length : months.length;
  const activeIndex = mode === "flagship" ? highlightIdx : monthIdx;

  const goPrev = () => {
    if (mode === "flagship") {
      setHighlightIdx(
        (prev) => (prev - 1 + shipHighlights.length) % shipHighlights.length,
      );
    } else if (months.length > 0) {
      setMonthIdx((prev) => (prev - 1 + months.length) % months.length);
    }
  };

  const goNext = () => {
    if (mode === "flagship") {
      setHighlightIdx((prev) => (prev + 1) % shipHighlights.length);
    } else if (months.length > 0) {
      setMonthIdx((prev) => (prev + 1) % months.length);
    }
  };

  const monthHighlight =
    monthStr === "08"
      ? { label: "Langfuse v4", url: "/changelog/2026-08-17-langfuse-v4" }
      : monthStr === "11"
        ? {
            label: "AI Gateway & Skill Management",
            url: "/changelog/2026-11-04-ai-gateway-public-beta",
          }
        : null;

  const inner = (
    <>
      <SectionHeading
        id="year-in-ships"
        title="Year in ships"
        subtitle={`Explore ${shipHighlights.length} flagship launches or browse all ${allPages.length} changelog releases from 2026.`}
      >
        <div
          role="tablist"
          aria-label="Year in ships view"
          className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === "flagship"}
            onClick={() => setMode("flagship")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-[12px] font-medium transition-colors cursor-pointer",
              mode === "flagship"
                ? "bg-surface-bg text-text-primary shadow-xs border border-line-structure"
                : "text-text-tertiary hover:text-text-primary border border-transparent",
            )}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Flagship ({shipHighlights.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "monthly"}
            onClick={() => setMode("monthly")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-[12px] font-medium transition-colors cursor-pointer",
              mode === "monthly"
                ? "bg-surface-bg text-text-primary shadow-xs border border-line-structure"
                : "text-text-tertiary hover:text-text-primary border border-transparent",
            )}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>All {allPages.length} by month</span>
          </button>
        </div>
      </SectionHeading>

      <div
        role="region"
        aria-label="2026 ships explorer"
        className="border border-line-structure bg-surface-bg"
      >
        <div className="border-b border-line-structure px-4 py-3 lg:px-5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {mode === "flagship"
              ? shipHighlights.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setHighlightIdx(idx)}
                    aria-current={idx === highlightIdx ? "true" : undefined}
                    className={cn(
                      "px-2 py-1 rounded-[2px] border text-[11.5px] font-medium transition-colors cursor-pointer",
                      idx === highlightIdx
                        ? "border-line-cta bg-surface-1 text-text-primary"
                        : "border-line-structure bg-surface-bg text-text-tertiary hover:text-text-primary hover:bg-surface-1",
                    )}
                  >
                    {item.shortLabel}
                  </button>
                ))
              : months.map((monthKey, idx) => {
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
                      onClick={() => setMonthIdx(idx)}
                      aria-current={idx === monthIdx ? "true" : undefined}
                      className={cn(
                        "inline-flex items-center gap-1 px-2 py-1 rounded-[2px] border text-[11.5px] font-medium transition-colors cursor-pointer",
                        idx === monthIdx
                          ? "border-line-cta bg-surface-1 text-text-primary"
                          : "border-line-structure bg-surface-bg text-text-tertiary hover:text-text-primary hover:bg-surface-1",
                      )}
                    >
                      <span>{shortName}</span>
                      <span className="font-mono text-[10.5px] tabular-nums text-text-tertiary">
                        {count}
                      </span>
                    </button>
                  );
                })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            <span className="text-[11.5px] font-mono tabular-nums text-text-tertiary mr-1">
              {activeIndex + 1} / {totalItems}
            </span>
            <button
              type="button"
              onClick={goPrev}
              aria-label={
                mode === "flagship" ? "Previous highlight" : "Previous month"
              }
              className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={mode === "flagship" ? "Next highlight" : "Next month"}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {mode === "flagship" ? (
            <motion.div
              key={`flagship-${activeHighlight.id}`}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 lg:p-6 items-center lg:min-h-[430px]"
            >
              <div className="lg:col-span-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 font-medium text-text-primary">
                      {activeHighlight.tag}
                    </span>
                    <span className="text-text-tertiary">
                      {activeHighlight.date}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-[24px] sm:text-[28px] font-medium font-analog text-text-primary leading-[112%] text-balance">
                    {activeHighlight.title}
                  </h3>
                  <p className="mt-2.5 text-[13.5px] text-text-secondary leading-relaxed">
                    {activeHighlight.summary}
                  </p>
                  <ul className="mt-3.5 space-y-1.5 text-[13px] text-text-secondary">
                    {activeHighlight.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-text-tertiary shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    variant="primary"
                    size="small"
                    href={activeHighlight.changelogUrl}
                    wrapperClassName="w-auto"
                  >
                    Read changelog
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Button>
                  {activeHighlight.docsUrl && (
                    <Button
                      variant="secondary"
                      size="small"
                      href={activeHighlight.docsUrl}
                      wrapperClassName="w-auto"
                    >
                      View docs
                    </Button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6">
                <Link
                  href={activeHighlight.changelogUrl}
                  className="flex items-center justify-center rounded-[2px] border border-line-structure bg-surface-1 overflow-hidden aspect-[16/9] p-2 group"
                >
                  <img
                    src={activeHighlight.image}
                    alt={activeHighlight.imageAlt}
                    className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                  />
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`month-${activeMonthKey}`}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="p-5 lg:p-6 lg:min-h-[430px] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-3.5">
                  <h3 className="text-[22px] sm:text-[26px] font-medium font-analog text-text-primary leading-[115%]">
                    {activeMonthName} {yearStr}
                  </h3>
                  <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 text-[12px] font-mono tabular-nums text-text-secondary">
                    {activeLaunches.length}{" "}
                    {activeLaunches.length === 1 ? "launch" : "launches"}
                  </span>
                  {monthHighlight && (
                    <Link
                      href={monthHighlight.url}
                      className="inline-flex items-center px-2 py-0.5 text-[12px] font-medium rounded-[2px] border border-line-structure bg-surface-1 text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors no-underline"
                    >
                      {monthHighlight.label}
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-0.5">
                  {activeLaunches.map((launch) => (
                    <LaunchItem key={launch.route} {...launch} />
                  ))}
                </div>
              </div>

              <div className="pt-2.5 border-t border-line-structure flex flex-wrap items-center justify-between gap-2 text-[12px] text-text-tertiary">
                <span>
                  Hold hover on any launch to star your favorites, or click to
                  open the full changelog.
                </span>
                <Link
                  href="/changelog"
                  className="font-mono text-[11.5px] text-text-secondary hover:text-text-primary no-underline"
                >
                  Browse full changelog
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );

  if (inStory) return <div>{inner}</div>;
  return <WrappedSection>{inner}</WrappedSection>;
}
