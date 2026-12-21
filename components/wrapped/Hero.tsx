"use client";

import { useId } from "react";
import { Star } from "lucide-react";
import { WrappedStatTile } from "./components/WrappedStatTile";
import { Heading } from "@/components/ui/heading";
import { TextHighlight } from "@/components/ui/text-highlight";
import { Button } from "@/components/ui/button";

const almanacStats = [
  {
    value: "417.1M",
    delta: "6.0x vs 2025",
    label: "SDK downloads (PyPI + npm)",
    href: "#adoption",
  },
  {
    value: "8,761",
    delta: "2.2x vs 2025",
    label: "Merged PRs across 8 repos",
    href: "#shipping-velocity",
  },
  {
    value: "135",
    delta: "+17% vs 2025",
    label: "Shipped changelog launches",
    href: "#shipping-velocity",
  },
  {
    value: "371",
    delta: "+59% vs 2025",
    label: "Community PRs (236 builders)",
    href: "#community-contributions",
  },
];

// Anchor points along langfuse/langfuse's GitHub star trajectory (May 2023 = 0, Dec 2026 = 43)
// Verified milestones: Oct 2023 (1K), Apr 2025 (10K), End 2025 (~19.6K), Dec 2026 (38,586, +97% YoY)
const STAR_ANCHORS: Array<{ month: number; stars: number }> = [
  { month: 0, stars: 80 },
  { month: 5, stars: 1000 },
  { month: 8, stars: 1900 },
  { month: 14, stars: 4300 },
  { month: 19, stars: 7200 },
  { month: 23, stars: 10000 },
  { month: 27, stars: 14500 },
  { month: 31, stars: 19587 },
  { month: 34, stars: 24200 },
  { month: 37, stars: 29100 },
  { month: 40, stars: 34000 },
  { month: 43, stars: 38586 },
];

const MAX_MONTH = 43;
const MAX_STARS = 42000;
const YEAR_2026_START = 31;
const YEAR_MARKERS = [
  { label: "2023", month: 0 },
  { label: "2024", month: 7.5 },
  { label: "2025", month: 19.5 },
  { label: "2026", month: YEAR_2026_START },
];

function interpolateStars(month: number): number {
  if (month <= STAR_ANCHORS[0].month) return STAR_ANCHORS[0].stars;
  const last = STAR_ANCHORS[STAR_ANCHORS.length - 1];
  if (month >= last.month) return last.stars;

  for (let i = 0; i < STAR_ANCHORS.length - 1; i++) {
    const a = STAR_ANCHORS[i];
    const b = STAR_ANCHORS[i + 1];
    if (month >= a.month && month <= b.month) {
      const t = (month - a.month) / (b.month - a.month);
      // Smoothstep easing between anchor milestones for a continuous curve
      const eased = t * t * (3 - 2 * t);
      return a.stars + (b.stars - a.stars) * (0.35 * eased + 0.65 * t);
    }
  }
  return last.stars;
}

function AbstractStarGrowthGraph() {
  const uid = useId().replace(/:/g, "");
  const gradId = `star-area-${uid}`;
  const hatchId = `star-hatch-${uid}`;

  const W = 960;
  const H = 192;
  const padLeft = 14;
  const padRight = 18;
  const padTop = 26;
  const padBottom = 26;
  const plotW = W - padLeft - padRight;
  const plotH = H - padTop - padBottom;
  const baseY = H - padBottom;

  const xOf = (m: number) => padLeft + (m / MAX_MONTH) * plotW;
  const yOf = (s: number) => baseY - (s / MAX_STARS) * plotH;

  // Dense samples for a clean curve and abstract vertical bars
  const barCount = 52;
  const bars = Array.from({ length: barCount }, (_, i) => {
    const m = (i / (barCount - 1)) * MAX_MONTH;
    const s = interpolateStars(m);
    return {
      month: m,
      x: xOf(m),
      y: yOf(s),
      is2026: m >= YEAR_2026_START,
    };
  });

  const linePath = bars
    .map(
      (pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`,
    )
    .join(" ");

  const fullAreaPath = `${linePath} L ${bars[bars.length - 1].x.toFixed(1)} ${baseY} L ${bars[0].x.toFixed(1)} ${baseY} Z`;

  const pts2026 = bars.filter((b) => b.month >= YEAR_2026_START);
  const start2026X = xOf(YEAR_2026_START);
  const start2026Y = yOf(interpolateStars(YEAR_2026_START));
  const area2026Path = [
    `M ${start2026X.toFixed(1)} ${start2026Y.toFixed(1)}`,
    ...pts2026.map((pt) => `L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`),
    `L ${xOf(MAX_MONTH).toFixed(1)} ${baseY}`,
    `L ${start2026X.toFixed(1)} ${baseY}`,
    "Z",
  ].join(" ");

  const milestones = [
    { month: 5, stars: 1000, label: "1K", dx: 0, dy: -11 },
    { month: 23, stars: 10000, label: "10K", dx: 0, dy: -11 },
    { month: 31, stars: 19587, label: "19.6K", dx: -4, dy: -12 },
    { month: 43, stars: 38586, label: "38.6K", dx: -20, dy: -12, peak: true },
  ];

  return (
    <figure className="mt-7 m-0 w-full">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] text-text-secondary">
          <Star className="w-3.5 h-3.5 text-text-tertiary" />
          <span className="font-medium text-text-primary">
            GitHub star growth
          </span>
          <span className="text-text-tertiary">langfuse/langfuse</span>
        </div>
        <div className="flex items-baseline gap-2 text-[12px]">
          <span className="font-sans font-semibold tabular-nums text-text-primary">
            38,586
          </span>
          <span className="text-text-tertiary">+97% in 2026</span>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-[2px] border border-line-structure bg-surface-1/40 px-2 pt-2 pb-1">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full h-auto"
          role="img"
          aria-label="Abstract graph of Langfuse GitHub star growth from launch in 2023 to 38,586 stars in 2026"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--text-primary)"
                stopOpacity="0.1"
              />
              <stop
                offset="100%"
                stopColor="var(--text-primary)"
                stopOpacity="0.01"
              />
            </linearGradient>
            <pattern
              id={hatchId}
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="7"
                stroke="var(--text-primary)"
                strokeWidth="1"
                strokeOpacity="0.18"
              />
            </pattern>
          </defs>

          {/* Subtle horizontal guide lines */}
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = baseY - frac * plotH;
            return (
              <line
                key={frac}
                x1={padLeft}
                y1={y}
                x2={W - padRight}
                y2={y}
                stroke="var(--line-structure)"
                strokeWidth="1"
                strokeDasharray="2 4"
                strokeOpacity="0.65"
              />
            );
          })}

          {/* Year boundary vertical hairlines */}
          {YEAR_MARKERS.map((ym) => {
            const x = xOf(ym.month);
            const is2026 = ym.label === "2026";
            return (
              <g key={ym.label}>
                <line
                  x1={x}
                  y1={padTop - 8}
                  x2={x}
                  y2={baseY}
                  stroke={
                    is2026 ? "var(--text-secondary)" : "var(--line-structure)"
                  }
                  strokeWidth="1"
                  strokeDasharray={is2026 ? "3 3" : undefined}
                  strokeOpacity={is2026 ? 0.55 : 0.75}
                />
                <text
                  x={x + 5}
                  y={H - 8}
                  fill={is2026 ? "var(--text-primary)" : "var(--text-tertiary)"}
                  fontSize="11"
                  fontWeight={is2026 ? 600 : 400}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {ym.label}
                </text>
              </g>
            );
          })}

          {/* Subtle area wash + 2026 diagonal hatch accent */}
          <path d={fullAreaPath} fill={`url(#${gradId})`} />
          <path d={area2026Path} fill={`url(#${hatchId})`} />

          {/* Abstract vertical telemetry bars rising to the curve */}
          {bars.map((bar, idx) => (
            <line
              key={idx}
              x1={bar.x}
              y1={baseY}
              x2={bar.x}
              y2={bar.y + 3}
              stroke="var(--text-primary)"
              strokeWidth={bar.is2026 ? 2 : 1.25}
              strokeOpacity={bar.is2026 ? 0.24 : 0.1}
              strokeLinecap="round"
            />
          ))}

          {/* Baseline */}
          <line
            x1={padLeft}
            y1={baseY}
            x2={W - padRight}
            y2={baseY}
            stroke="var(--line-structure)"
            strokeWidth="1"
          />

          {/* Primary growth curve */}
          <path
            d={linePath}
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Milestone markers */}
          {milestones.map((ms) => {
            const cx = xOf(ms.month);
            const cy = yOf(ms.stars);
            return (
              <g key={ms.label}>
                {ms.peak ? (
                  <>
                    <circle
                      cx={cx}
                      cy={cy}
                      r="7"
                      fill="var(--text-primary)"
                      fillOpacity="0.14"
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r="3.5"
                      fill="var(--text-primary)"
                    />
                  </>
                ) : (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="2.8"
                    fill="var(--surface-bg)"
                    stroke="var(--text-primary)"
                    strokeWidth="1.5"
                  />
                )}
                <text
                  x={cx + ms.dx}
                  y={cy + ms.dy}
                  textAnchor={ms.peak ? "end" : "middle"}
                  fill={
                    ms.peak ? "var(--text-primary)" : "var(--text-secondary)"
                  }
                  fontSize="11"
                  fontWeight={ms.peak ? 600 : 500}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {ms.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </figure>
  );
}

export function Hero({
  onNavigateSection,
}: {
  onNavigateSection?: (href: string) => void;
}) {
  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    if (onNavigateSection) {
      e.preventDefault();
      onNavigateSection(href);
    }
  };

  return (
    <div className="flex flex-col">
      <div>
        <Heading
          as="h1"
          size="big"
          className="text-left font-medium leading-[105%] tracking-tight"
        >
          Langfuse{" "}
          <TextHighlight
            highlightClassName="mix-blend-multiply dark:mix-blend-normal"
            className="whitespace-nowrap dark:text-surface-bg"
          >
            Wrapped
          </TextHighlight>{" "}
          2026
        </Heading>
        <p className="mt-4 text-left max-w-[640px] font-sans text-[17px] sm:text-[19px] font-normal leading-snug text-text-secondary">
          2026 was the year coding agents joined the team in full force.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="small"
            onClick={() => onNavigateSection?.("#adoption")}
            wrapperClassName="w-auto"
          >
            Get started
          </Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-line-structure divide-y sm:divide-y-0 lg:divide-x divide-line-structure">
        {almanacStats.map((stat) => (
          <WrappedStatTile
            key={stat.label}
            value={stat.value}
            delta={stat.delta}
            label={stat.label}
            href={stat.href}
            onClick={(e) => handleAnchorClick(e, stat.href)}
            className="sm:px-4 lg:px-5 lg:first:pl-0 lg:last:pr-0"
          />
        ))}
      </div>

      <AbstractStarGrowthGraph />
    </div>
  );
}
