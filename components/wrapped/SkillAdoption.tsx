"use client";

import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Bot,
  Terminal,
  FileText,
  type LucideIcon,
} from "lucide-react";
import { BarChart, Bar, XAxis, CartesianGrid, Tooltip } from "recharts";
import { WrappedGrid, WrappedGridItem } from "./components/WrappedGrid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SkillMetric {
  value: string;
  label: string;
  delta: string;
  previous: string;
  icon: LucideIcon;
}

const skillMetrics: SkillMetric[] = [
  {
    value: "23,800",
    label: "Official langfuse/skills downloads on skills.sh",
    delta: "New in 2026",
    previous: "2025: 0 (23,147 on the core langfuse skill)",
    icon: Sparkles,
  },
  {
    value: "114K/day",
    label: "AI agent markdown docs fetches in November",
    delta: "New in 2026",
    previous:
      "2025: 0 (9.06M total since Aug, ~80/min in Nov, 6.6x growth Aug to Nov)",
    icon: Bot,
  },
  {
    value: "2,360",
    label: "Langfuse Docs MCP calls on our peak day (Oct 22)",
    delta: "New in 2026",
    previous: "2025: 0 (259,086 total Docs MCP tool calls in 2026)",
    icon: Terminal,
  },
  {
    value: "30K+",
    label: "Coding-agent onboarding prompts copied",
    delta: "New in 2026",
    previous: "2025: 0 (33,071 copies tracked since April 2026)",
    icon: FileText,
  },
];

const topSkills = [
  { name: "langfuse", installs: 23147 },
  { name: "migrate-to-langfuse", installs: 292 },
  { name: "langfuse-observability", installs: 213 },
  { name: "langfuse-prompt-migration", installs: 86 },
  { name: "langfuse-api", installs: 55 },
];

const agentFetchMonthly = [
  { month: "Aug", value: 0.52 },
  { month: "Sep", value: 1.45 },
  { month: "Oct", value: 1.64 },
  { month: "Nov", value: 3.43 },
  { month: "Dec*", value: 2.02 },
];

function SizedChart({
  children,
  className,
}: {
  children: (size: { width: number; height: number }) => React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null,
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 1 && height > 1) {
        setSize({
          width: Math.floor(width),
          height: Math.floor(height),
        });
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("w-full min-w-0 h-[220px] sm:h-[260px]", className)}
    >
      {size ? children(size) : null}
    </div>
  );
}

export function SkillAdoption() {
  return (
    <div>
      <WrappedGrid className="!grid-cols-1 sm:!grid-cols-2">
        {skillMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <WrappedGridItem key={metric.label}>
              <div className="p-5 lg:p-6 flex flex-col justify-between h-full">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="font-medium font-analog text-[28px] sm:text-[34px] leading-[112%] tabular-nums text-text-primary">
                      {metric.value}
                    </div>
                    <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 text-[12px] font-medium text-text-primary">
                      {metric.delta}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2 text-[14px] text-text-secondary">
                    <div className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 flex items-center justify-center w-6 h-6">
                      <Icon className="w-3.5 h-3.5 text-text-tertiary" />
                    </div>
                    <span>{metric.label}</span>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-line-structure text-[12px] text-text-tertiary">
                  {metric.previous}
                </div>
              </div>
            </WrappedGridItem>
          );
        })}
      </WrappedGrid>

      <WrappedGrid className="!grid-cols-1 lg:!grid-cols-3 !border-t-0 -mt-px">
        <WrappedGridItem colSpan={1} className="lg:col-span-2" hideStars>
          <div className="p-5 lg:p-6 h-full flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-[20px] sm:text-[22px] font-medium font-analog text-text-primary leading-[115%]">
                AI agent markdown doc fetches (millions)
              </h3>
              <p className="mt-1.5 text-[13px] text-text-tertiary">
                Markdown docs fetched directly by coding agents, peaking at
                114K/day in November (tracked since Aug 2026). *December
                ongoing.
              </p>
            </div>

            <SizedChart>
              {({ width, height }) => (
                <BarChart
                  width={width}
                  height={height}
                  data={agentFetchMonthly}
                  margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-line-structure"
                  />
                  <XAxis
                    dataKey="month"
                    className="text-xs"
                    tick={{ fill: "var(--text-tertiary)" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface-bg)",
                      border: "1px solid var(--line-structure)",
                      borderRadius: "2px",
                      padding: "0.5rem 0.75rem",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [
                      `${value.toFixed(2)}M fetches`,
                      "Agent markdown fetches",
                    ]}
                    labelStyle={{ color: "var(--text-primary)" }}
                  />
                  <Bar
                    dataKey="value"
                    fill="var(--text-primary)"
                    radius={[2, 2, 0, 0]}
                  />
                </BarChart>
              )}
            </SizedChart>
          </div>
        </WrappedGridItem>

        <WrappedGridItem colSpan={1} hideStars>
          <div className="p-5 lg:p-6 h-full flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-[20px] sm:text-[22px] font-medium font-analog text-text-primary leading-[115%]">
                Top official skills
              </h3>
              <p className="mt-1.5 text-[13px] text-text-tertiary">
                Downloads from langfuse/skills on skills.sh (23,800 total across
                7 skills, vs 0 in 2025; December ongoing).
              </p>
            </div>
            <div className="flex flex-col divide-y divide-line-structure border-y border-line-structure">
              {topSkills.map((skill) => (
                <div
                  key={skill.name}
                  className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <span className="font-mono text-text-primary truncate">
                    {skill.name}
                  </span>
                  <span className="tabular-nums text-text-secondary shrink-0">
                    {Intl.NumberFormat("en-US").format(skill.installs)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="small"
                href="/docs/api-and-data-platform/features/agent-skill"
                wrapperClassName="w-auto"
              >
                Agent skill docs
              </Button>
              <Button
                variant="secondary"
                size="small"
                href="/docs/docs-mcp"
                wrapperClassName="w-auto"
              >
                Docs MCP
              </Button>
            </div>
          </div>
        </WrappedGridItem>
      </WrappedGrid>
    </div>
  );
}
