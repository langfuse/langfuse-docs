"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Rows3,
  GalleryHorizontalEnd,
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

interface StorySlide {
  id: string;
  anchor: string;
  num: string;
  label: string;
}

const SLIDES: StorySlide[] = [
  { id: "intro", anchor: "#overview", num: "01", label: "Intro" },
  { id: "adoption", anchor: "#adoption", num: "02", label: "Adoption" },
  {
    id: "velocity",
    anchor: "#shipping-velocity",
    num: "03",
    label: "Velocity",
  },
  { id: "agents", anchor: "#agents-and-humans", num: "04", label: "Agents" },
  {
    id: "charts",
    anchor: "#community-contributions",
    num: "05",
    label: "Charts",
  },
  {
    id: "contributors",
    anchor: "#community-contributors",
    num: "06",
    label: "Contributors",
  },
  {
    id: "card",
    anchor: "#your-contributor-card",
    num: "07",
    label: "Your card",
  },
  { id: "ships", anchor: "#year-in-ships", num: "08", label: "Ships" },
  { id: "outro", anchor: "#thank-you", num: "09", label: "Thank you" },
];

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
  const total = SLIDES.length;
  const activeSlide = SLIDES[activeIndex];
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
      const idx = SLIDES.findIndex((s) => s.anchor === href);
      if (idx >= 0) {
        goToSlide(idx);
      }
    },
    [goToSlide],
  );

  const handleSelectContributor = useCallback(
    (login: string) => {
      setHandleInput(login);
      const cardIdx = SLIDES.findIndex((s) => s.id === "card");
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

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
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

  return (
    <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 md:px-8 pt-2 pb-4">
      <div className="border border-line-structure bg-surface-bg">
        {/* Top Instagram-story progress segments */}
        <div className="px-4 pt-2 pb-2 border-b border-line-structure bg-surface-1/35">
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
          >
            {SLIDES.map((slide, idx) => {
              const fillPct =
                idx < activeIndex
                  ? 100
                  : idx === activeIndex
                    ? isLastSlide
                      ? 100
                      : Math.round(progress * 1000) / 10
                    : 0;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goToSlide(idx)}
                  aria-label={`Jump to ${slide.num} ${slide.label}`}
                  className="group py-1 cursor-pointer focus:outline-none"
                >
                  <div className="h-1 w-full rounded-full bg-line-structure/80 overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-colors",
                        idx === activeIndex && isPlaying && !isHoverPaused
                          ? "bg-text-links"
                          : "bg-text-primary",
                      )}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Clickable chapter tabs + story playback controls */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-current={isActive ? "step" : undefined}
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-1 rounded-[2px] border text-[11.5px] font-medium transition-colors cursor-pointer",
                      isActive
                        ? "border-line-cta bg-surface-bg text-text-primary"
                        : "border-transparent text-text-tertiary hover:text-text-primary hover:bg-surface-bg/70",
                    )}
                  >
                    <span className="font-mono text-[10px] opacity-70">
                      {slide.num}
                    </span>
                    <span>{slide.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => {
                  if (isLastSlide && !isPlaying) {
                    handleReplay();
                  } else {
                    setIsPlaying((p) => !p);
                  }
                }}
                aria-label={isPlaying ? "Pause story" : "Play story"}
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
                aria-label="Previous slide"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] border border-line-structure bg-surface-bg text-text-secondary hover:text-text-primary hover:border-line-cta disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={isLastSlide}
                aria-label="Next slide"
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
                  <span className="hidden sm:inline">Story</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Slide viewport */}
        <div
          onMouseEnter={() => setIsHoverPaused(true)}
          onMouseLeave={() => setIsHoverPaused(false)}
          onFocusCapture={(e) => {
            if ((e.target as HTMLElement)?.tagName === "INPUT") {
              setIsPlaying(false);
            }
          }}
          className="px-5 py-3.5 lg:px-6 lg:py-4 lg:h-[668px] lg:overflow-y-auto flex flex-col justify-center overflow-x-clip"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, x: direction * 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -20 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="w-full"
            >
              {activeSlide.id === "intro" && (
                <Hero inStory onNavigateSection={handleNavigateAnchor} />
              )}

              {activeSlide.id === "adoption" && (
                <div>
                  <SectionHeading
                    id="adoption"
                    title="You've been busy..."
                    subtitle="SDK downloads climbed 6x year over year to 13.9 every second all year, peaking at 23.3 per second in November. GitHub stars nearly doubled."
                  />
                  <Metrics />
                </div>
              )}

              {activeSlide.id === "velocity" && (
                <div>
                  <SectionHeading
                    id="shipping-velocity"
                    title="Shipping velocity"
                    subtitle="8,761 merged PRs, 9,908 commits, 135 launches, and 53 new integrations."
                  />
                  <ShippingVelocity />
                </div>
              )}

              {activeSlide.id === "agents" && <SkillAdoption inStory />}

              {activeSlide.id === "charts" && (
                <CommunityStatsSection
                  inStory
                  onSelectContributor={handleSelectContributor}
                />
              )}

              {activeSlide.id === "contributors" && (
                <CommunityBuildersSection
                  inStory
                  onSelectContributor={handleSelectContributor}
                />
              )}

              {activeSlide.id === "card" && (
                <ContributorCardSection
                  inStory
                  handleInput={handleInput}
                  onChangeHandle={setHandleInput}
                />
              )}

              {activeSlide.id === "ships" && <Launches inStory />}

              {activeSlide.id === "outro" && (
                <Outro inStory onReplay={handleReplay} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer hint bar */}
        <div className="px-4 py-1.5 border-t border-line-structure bg-surface-1/25 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-text-tertiary">
          <span>
            {activeSlide.num} / 0{total}: {activeSlide.label}
          </span>
          <span className="hidden sm:inline">
            Hover slide to hold, click any tab to jump, or use Left/Right keys
          </span>
        </div>
      </div>
    </div>
  );
}
