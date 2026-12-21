"use client";

import { useEffect, useState } from "react";
import { Rows3, GalleryHorizontalEnd } from "lucide-react";
import { Hero } from "./Hero";
import { OSS } from "./OSS";
import { Launches } from "./Launches";
import { Outro } from "./Outro";
import { Metrics } from "./MetricsLazy";
import { ShippingVelocity } from "./ShippingVelocityLazy";
import { SkillAdoption } from "./SkillAdoptionLazy";
import { WrappedStory } from "./WrappedStory";
import { WrappedSection } from "./components/WrappedSection";
import { SectionHeading } from "./components/SectionHeading";
import { cn } from "@/lib/utils";

type WrappedViewMode = "scroll" | "story";

export function Wrapped() {
  const [viewMode, setViewMode] = useState<WrappedViewMode>("scroll");

  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      setViewMode(params.get("view") === "story" ? "story" : "scroll");
    };
    syncFromUrl();
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const updateViewMode = (next: WrappedViewMode) => {
    setViewMode(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (next === "story") {
        url.searchParams.set("view", "story");
      } else {
        url.searchParams.delete("view");
      }
      window.history.replaceState({}, "", url.toString());
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  if (viewMode === "story") {
    return (
      <main className="relative w-full">
        <WrappedStory onSwitchToScroll={() => updateViewMode("scroll")} />
      </main>
    );
  }

  return (
    <main className="relative w-full">
      <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 md:px-8 pt-4 flex items-center justify-end">
        <div
          role="group"
          aria-label="Wrapped layout mode"
          className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 p-0.5"
        >
          <button
            type="button"
            aria-pressed="true"
            onClick={() => updateViewMode("scroll")}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-[12px] font-medium transition-colors cursor-pointer",
              "bg-surface-bg border border-line-structure text-text-primary",
            )}
          >
            <Rows3 className="w-3.5 h-3.5" />
            <span>Scroll view</span>
          </button>
          <button
            type="button"
            aria-pressed="false"
            onClick={() => updateViewMode("story")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] border border-transparent text-[12px] font-medium text-text-tertiary hover:text-text-primary transition-colors cursor-pointer"
          >
            <GalleryHorizontalEnd className="w-3.5 h-3.5" />
            <span>Trace view</span>
          </button>
        </div>
      </div>

      <Hero onStartStory={() => updateViewMode("story")} />
      <WrappedSection>
        <SectionHeading
          id="adoption"
          title="You've been busy..."
          subtitle="SDK downloads climbed 6x year over year to 13.9 every second all year, peaking at 23.3 per second in November. GitHub stars nearly doubled."
        />
        <Metrics />
      </WrappedSection>
      <WrappedSection>
        <SectionHeading
          id="shipping-velocity"
          title="Shipping velocity"
          subtitle="8,761 merged PRs, 9,908 commits, 135 launches, and 53 new integrations."
        />
        <ShippingVelocity />
      </WrappedSection>
      <SkillAdoption />
      <OSS />
      <Launches />
      <Outro />
    </main>
  );
}
