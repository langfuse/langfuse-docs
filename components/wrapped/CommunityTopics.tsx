"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import topicsData from "./data/community-topics-2026.json";
import { cn } from "@/lib/utils";

interface TopicExample {
  title: string;
  url: string;
  kind: "issue" | "discussion";
  repo: string;
  number: number;
}

interface TopicCategory {
  id: string;
  label: string;
  summary: string;
  total: number;
  issues: number;
  discussions: number;
  sharePct: number;
  examples: TopicExample[];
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
const maxTotal = Math.max(...data.categories.map((c) => c.total));
const categorizedIssues = data.categories.reduce((sum, c) => sum + c.issues, 0);
const categorizedDiscussions = data.categories.reduce(
  (sum, c) => sum + c.discussions,
  0,
);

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 pt-3 items-start">
        <div
          className="lg:col-span-7 flex flex-col divide-y divide-line-structure/60"
          role="tablist"
          aria-orientation="vertical"
          aria-label="Community issue and discussion categories"
        >
          {data.categories.map((cat, index) => {
            const isSelected = cat.id === activeCategory?.id;
            const barWidth = Math.max(
              8,
              Math.round((cat.total / maxTotal) * 100),
            );

            return (
              <button
                key={cat.id}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`community-topic-tab-${cat.id}`}
                aria-selected={isSelected}
                aria-controls={`community-topic-panel-${cat.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedId(cat.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={cn(
                  "group w-full text-left py-2 px-1.5 -mx-1.5 rounded-[2px] transition-colors cursor-pointer",
                  isSelected ? "bg-surface-1/80" : "hover:bg-surface-1/40",
                )}
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[195px_minmax(0,1fr)_96px] items-center gap-x-3 gap-y-1">
                  <span
                    className={cn(
                      "text-[12.5px] truncate transition-colors",
                      isSelected
                        ? "font-medium text-text-primary"
                        : "text-text-secondary group-hover:text-text-primary",
                    )}
                  >
                    {cat.label}
                  </span>

                  <div className="hidden sm:flex items-center h-2 w-full bg-surface-1 overflow-hidden">
                    <div
                      className={cn(
                        "h-full transition-all duration-200",
                        isSelected
                          ? "bg-text-primary"
                          : "bg-text-tertiary/45 group-hover:bg-text-secondary/65",
                      )}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  <div className="flex items-baseline justify-end gap-2 font-mono text-[11px] tabular-nums shrink-0">
                    <span
                      className={cn(
                        isSelected
                          ? "font-medium text-text-primary"
                          : "text-text-secondary",
                      )}
                    >
                      {cat.total}
                    </span>
                    <span className="text-text-tertiary w-[42px] text-right">
                      {cat.sharePct.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {activeCategory && (
          <div
            id={`community-topic-panel-${activeCategory.id}`}
            className="lg:col-span-5 lg:border-l lg:border-line-structure lg:pl-5 flex flex-col justify-between"
            role="tabpanel"
            aria-labelledby={`community-topic-tab-${activeCategory.id}`}
          >
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-[14px] font-medium text-text-primary">
                  {activeCategory.label}
                </h4>
                <span className="font-mono text-[11px] tabular-nums text-text-tertiary">
                  {activeCategory.issues} issues, {activeCategory.discussions}{" "}
                  disc.
                </span>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-text-secondary">
                {activeCategory.summary}
              </p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-line-structure">
              <div className="text-[11px] font-medium text-text-tertiary mb-1.5">
                Example 2026 threads
              </div>
              <ul className="flex flex-col gap-1.5">
                {activeCategory.examples.map((ex) => (
                  <li key={ex.url}>
                    <Link
                      href={ex.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-start justify-between gap-2 text-[12px] leading-snug text-text-secondary hover:text-text-primary transition-colors no-underline"
                    >
                      <span className="line-clamp-1 group-hover:underline underline-offset-2">
                        <span className="font-mono text-[10.5px] text-text-tertiary mr-1.5">
                          #{ex.number}
                        </span>
                        {ex.title}
                      </span>
                      <ExternalLink className="w-3 h-3 shrink-0 mt-0.5 text-text-tertiary group-hover:text-text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
