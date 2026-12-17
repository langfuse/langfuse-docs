"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, motion } from "framer-motion";
import { Download, Star, type LucideIcon } from "lucide-react";
import { BarChart, Bar, XAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { WrappedGrid, WrappedGridItem } from "./components/WrappedGrid";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  value: string;
  label: string;
  delta: string;
  previous: string;
  detail?: string;
  icon?: LucideIcon;
}

function MetricCard({
  value,
  label,
  delta,
  previous,
  detail,
  icon: Icon,
}: MetricCardProps) {
  return (
    <div className="p-5 lg:p-6 flex flex-col justify-between h-full">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="font-medium font-analog tabular-nums text-text-primary text-[32px] sm:text-[40px] lg:text-[46px] leading-[108%]">
            {value}
          </div>
          <span className="inline-flex items-center rounded-[2px] border border-line-structure bg-surface-1 px-2 py-0.5 text-[12px] font-medium tabular-nums text-text-primary">
            {delta}
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-2 text-[14px] font-normal text-text-secondary">
          {Icon && (
            <div className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 flex items-center justify-center w-6 h-6">
              <Icon className="w-3.5 h-3.5 text-text-tertiary" />
            </div>
          )}
          <span>{label}</span>
        </div>
      </div>
      <div className="mt-4 pt-3 border-t border-line-structure text-[12px] text-text-tertiary flex flex-wrap items-center justify-between gap-1">
        <span>{previous}</span>
        {detail && (
          <span className="font-medium text-text-secondary">{detail}</span>
        )}
      </div>
    </div>
  );
}

const adoptionMetrics: MetricCardProps[] = [
  {
    value: "417.1M",
    label:
      "SDK downloads across Python and JS/TS — 13.9 downloads every second all year",
    delta: "6.0x vs 2025",
    previous: "2025 full year: 69.1M (2.2/sec; 53.4M PyPI, 15.6M npm)",
    detail: "Peaked at 23.3/sec in November (60.3M)",
    icon: Download,
  },
  {
    value: "38,586",
    label: "GitHub stars on langfuse/langfuse — 55 new stars every day",
    delta: "+97% vs 2025",
    previous: "End of 2025: 19,603 (+18,983 stars added in 2026)",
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
      className={cn(
        "w-full min-w-0 h-[240px] sm:h-[280px] lg:h-[320px]",
        className,
      )}
    >
      {size ? children(size) : null}
    </div>
  );
}

export function Metrics() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-80px" });
  const [sdkView, setSdkView] = useState<"yoy" | "language">("yoy");

  return (
    <div ref={containerRef}>
      <WrappedGrid className="!grid-cols-1 sm:!grid-cols-2">
        {adoptionMetrics.map((metric, index) => (
          <WrappedGridItem key={metric.label} colSpan={1}>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{
                duration: 0.4,
                delay: index * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-full"
            >
              <MetricCard {...metric} />
            </motion.div>
          </WrappedGridItem>
        ))}

        <WrappedGridItem colSpan={2} hideStars>
          <div className="p-5 lg:p-6">
            <div className="flex flex-col lg:flex-row lg:items-start lg:gap-8">
              <div className="w-full lg:w-1/4 mb-4 lg:mb-0 flex flex-col gap-3">
                <div>
                  <h3 className="text-[22px] sm:text-[26px] font-medium font-analog text-text-primary leading-[115%]">
                    Monthly SDK downloads
                  </h3>
                  <p className="mt-2 text-[13px] text-text-tertiary leading-relaxed">
                    PyPI langfuse plus npm langfuse and @langfuse/tracing.
                    Peaked at 60.3M in November (23.3 downloads per second).
                    JS/TS grew 10.2x YoY while Python grew 4.8x. *December
                    ongoing.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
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
              <SizedChart className="lg:w-3/4">
                {({ width, height }) => (
                  <BarChart
                    width={width}
                    height={height}
                    data={sdkMonthlyData}
                    margin={{ top: 20, right: 16, left: 0, bottom: 8 }}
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
                          fill="var(--text-tertiary)"
                          fillOpacity={0.45}
                          radius={[2, 2, 0, 0]}
                        />
                        <Bar
                          dataKey="y2026"
                          name="2026 total (M)"
                          fill="var(--text-primary)"
                          radius={[2, 2, 0, 0]}
                        />
                      </>
                    ) : (
                      <>
                        <Bar
                          dataKey="python2026"
                          name="2026 Python (M)"
                          stackId="sdk"
                          fill="var(--text-primary)"
                        />
                        <Bar
                          dataKey="js2026"
                          name="2026 JS/TS (M)"
                          stackId="sdk"
                          fill="var(--text-secondary)"
                          fillOpacity={0.55}
                          radius={[2, 2, 0, 0]}
                        />
                      </>
                    )}
                  </BarChart>
                )}
              </SizedChart>
            </div>
          </div>
        </WrappedGridItem>
      </WrappedGrid>
    </div>
  );
}
