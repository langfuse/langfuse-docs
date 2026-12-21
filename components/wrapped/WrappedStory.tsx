"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  GalleryHorizontalEnd,
  Layers,
  Pause,
  Play,
  Rows3,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Hero } from "./Hero";
import { Metrics } from "./MetricsLazy";
import { ShippingVelocity } from "./ShippingVelocityLazy";
import { SkillAdoption } from "./SkillAdoptionLazy";
import {
  CommunityStatsSection,
  CommunityBuildersSection,
  ContributorCardSection,
} from "./OSS";
import { Launches } from "./Launches";
import { Outro } from "./Outro";
import { SectionHeading } from "./components/SectionHeading";
import { cn } from "@/lib/utils";

const SLIDE_DURATION_MS = 12000;

type TraceSpanKind = "agent" | "span" | "generation" | "tool";

interface StorySpan {
  id: string;
  anchor: string;
  name: string;
  shortLabel: string;
  meta: string;
  kind: TraceSpanKind;
  depth: 0 | 1 | 2;
  hasSiblingsBelow?: boolean;
  parentHasSiblingsBelow?: boolean;
}

const TRACE_SPANS: StorySpan[] = [
  {
    id: "intro",
    anchor: "#overview",
    name: "langfuse-wrapped-2026",
    shortLabel: "Overview",
    meta: "365d",
    kind: "agent",
    depth: 0,
  },
  {
    id: "adoption",
    anchor: "#adoption",
    name: "adoption",
    shortLabel: "Adoption",
    meta: "417.1M",
    kind: "span",
    depth: 1,
    hasSiblingsBelow: true,
  },
  {
    id: "velocity",
    anchor: "#shipping-velocity",
    name: "shipping-velocity",
    shortLabel: "Velocity",
    meta: "8,761 PRs",
    kind: "span",
    depth: 1,
    hasSiblingsBelow: true,
  },
  {
    id: "agents",
    anchor: "#agents-and-humans",
    name: "agents-and-humans",
    shortLabel: "Agents",
    meta: "23.8K skills",
    kind: "agent",
    depth: 1,
    hasSiblingsBelow: true,
  },
  {
    id: "charts",
    anchor: "#community-contributions",
    name: "community",
    shortLabel: "Community",
    meta: "371 PRs",
    kind: "generation",
    depth: 1,
    hasSiblingsBelow: true,
  },
  {
    id: "contributors",
    anchor: "#community-contributors",
    name: "contributors",
    shortLabel: "Contributors",
    meta: "Top 10 + wall",
    kind: "tool",
    depth: 2,
    hasSiblingsBelow: true,
    parentHasSiblingsBelow: true,
  },
  {
    id: "card",
    anchor: "#your-contributor-card",
    name: "your-2026-card",
    shortLabel: "Your card",
    meta: "trace card",
    kind: "tool",
    depth: 2,
    hasSiblingsBelow: false,
    parentHasSiblingsBelow: true,
  },
  {
    id: "ships",
    anchor: "#year-in-ships",
    name: "year-in-ships",
    shortLabel: "Ships",
    meta: "135 launches",
    kind: "generation",
    depth: 1,
    hasSiblingsBelow: true,
  },
  {
    id: "outro",
    anchor: "#thank-you",
    name: "thank-you",
    shortLabel: "Thank you",
    meta: "14 customers",
    kind: "span",
    depth: 1,
    hasSiblingsBelow: false,
  },
];

function SpanIcon({ kind }: { kind: TraceSpanKind }) {
  switch (kind) {
    case "agent":
      return (
        <Bot className="w-3.5 h-3.5 shrink-0 text-purple-600 dark:text-purple-400" />
      );
    case "generation":
      return (
        <Sparkles className="w-3.5 h-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
      );
    case "tool":
      return (
        <Wrench className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
      );
    case "span":
    default:
      return (
        <Layers className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
      );
  }
}

export function WrappedStory({
  onSwitchToScroll,
}: {
  onSwitchToScroll: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [handleInput, setHandleInput] = useState("DavidTraina");

  const progressRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const total = TRACE_SPANS.length;
  const activeSpan = TRACE_SPANS[activeIndex];
  const isLastSlide = activeIndex === total - 1;

  const goToSlide = useCallback(
    (nextIndex: number, pauseAfter = false) => {
      const clamped = Math.max(0, Math.min(total - 1, nextIndex));
      setDirection(clamped >= activeIndex ? 1 : -1);
      setActiveIndex(clamped);
      progressRef.current = 0;
      setProgress(0);
      lastFrameRef.current = null;
      if (pauseAfter) {
        setIsPlaying(false);
      }
    },
    [activeIndex, total],
  );

  const goPrev = useCallback(() => {
    if (activeIndex > 0) {
      goToSlide(activeIndex - 1);
    }
  }, [activeIndex, goToSlide]);

  const goNext = useCallback(() => {
    if (activeIndex < total - 1) {
      goToSlide(activeIndex + 1);
    }
  }, [activeIndex, total, goToSlide]);

  const handleNavigateAnchor = useCallback(
    (href: string) => {
      const idx = TRACE_SPANS.findIndex((s) => s.anchor === href);
      if (idx >= 0) {
        goToSlide(idx);
      }
    },
    [goToSlide],
  );

  const handleSelectContributor = useCallback(
    (login: string) => {
      setHandleInput(login);
      const cardIdx = TRACE_SPANS.findIndex((s) => s.id === "card");
      if (cardIdx >= 0) {
        goToSlide(cardIdx, true);
      }
    },
    [goToSlide],
  );

  const handleReplay = useCallback(() => {
    setDirection(-1);
    setActiveIndex(0);
    progressRef.current = 0;
    setProgress(0);
    lastFrameRef.current = null;
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    if (!isPlaying || isHoverPaused || isLastSlide) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = now - lastFrameRef.current;
      lastFrameRef.current = now;

      const next = progressRef.current + delta / SLIDE_DURATION_MS;
      if (next >= 1) {
        progressRef.current = 0;
        setProgress(0);
        lastFrameRef.current = null;
        setDirection(1);
        setActiveIndex((prev) => Math.min(total - 1, prev + 1));
        return;
      }

      progressRef.current = next;
      setProgress(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isHoverPaused, isLastSlide, activeIndex, total]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          Boolean(target.closest('[role="tablist"]')))
      ) {
        return;
      }

      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        goPrev();
      } else if (
        e.key === " " &&
        target?.tagName !== "BUTTON" &&
        target?.tagName !== "A"
      ) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev]);

  const statusLabel = isLastSlide
    ? "Trace complete"
    : !isPlaying
      ? "Paused"
      : isHoverPaused
        ? "Holding"
        : "Running trace";

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 md:px-8 pt-2 pb-4">
      <div className="border border-line-structure bg-surface-bg">
        {/* Compact trace inspector chrome bar */}
        <div className="px-3.5 py-2 border-b border-line-structure bg-surface-1/40 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-line-structure bg-surface-bg px-2 py-0.5 font-mono text-[11px] text-text-primary shrink-0">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  isPlaying && !isHoverPaused && !isLastSlide
                    ? "bg-text-links animate-pulse"
                    : "bg-text-tertiary",
                )}
              />
              <span>{statusLabel}</span>
            </span>
            <span className="font-mono text-[11.5px] text-text-tertiary truncate">
              <span className="text-text-secondary font-medium">
                {activeSpan.name}
              </span>
              <span className="hidden sm:inline"> ({activeSpan.meta})</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            <button
              type="button"
              onClick={() => {
                if (isLastSlide && !isPlaying) {
                  handleReplay();
                } else if (isLastSlide) {
                  handleReplay();
                } else {
                  setIsPlaying((p) => !p);
                }
              }}
              aria-label={isPlaying ? "Pause trace" : "Play trace"}
              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[2px] border border-line-structure bg-surface-bg text-[11.5px] font-medium text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer"
            >
              {isPlaying && !isLastSlide ? (
                <>
                  <Pause className="w-3 h-3" />
                  <span>{isHoverPaused ? "Holding" : "Pause"}</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  <span>{isLastSlide ? "Replay" : "Play"}</span>
                </>
              )}
            </button>

            <span className="font-mono text-[11px] tabular-nums text-text-tertiary px-1">
              {activeIndex + 1} / {total}
            </span>

            <button
              type="button"
              onClick={goPrev}
              disabled={activeIndex === 0}
              aria-label="Previous span"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-line-structure bg-surface-bg text-text-secondary hover:text-text-primary hover:border-line-cta disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              disabled={isLastSlide}
              aria-label="Next span"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-line-structure bg-surface-bg text-text-secondary hover:text-text-primary hover:border-line-cta disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="h-4 w-px bg-line-structure mx-0.5 hidden sm:block" />

            <div className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 p-0.5">
              <button
                type="button"
                onClick={onSwitchToScroll}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] text-[11.5px] font-medium text-text-tertiary hover:text-text-primary transition-colors cursor-pointer"
              >
                <Rows3 className="w-3 h-3" />
                <span className="hidden sm:inline">Scroll</span>
              </button>
              <button
                type="button"
                aria-pressed="true"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-surface-bg border border-line-structure text-[11.5px] font-medium text-text-primary"
              >
                <GalleryHorizontalEnd className="w-3 h-3" />
                <span className="hidden sm:inline">Trace</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile horizontal span strip */}
        <div className="lg:hidden border-b border-line-structure bg-surface-1/25 px-3 py-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {TRACE_SPANS.map((span, idx) => {
              const isActive = idx === activeIndex;
              const isDone = idx < activeIndex;
              const pct = isDone
                ? 100
                : isActive
                  ? isLastSlide
                    ? 100
                    : Math.round(progress * 1000) / 10
                  : 0;
              return (
                <button
                  key={span.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "relative overflow-hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border text-[11.5px] font-mono transition-colors cursor-pointer",
                    isActive
                      ? "border-line-cta bg-surface-bg text-text-primary"
                      : "border-line-structure/70 bg-surface-bg/60 text-text-tertiary hover:text-text-primary",
                  )}
                >
                  <SpanIcon kind={span.kind} />
                  <span>{span.shortLabel}</span>
                  {isActive && (
                    <span
                      className="absolute left-0 bottom-0 h-[2px] bg-text-links"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Split trace sidebar + live span detail pane */}
        <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)]">
          {/* Desktop left live ObservationTree rail */}
          <aside
            aria-label="Wrapped 2026 trace spans"
            className="hidden lg:flex flex-col justify-between border-r border-line-structure bg-surface-1/30 lg:h-[692px]"
          >
            <div className="p-2.5 flex flex-col gap-0.5 overflow-y-auto">
              <div className="px-2 pb-1.5 mb-1 border-b border-line-structure/80 flex items-center justify-between text-[10.5px] font-mono text-text-tertiary">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>Trace timeline</span>
                </span>
                <span className="tabular-nums">2026</span>
              </div>

              {TRACE_SPANS.map((span, idx) => {
                const isActive = idx === activeIndex;
                const isDone = idx < activeIndex;
                const fillPct = isDone
                  ? 100
                  : isActive
                    ? isLastSlide
                      ? 100
                      : Math.round(progress * 1000) / 10
                    : 0;

                return (
                  <div key={span.id} className="relative flex items-stretch">
                    {/* Depth 1 tree rail */}
                    {span.depth >= 1 && (
                      <div
                        className="relative shrink-0 w-4 select-none"
                        aria-hidden
                      >
                        <span
                          className={cn(
                            "absolute left-[7px] top-0 w-px bg-line-structure",
                            span.depth === 1
                              ? span.hasSiblingsBelow
                                ? "bottom-0"
                                : "h-[18px]"
                              : span.parentHasSiblingsBelow
                                ? "bottom-0"
                                : "h-0",
                          )}
                        />
                        {span.depth === 1 && (
                          <span className="absolute left-[7px] top-[18px] w-2.5 h-px bg-line-structure" />
                        )}
                      </div>
                    )}

                    {/* Depth 2 tree rail */}
                    {span.depth === 2 && (
                      <div
                        className="relative shrink-0 w-4 select-none"
                        aria-hidden
                      >
                        <span
                          className={cn(
                            "absolute left-[7px] top-0 w-px bg-line-structure",
                            span.hasSiblingsBelow ? "bottom-0" : "h-[18px]",
                          )}
                        />
                        <span className="absolute left-[7px] top-[18px] w-2.5 h-px bg-line-structure" />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-current={isActive ? "step" : undefined}
                      className={cn(
                        "relative flex-1 min-w-0 overflow-hidden rounded-[2px] border px-2 py-2 text-left transition-colors cursor-pointer group",
                        isActive
                          ? "border-line-cta bg-surface-bg text-text-primary"
                          : "border-transparent hover:border-line-structure hover:bg-surface-bg/70 text-text-secondary",
                      )}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <SpanIcon kind={span.kind} />
                          <span
                            className={cn(
                              "font-mono text-[11.5px] truncate leading-tight",
                              isActive
                                ? "font-medium text-text-primary"
                                : "text-text-secondary group-hover:text-text-primary",
                            )}
                          >
                            {span.name}
                          </span>
                        </div>
                        {isDone && (
                          <Check className="w-3 h-3 shrink-0 text-text-tertiary" />
                        )}
                      </div>

                      <div className="mt-1 pl-5 flex items-center justify-between gap-2 font-mono text-[10px] text-text-tertiary tabular-nums">
                        <span className="truncate">{span.meta}</span>
                        {isActive && !isLastSlide && (
                          <span className="text-text-links shrink-0">
                            {Math.round(fillPct)}%
                          </span>
                        )}
                      </div>

                      {/* Live execution progress bar along active span */}
                      {isActive && (
                        <div className="absolute inset-x-0 bottom-0 h-[2.5px] bg-line-structure/45">
                          <div
                            className={cn(
                              "h-full transition-colors",
                              isPlaying && !isHoverPaused && !isLastSlide
                                ? "bg-text-links"
                                : "bg-text-primary/65",
                            )}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="px-3 py-2 border-t border-line-structure bg-surface-1/35 text-[10.5px] font-mono text-text-tertiary leading-snug">
              Click any span to inspect, hover panel to hold, or use arrow keys.
            </div>
          </aside>

          {/* Right active observation detail panel */}
          <div
            onMouseEnter={() => setIsHoverPaused(true)}
            onMouseLeave={() => setIsHoverPaused(false)}
            onFocusCapture={(e) => {
              if ((e.target as HTMLElement)?.tagName === "INPUT") {
                setIsPlaying(false);
              }
            }}
            className="min-w-0 px-5 py-4 lg:px-6 lg:py-4 lg:h-[692px] lg:overflow-y-auto flex flex-col justify-center overflow-x-clip"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeSpan.id}
                initial={{ opacity: 0, y: direction * 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: direction * -10 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                {activeSpan.id === "intro" && (
                  <Hero inStory onNavigateSection={handleNavigateAnchor} />
                )}

                {activeSpan.id === "adoption" && (
                  <div>
                    <SectionHeading
                      id="adoption"
                      title="You've been busy..."
                      subtitle="SDK downloads climbed 6x year over year to 13.9 every second all year, peaking at 23.3 per second in November. GitHub stars nearly doubled."
                    />
                    <Metrics />
                  </div>
                )}

                {activeSpan.id === "velocity" && (
                  <div>
                    <SectionHeading
                      id="shipping-velocity"
                      title="Shipping velocity"
                      subtitle="8,761 merged PRs, 9,908 commits, 135 launches, and 53 new integrations."
                    />
                    <ShippingVelocity />
                  </div>
                )}

                {activeSpan.id === "agents" && <SkillAdoption inStory />}

                {activeSpan.id === "charts" && (
                  <CommunityStatsSection
                    inStory
                    onSelectContributor={handleSelectContributor}
                  />
                )}

                {activeSpan.id === "contributors" && (
                  <CommunityBuildersSection
                    inStory
                    onSelectContributor={handleSelectContributor}
                  />
                )}

                {activeSpan.id === "card" && (
                  <ContributorCardSection
                    inStory
                    handleInput={handleInput}
                    onChangeHandle={setHandleInput}
                  />
                )}

                {activeSpan.id === "ships" && <Launches inStory />}

                {activeSpan.id === "outro" && (
                  <Outro inStory onReplay={handleReplay} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
