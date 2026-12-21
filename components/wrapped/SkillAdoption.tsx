"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Sparkles, Terminal, type LucideIcon } from "lucide-react";
import { BarChart, Bar, Cell, XAxis, CartesianGrid, Tooltip } from "recharts";
import { Button } from "@/components/ui/button";
import { WrappedStatTile } from "./components/WrappedStatTile";
import { cn } from "@/lib/utils";

interface SkillMetric {
  value: string;
  label: string;
  delta: string;
  hoverFact?: string;
  icon: LucideIcon;
}

const skillMetrics: SkillMetric[] = [
  {
    value: "2.14M",
    label: "Langfuse CLI downloads on npm (langfuse-cli + @langfuse/cli)",
    delta: "New in 2026",
    hoverFact: "Over 7,000 CLI installs every day since launch!",
    icon: Terminal,
  },
  {
    value: "2,360",
    label: "Langfuse Docs MCP calls on our peak day (Oct 22)",
    delta: "New in 2026",
    hoverFact: "Nearly 100 agent doc lookups every hour!",
    icon: Sparkles,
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

  useLayoutEffect(() => {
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
        {skillMetrics.map((metric) => (
          <WrappedStatTile
            key={metric.label}
            value={metric.value}
            delta={metric.delta}
            label={metric.label}
            hoverFact={metric.hoverFact}
            icon={metric.icon}
            className="px-4 sm:px-5"
          />
        ))}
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
                <defs>
                  <pattern
                    id="agent-dec-partial-hatch"
                    width="6"
                    height="6"
                    patternUnits="userSpaceOnUse"
                    patternTransform="rotate(45)"
                  >
                    <rect width="6" height="6" fill="var(--surface-bg)" />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="6"
                      stroke="var(--text-primary)"
                      strokeWidth="2"
                      strokeOpacity="0.45"
                    />
                  </pattern>
                </defs>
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
                >
                  {agentFetchMonthly.map((entry) => {
                    const isPartial = entry.month.endsWith("*");
                    return (
                      <Cell
                        key={entry.month}
                        fill={
                          isPartial
                            ? "url(#agent-dec-partial-hatch)"
                            : "var(--text-primary)"
                        }
                        stroke={isPartial ? "var(--text-primary)" : undefined}
                        strokeWidth={isPartial ? 1.5 : 0}
                        strokeDasharray={isPartial ? "3 2" : undefined}
                      />
                    );
                  })}
                </Bar>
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
              24.7K installs from langfuse/skills on skills.sh.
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
