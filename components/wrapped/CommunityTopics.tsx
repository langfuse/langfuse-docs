"use client";

import { useRef, useState } from "react";
import topicsData from "./data/community-topics-2026.json";
import { cn } from "@/lib/utils";

interface TopicCategory {
  id: string;
  label: string;
  summary: string;
  total: number;
  issues: number;
  discussions: number;
  sharePct: number;
}

interface CommunityTopicsData {
  totalAnalyzed: number;
  totalCategorized: number;
  totalIssues: number;
  totalDiscussions: number;
  uncategorized: number;
  reposCovered: number;
  categories: TopicCategory[];
}

const data = topicsData as CommunityTopicsData;
const categorizedIssues = data.categories.reduce((sum, c) => sum + c.issues, 0);
const categorizedDiscussions = data.categories.reduce(
  (sum, c) => sum + c.discussions,
  0,
);
const totalThreads = data.categories.reduce((sum, c) => sum + c.total, 0);

// Tonal opacity steps over semantic --text-primary so slices stay distinct in light and dark mode
const SLICE_OPACITIES = [0.88, 0.72, 0.58, 0.46, 0.35, 0.25, 0.16];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number,
) {
  const startOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const endOuter = polarToCartesian(cx, cy, outerR, endAngle);
  const startInner = polarToCartesian(cx, cy, innerR, endAngle);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${startOuter.x.toFixed(2)} ${startOuter.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${endOuter.x.toFixed(2)} ${endOuter.y.toFixed(2)}`,
    `L ${startInner.x.toFixed(2)} ${startInner.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${endInner.x.toFixed(2)} ${endInner.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

interface PieSlice extends TopicCategory {
  index: number;
  startAngle: number;
  endAngle: number;
  opacity: number;
}

const slices: PieSlice[] = (() => {
  let angle = 0;
  return data.categories.map((cat, index) => {
    const sweep = (cat.total / totalThreads) * 360;
    const startAngle = angle;
    const endAngle = angle + sweep;
    angle = endAngle;
    return {
      ...cat,
      index,
      startAngle,
      endAngle,
      opacity: SLICE_OPACITIES[index] ?? 0.16,
    };
  });
})();

export function CommunityTopics({ inStory = false }: { inStory?: boolean }) {
  const [selectedId, setSelectedId] = useState<string>(
    data.categories[0]?.id ?? "",
  );
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeCategory =
    data.categories.find((c) => c.id === selectedId) ?? data.categories[0];

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const count = data.categories.length;
    if (count === 0) return;

    let nextIndex: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      nextIndex = (index + 1) % count;
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      nextIndex = (index - 1 + count) % count;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const nextCategory = data.categories[nextIndex];
      if (nextCategory) {
        setSelectedId(nextCategory.id);
        tabRefs.current[nextIndex]?.focus();
      }
    }
  };

  return (
    <div className={cn(inStory ? "mt-5" : "mt-7")}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 pb-2.5 border-b border-line-structure">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h3 className="text-[15px] font-medium font-analog text-text-primary">
            What the community discussed
          </h3>
          <span className="text-[12px] text-text-tertiary">
            AI-categorized themes across{" "}
            {Intl.NumberFormat("en-US").format(data.totalCategorized)} external
            issues and discussions
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums text-text-tertiary">
          {Intl.NumberFormat("en-US").format(categorizedIssues)} issues,{" "}
          {Intl.NumberFormat("en-US").format(categorizedDiscussions)}{" "}
          discussions
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 pt-4 items-center">
        {/* Interactive donut pie chart */}
        <div className="lg:col-span-5 flex items-center justify-center min-w-0">
          <div className="relative w-full max-w-[216px] aspect-square">
            <svg
              viewBox="0 0 220 220"
              className="w-full h-full overflow-visible"
              role="img"
              aria-label="Pie chart of 2026 community issue and discussion categories"
            >
              {slices.map((slice) => {
                const isSelected = slice.id === activeCategory?.id;
                const outerR = isSelected ? 102 : 94;
                const innerR = 56;
                const path = describeDonutArc(
                  110,
                  110,
                  outerR,
                  innerR,
                  slice.startAngle,
                  slice.endAngle,
                );

                return (
                  <path
                    key={slice.id}
                    d={path}
                    fill="var(--text-primary)"
                    fillOpacity={isSelected ? 1 : slice.opacity}
                    stroke="var(--surface-bg)"
                    strokeWidth={2}
                    onClick={() => setSelectedId(slice.id)}
                    className="cursor-pointer transition-all duration-200 hover:opacity-95"
                  >
                    <title>
                      {`${slice.label}: ${slice.total} threads (${slice.sharePct.toFixed(1)}%)`}
                    </title>
                  </path>
                );
              })}
            </svg>

            {activeCategory && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                <span className="font-sans font-semibold text-[22px] xl:text-[26px] leading-none tracking-tight tabular-nums text-text-primary">
                  {activeCategory.sharePct.toFixed(1)}%
                </span>
                <span className="mt-1 font-mono text-[10px] xl:text-[11px] tabular-nums text-text-tertiary">
                  {activeCategory.total} threads
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Interactive legend / category list */}
        <div
          className="lg:col-span-7 flex flex-col divide-y divide-line-structure/60"
          role="listbox"
          aria-orientation="vertical"
          aria-label="Community issue and discussion categories"
        >
          {slices.map((cat, index) => {
            const isSelected = cat.id === activeCategory?.id;

            return (
              <button
                key={cat.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedId(cat.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={cn(
                  "group relative w-full text-left py-2 px-2.5 rounded-[2px] transition-colors cursor-pointer flex items-center justify-between gap-2.5",
                  isSelected
                    ? "bg-surface-1/85 corner-box-corners-flush"
                    : "hover:bg-surface-1/45 corner-box-corners--hover",
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                    style={{
                      backgroundColor: "var(--text-primary)",
                      opacity: isSelected ? 1 : cat.opacity,
                    }}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      "text-[13px] truncate transition-colors",
                      isSelected
                        ? "font-medium text-text-primary"
                        : "text-text-secondary group-hover:text-text-primary",
                    )}
                  >
                    {cat.label}
                  </span>
                </span>

                <span className="flex items-baseline gap-2.5 font-mono text-[11.5px] tabular-nums shrink-0">
                  <span
                    className={cn(
                      isSelected
                        ? "font-medium text-text-primary"
                        : "text-text-secondary",
                    )}
                  >
                    {cat.total}
                  </span>
                  <span className="text-text-tertiary w-[44px] text-right">
                    {cat.sharePct.toFixed(1)}%
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
