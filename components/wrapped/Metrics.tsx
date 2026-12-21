"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Download, Star, type LucideIcon } from "lucide-react";
import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Button } from "@/components/ui/button";
import { WrappedStatTile } from "./components/WrappedStatTile";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  value: string;
  label: string;
  delta: string;
  icon?: LucideIcon;
}

const adoptionMetrics: MetricCardProps[] = [
  {
    value: "417.1M",
    label:
      "SDK downloads across Python (PyPI) and JS/TS (npm), averaging 13.9 downloads per second",
    delta: "6.0x vs 2025",
    icon: Download,
  },
  {
    value: "38,586",
    label: "GitHub stars on langfuse/langfuse (55 new stars every day)",
    delta: "+97% vs 2025",
    icon: Star,
  },
];

// Monthly SDK downloads in millions: PyPI langfuse + npm (langfuse + @langfuse/tracing)
// Dec 2026 covers Dec 1-13
const sdkMonthlyData = [
  { month: "Jan", y2025: 1.9, y2026: 14.78, python2026: 11.75, js2026: 3.03 },
  { month: "Feb", y2025: 2.23, y2026: 15.87, python2026: 11.76, js2026: 4.11 },
  { month: "Mar", y2025: 3.0, y2026: 23.11, python2026: 17.26, js2026: 5.85 },
  { month: "Apr", y2025: 3.54, y2026: 26.88, python2026: 19.75, js2026: 7.13 },
  { month: "May", y2025: 3.56, y2026: 31.48, python2026: 22.31, js2026: 9.17 },
  { month: "Jun", y2025: 4.33, y2026: 34.85, python2026: 24.01, js2026: 10.84 },
  { month: "Jul", y2025: 5.66, y2026: 38.91, python2026: 25.41, js2026: 13.5 },
  { month: "Aug", y2025: 5.68, y2026: 41.89, python2026: 26.12, js2026: 15.77 },
  { month: "Sep", y2025: 7.05, y2026: 44.2, python2026: 23.59, js2026: 20.61 },
  { month: "Oct", y2025: 8.7, y2026: 57.6, python2026: 30.17, js2026: 27.43 },
  {
    month: "Nov",
    y2025: 10.94,
    y2026: 60.28,
    python2026: 31.43,
    js2026: 28.85,
  },
  {
    month: "Dec*",
    y2025: 12.49,
    y2026: 27.3,
    python2026: 14.86,
    js2026: 12.44,
  },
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
      className={cn(
        "w-full min-w-0 h-[230px] sm:h-[255px] lg:h-[270px]",
        className,
      )}
    >
      {size ? children(size) : null}
    </div>
  );
}

export function Metrics() {
  const [sdkView, setSdkView] = useState<"yoy" | "language">("yoy");

  return (
    <div className="flex flex-col">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 sm:grid-cols-2 border-y border-line-structure divide-y sm:divide-y-0 sm:divide-x divide-line-structure"
      >
        {adoptionMetrics.map((metric) => (
          <div key={metric.label} className="sm:first:pr-6 sm:last:pl-6 h-full">
            <WrappedStatTile {...metric} />
          </div>
        ))}
      </motion.div>

      <div className="pt-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
          <div className="min-w-0 max-w-[640px]">
            <h3 className="text-[20px] sm:text-[22px] font-medium font-analog text-text-primary leading-[115%]">
              Monthly SDK downloads
            </h3>
            <p className="mt-1 text-[13px] text-text-tertiary leading-relaxed">
              Combined PyPI and npm downloads in millions, peaking at 60.3M in
              November (*Dec covers Dec 1-13).
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button
              variant={sdkView === "yoy" ? "primary" : "secondary"}
              size="small"
              wrapperClassName="w-auto"
              onClick={() => setSdkView("yoy")}
            >
              2026 vs 2025
            </Button>
            <Button
              variant={sdkView === "language" ? "primary" : "secondary"}
              size="small"
              wrapperClassName="w-auto"
              onClick={() => setSdkView("language")}
            >
              Python vs JS/TS
            </Button>
          </div>
        </div>
        <SizedChart className="w-full h-[260px] sm:h-[290px] lg:h-[310px]">
          {({ width, height }) => (
            <BarChart
              width={width}
              height={height}
              data={sdkMonthlyData}
              margin={{ top: 12, right: 12, left: 0, bottom: 8 }}
            >
              <defs>
                <pattern
                  id="sdk-dec-partial-hatch"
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
                <pattern
                  id="sdk-dec-partial-hatch-secondary"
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
                    stroke="var(--text-secondary)"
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
                formatter={(value: number, name: string) => [
                  `${value.toFixed(2)}M`,
                  name,
                ]}
                labelStyle={{ color: "var(--text-primary)" }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              {sdkView === "yoy" ? (
                <>
                  <Bar
                    dataKey="y2025"
                    name="2025 total (M)"
                    fill="var(--text-secondary)"
                    fillOpacity={0.78}
                    radius={[2, 2, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="y2026"
                    name="2026 total (M)"
                    fill="var(--text-primary)"
                    radius={[2, 2, 0, 0]}
                    isAnimationActive={false}
                  >
                    {sdkMonthlyData.map((entry) => {
                      const isPartial = entry.month.endsWith("*");
                      return (
                        <Cell
                          key={entry.month}
                          fill={
                            isPartial
                              ? "url(#sdk-dec-partial-hatch)"
                              : "var(--text-primary)"
                          }
                          stroke={isPartial ? "var(--text-primary)" : undefined}
                          strokeWidth={isPartial ? 1.5 : 0}
                          strokeDasharray={isPartial ? "3 2" : undefined}
                        />
                      );
                    })}
                  </Bar>
                </>
              ) : (
                <>
                  <Bar
                    dataKey="python2026"
                    name="2026 Python (M)"
                    stackId="sdk"
                    fill="var(--text-primary)"
                    isAnimationActive={false}
                  >
                    {sdkMonthlyData.map((entry) => {
                      const isPartial = entry.month.endsWith("*");
                      return (
                        <Cell
                          key={entry.month}
                          fill={
                            isPartial
                              ? "url(#sdk-dec-partial-hatch)"
                              : "var(--text-primary)"
                          }
                          stroke={isPartial ? "var(--text-primary)" : undefined}
                          strokeWidth={isPartial ? 1.5 : 0}
                          strokeDasharray={isPartial ? "3 2" : undefined}
                        />
                      );
                    })}
                  </Bar>
                  <Bar
                    dataKey="js2026"
                    name="2026 JS/TS (M)"
                    stackId="sdk"
                    fill="var(--text-secondary)"
                    fillOpacity={0.65}
                    radius={[2, 2, 0, 0]}
                    isAnimationActive={false}
                  >
                    {sdkMonthlyData.map((entry) => {
                      const isPartial = entry.month.endsWith("*");
                      return (
                        <Cell
                          key={entry.month}
                          fill={
                            isPartial
                              ? "url(#sdk-dec-partial-hatch-secondary)"
                              : "var(--text-secondary)"
                          }
                          fillOpacity={isPartial ? 1 : 0.65}
                          stroke={
                            isPartial ? "var(--text-secondary)" : undefined
                          }
                          strokeWidth={isPartial ? 1.5 : 0}
                          strokeDasharray={isPartial ? "3 2" : undefined}
                        />
                      );
                    })}
                  </Bar>
                </>
              )}
            </BarChart>
          )}
        </SizedChart>
      </div>
    </div>
  );
}
