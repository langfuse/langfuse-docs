"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles, Terminal, type LucideIcon } from "lucide-react";
import { BarChart, Bar, XAxis, CartesianGrid, Tooltip } from "recharts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SkillMetric {
  value: string;
  label: string;
  delta: string;
  icon: LucideIcon;
}

const skillMetrics: SkillMetric[] = [
  {
    value: "24.7K",
    label: "Official langfuse/skills installs via skills.sh",
    delta: "New in 2026",
    icon: Sparkles,
  },
  {
    value: "2,360",
    label: "Langfuse Docs MCP calls on our peak day (Oct 22)",
    delta: "New in 2026",
    icon: Terminal,
  },
];

const topSkills = [
  { name: "langfuse", installs: 23923 },
  { name: "migrate-to-langfuse", installs: 324 },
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
        const w = Math.floor(width);
        const h = Math.floor(height);
        setSize((prev) =>
          prev && prev.width === w && prev.height === h
            ? prev
            : { width: w, height: h },
        );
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
      className={cn("w-full min-w-0 h-[195px] sm:h-[215px]", className)}
    >
      {size ? children(size) : null}
    </div>
  );
}

export function SkillAdoption() {
  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-1 sm:grid-cols-2 border-y border-line-structure divide-y sm:divide-y-0 sm:divide-x divide-line-structure">
        {skillMetrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div
              key={metric.label}
              className="py-4 sm:py-5 sm:first:pr-6 sm:last:pl-6 flex flex-col justify-between h-full"
            >
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-medium font-analog text-[30px] sm:text-[36px] leading-[112%] tabular-nums text-text-primary">
                    {metric.value}
                  </div>
                  <span className="font-mono text-[12px] font-medium text-text-tertiary">
                    {metric.delta}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2 text-[13.5px] text-text-secondary">
                  <Icon className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                  <span>{metric.label}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pt-5 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-0 lg:divide-x divide-line-structure">
        <div className="lg:col-span-2 lg:pr-6 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-[19px] sm:text-[21px] font-medium font-analog text-text-primary leading-[115%]">
              AI agent markdown doc fetches (millions)
            </h3>
            <p className="mt-1 text-[12.5px] text-text-tertiary">
              Markdown docs fetched directly by coding agents, peaking at 3.43M
              in November (tracked since Aug 2026). *December ongoing.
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
                  isAnimationActive={false}
                />
              </BarChart>
            )}
          </SizedChart>
        </div>

        <div className="lg:col-span-1 lg:pl-6 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-[19px] sm:text-[21px] font-medium font-analog text-text-primary leading-[115%]">
              Top official skills
            </h3>
            <p className="mt-1 text-[12.5px] text-text-tertiary">
              Downloads from langfuse/skills.
            </p>
          </div>
          <div className="flex flex-col divide-y divide-line-structure border-y border-line-structure">
            {topSkills.map((skill) => (
              <div
                key={skill.name}
                className="py-2 flex items-center justify-between gap-3 text-[12.5px]"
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
          </div>
        </div>
      </div>
    </div>
  );
}
