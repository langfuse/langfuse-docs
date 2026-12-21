"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  GalleryHorizontalEnd,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Rows3,
} from "lucide-react";
import { Hero } from "./Hero";
import { Metrics } from "./MetricsLazy";
import { ShippingVelocity } from "./ShippingVelocityLazy";
import { SkillAdoption } from "./SkillAdoptionLazy";
import {
  CommunityStatsSection,
  CommunityChartsSection,
  CommunityBuildersSection,
  ContributorCardSection,
} from "./OSS";
import { Outro } from "./Outro";
import { SectionHeading } from "./components/SectionHeading";
import {
  ObservationIcon,
  ObservationTree,
  type ObservationKind,
  type ObservationNode,
} from "./ObservationTree";
import { cn } from "@/lib/utils";

const SLIDE_DURATION_MS = 7000;
const DEFAULT_SIDEBAR_WIDTH = 264;
const MIN_SIDEBAR_WIDTH = 190;
const MAX_SIDEBAR_WIDTH = 420;

interface StorySpan {
  id: string;
  anchor: string;
  name: string;
  shortLabel: string;
  meta: string;
  kind: ObservationKind;
}

const TRACE_SPANS: StorySpan[] = [
  {
    id: "intro",
    anchor: "#overview",
    name: "langfuse-wrapped-2026",
    shortLabel: "Overview",
    meta: "365d",
    kind: "agent",
  },
  {
    id: "adoption",
    anchor: "#adoption",
    name: "adoption",
    shortLabel: "Adoption",
    meta: "417.1M SDK downloads",
    kind: "span",
  },
  {
    id: "velocity",
    anchor: "#shipping-velocity",
    name: "shipping-velocity",
    shortLabel: "Velocity",
    meta: "8,761 PRs",
    kind: "span",
  },
  {
    id: "agents",
    anchor: "#agents-and-humans",
    name: "agents and their humans",
    shortLabel: "Agents",
    meta: "24.7K skills",
    kind: "agent",
  },
  {
    id: "community",
    anchor: "#community-contributions",
    name: "community",
    shortLabel: "Community",
    meta: "371 PRs",
    kind: "generation",
  },
  {
    id: "charts",
    anchor: "#community-charts",
    name: "tool:helpful_charts",
    shortLabel: "Helpful charts",
    meta: "4 charts",
    kind: "tool",
  },
  {
    id: "contributors",
    anchor: "#community-contributors",
    name: "tool:contributors",
    shortLabel: "Contributors",
    meta: "Top 5 + wall",
    kind: "tool",
  },
  {
    id: "card",
    anchor: "#your-contributor-card",
    name: "tool:your_2026_card",
    shortLabel: "Your card",
    meta: "trace card",
    kind: "tool",
  },
  {
    id: "outro",
    anchor: "#thank-you",
    name: "thank-you",
    shortLabel: "Thank you",
    meta: "more in 2027",
    kind: "span",
  },
];

const TRACE_TREE_NODES: ObservationNode[] = [
  {
    id: "intro",
    name: "langfuse-wrapped-2026",
    kind: "agent",
    meta: "365d",
    children: [
      {
        id: "adoption",
        name: "adoption",
        kind: "span",
        meta: "417.1M downloads",
        secondaryMeta: "13.9/s",
      },
      {
        id: "velocity",
        name: "shipping-velocity",
        kind: "span",
        meta: "8,761 PRs",
        secondaryMeta: "2.2x",
      },
      {
        id: "agents",
        name: "agents and their humans",
        kind: "agent",
        meta: "24.7K skills",
      },
      {
        id: "community",
        name: "community",
        kind: "generation",
        meta: "371 PRs",
        secondaryMeta: "236 builders",
        children: [
          {
            id: "charts",
            name: "tool:helpful_charts",
            kind: "tool",
            meta: "4 charts",
          },
          {
            id: "contributors",
            name: "tool:contributors",
            kind: "tool",
            meta: "Top 5 + wall",
          },
          {
            id: "card",
            name: "tool:your_2026_card",
            kind: "tool",
            meta: "trace card",
          },
        ],
      },
      {
        id: "outro",
        name: "thank-you",
        kind: "span",
        meta: "more in 2027",
      },
    ],
  },
];

export function WrappedStory({
  onSwitchToScroll,
}: {
  onSwitchToScroll: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [handleInput, setHandleInput] = useState("DavidTraina");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [isResizing, setIsResizing] = useState(false);

  const progressRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const dragStartRef = useRef<{ x: number; width: number } | null>(null);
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

  const handleSelectNodeId = useCallback(
    (id: string) => {
      const idx = TRACE_SPANS.findIndex((s) => s.id === id);
      if (idx >= 0) {
        goToSlide(idx);
      }
    },
    [goToSlide],
  );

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

  // Countdown auto-advance (no hover-hold; runs cleanly unless paused or on final span)
  useEffect(() => {
    if (!isPlaying || isLastSlide) {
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
  }, [isPlaying, isLastSlide, activeIndex, total]);

  // Drag-resize handlers for the trace sidebar
  useEffect(() => {
    if (!isResizing) return;

    const onPointerMove = (e: PointerEvent) => {
      if (!dragStartRef.current) return;
      const next =
        dragStartRef.current.width + (e.clientX - dragStartRef.current.x);
      setSidebarWidth(
        Math.max(
          MIN_SIDEBAR_WIDTH,
          Math.min(MAX_SIDEBAR_WIDTH, Math.round(next)),
        ),
      );
    };

    const onPointerUp = () => {
      dragStartRef.current = null;
      setIsResizing(false);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          Boolean(target.closest('[role="tablist"]')) ||
          Boolean(target.closest('[role="separator"]')))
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
        if (isLastSlide) {
          handleReplay();
        } else {
          setIsPlaying((p) => !p);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, handleReplay, isLastSlide]);

  const remainingSeconds = Math.max(
    1,
    Math.ceil(((1 - progress) * SLIDE_DURATION_MS) / 1000),
  );
  const countdownText =
    isPlaying && !isLastSlide ? `${remainingSeconds}s` : undefined;

  const statusLabel = isLastSlide
    ? "Trace complete"
    : !isPlaying
      ? "Paused"
      : `${remainingSeconds}s`;

  const playbackAriaLabel = isLastSlide
    ? "Replay trace"
    : isPlaying
      ? "Pause trace"
      : "Play trace";

  const togglePlayback = () => {
    if (isLastSlide) {
      handleReplay();
    } else {
      setIsPlaying((p) => !p);
    }
  };

  const compactStatusLabel = isLastSlide
    ? "Replay"
    : !isPlaying
      ? "Play"
      : `${remainingSeconds}s`;

  const showSidebarPlayLabel = sidebarWidth >= 232;

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 md:px-8 pt-2 pb-4">
      <div className="border border-line-structure bg-surface-bg">
        {/* Compact mobile bar (< lg) or collapsed desktop fallback (!sidebarOpen) */}
        <div
          className={cn(
            "px-3 py-1.5 border-b border-line-structure bg-surface-1/35 items-center justify-between gap-2",
            sidebarOpen ? "flex lg:hidden" : "flex",
          )}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Expand trace sidebar"
                title="Show trace sidebar"
                className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-line-structure bg-surface-bg text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer shrink-0"
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={playbackAriaLabel}
              className="inline-flex items-center gap-1.5 h-7 px-2 rounded-[2px] border border-line-structure bg-surface-bg text-[11.5px] font-medium text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer shrink-0"
            >
              {isPlaying && !isLastSlide ? (
                <Pause className="w-3 h-3" />
              ) : (
                <Play className="w-3 h-3" />
              )}
              <span className="font-mono text-[11px] tabular-nums">
                {statusLabel}
              </span>
            </button>
            <span className="font-mono text-[11.5px] text-text-tertiary truncate">
              <span className="text-text-secondary font-medium">
                {activeSpan.name}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-mono text-[11px] tabular-nums text-text-tertiary px-0.5">
              {activeIndex + 1}/{total}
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

            <div className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 p-0.5 ml-1">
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
              const pct = isActive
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
                  <ObservationIcon kind={span.kind} />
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

        {/* Split resizable + collapsible Langfuse Trace Tree + right detail pane */}
        <div className="flex flex-col lg:flex-row">
          {sidebarOpen && (
            <aside
              aria-label="Wrapped 2026 trace tree"
              style={{ width: sidebarWidth }}
              className="hidden lg:flex relative shrink-0 flex-col bg-surface-bg border-r border-line-structure lg:h-[736px]"
            >
              {/* Compact sidebar toolbar: collapse + playback + step */}
              <div className="h-10 px-2 border-b border-line-structure flex items-center justify-between gap-1 shrink-0">
                <div className="flex items-center gap-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Collapse trace sidebar"
                    title="Collapse trace sidebar"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] text-text-secondary hover:bg-surface-1 hover:text-text-primary transition-colors cursor-pointer shrink-0"
                  >
                    <PanelLeftClose className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlayback}
                    aria-label={playbackAriaLabel}
                    title={playbackAriaLabel}
                    className={cn(
                      "inline-flex h-7 items-center justify-center gap-1.5 rounded-[2px] border border-line-structure bg-surface-bg text-[11px] font-medium text-text-secondary hover:text-text-primary hover:border-line-cta transition-colors cursor-pointer shrink-0",
                      showSidebarPlayLabel ? "px-2" : "w-7",
                    )}
                  >
                    {isPlaying && !isLastSlide ? (
                      <Pause className="w-3 h-3 shrink-0" />
                    ) : (
                      <Play className="w-3 h-3 shrink-0" />
                    )}
                    {showSidebarPlayLabel && (
                      <span className="font-mono tabular-nums">
                        {compactStatusLabel}
                      </span>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <span className="font-mono text-[11px] tabular-nums text-text-tertiary pr-1">
                    {activeIndex + 1}/{total}
                  </span>
                  <button
                    type="button"
                    onClick={goPrev}
                    disabled={activeIndex === 0}
                    aria-label="Previous span"
                    title="Previous span"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] text-text-secondary hover:bg-surface-1 hover:text-text-primary disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={isLastSlide}
                    aria-label="Next span"
                    title="Next span"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] text-text-secondary hover:bg-surface-1 hover:text-text-primary disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Authentic ObservationTree */}
              <div className="flex-1 overflow-y-auto pt-1">
                <ObservationTree
                  nodes={TRACE_TREE_NODES}
                  activeId={activeSpan.id}
                  activeProgress={isLastSlide ? 1 : progress}
                  activeCountdown={countdownText}
                  onSelectNode={handleSelectNodeId}
                />
              </div>

              {/* View mode switch tucked cleanly at bottom of sidebar */}
              <div className="p-2 border-t border-line-structure shrink-0">
                <div
                  role="group"
                  aria-label="Wrapped layout mode"
                  className="grid grid-cols-2 rounded-[2px] border border-line-structure bg-surface-1 p-0.5"
                >
                  <button
                    type="button"
                    onClick={onSwitchToScroll}
                    className="inline-flex items-center justify-center gap-1.5 py-1 rounded-[2px] text-[11.5px] font-medium text-text-tertiary hover:text-text-primary transition-colors cursor-pointer"
                  >
                    <Rows3 className="w-3 h-3 shrink-0" />
                    <span>Scroll</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed="true"
                    className="inline-flex items-center justify-center gap-1.5 py-1 rounded-[2px] bg-surface-bg border border-line-structure text-[11.5px] font-medium text-text-primary"
                  >
                    <GalleryHorizontalEnd className="w-3 h-3 shrink-0" />
                    <span>Trace</span>
                  </button>
                </div>
              </div>

              {/* Draggable resize handle on right border */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize trace sidebar"
                aria-valuenow={sidebarWidth}
                aria-valuemin={MIN_SIDEBAR_WIDTH}
                aria-valuemax={MAX_SIDEBAR_WIDTH}
                tabIndex={0}
                onPointerDown={(e) => {
                  e.preventDefault();
                  dragStartRef.current = {
                    x: e.clientX,
                    width: sidebarWidth,
                  };
                  setIsResizing(true);
                }}
                onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    e.stopPropagation();
                    setSidebarWidth((w) => Math.max(MIN_SIDEBAR_WIDTH, w - 16));
                  } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    e.stopPropagation();
                    setSidebarWidth((w) => Math.min(MAX_SIDEBAR_WIDTH, w + 16));
                  }
                }}
                className={cn(
                  "absolute top-0 bottom-0 -right-[3px] w-[7px] cursor-col-resize z-10 group",
                )}
              >
                <span
                  className={cn(
                    "absolute inset-y-0 left-[3px] w-[2px] transition-colors",
                    isResizing
                      ? "bg-text-links"
                      : "bg-transparent group-hover:bg-text-links/60",
                  )}
                />
              </div>
            </aside>
          )}

          {/* Right active observation detail panel */}
          <div
            onFocusCapture={(e) => {
              if ((e.target as HTMLElement)?.tagName === "INPUT") {
                setIsPlaying(false);
              }
            }}
            className={cn(
              "flex-1 min-w-0 px-5 py-5 lg:px-7 lg:py-6 lg:overflow-y-auto flex flex-col justify-start overflow-x-clip",
              sidebarOpen ? "lg:h-[736px]" : "lg:h-[692px]",
            )}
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

                {activeSpan.id === "community" && (
                  <CommunityStatsSection
                    inStory
                    onNavigateSection={handleNavigateAnchor}
                  />
                )}

                {activeSpan.id === "charts" && (
                  <CommunityChartsSection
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
