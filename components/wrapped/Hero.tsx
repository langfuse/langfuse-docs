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
    hoverFact: "That's 13.9 downloads per second!",
    href: "#adoption",
  },
  {
    value: "8,761",
    delta: "2.2x vs 2025",
    label: "Merged PRs across 8 repos",
    hoverFact: "Over 1 merged PR every hour of the year!",
    href: "#shipping-velocity",
  },
  {
    value: "135",
    delta: "+17% vs 2025",
    label: "Shipped changelog launches",
    hoverFact: "A new launch every 2.6 days!",
    href: "#shipping-velocity",
  },
  {
    value: "371",
    delta: "+59% vs 2025",
    label: "Community PRs (236 builders)",
    hoverFact: "More than 1 community PR every day!",
    href: "#community-contributions",
  },
];

// 2026 GitHub star growth trajectory on langfuse/langfuse (Jan 2026 = 0, Dec 2026 = 11)
// Verified endpoints: 19,587 entering 2026 -> 38,586 in Dec 2026 (+97% YoY, ~55 stars/day)
const STAR_2026_START = 19587;
const STAR_2026_END = 38586;
const MAX_STARS = 42000;
const MONTHS_2026 = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function starsAtMonth2026(t: number): number {
  // Smooth organic acceleration across 2026 (0 = Jan, 1 = Dec)
  const clamped = Math.max(0, Math.min(1, t));
  const curve = 0.78 * clamped + 0.22 * Math.pow(clamped, 1.85);
  return STAR_2026_START + (STAR_2026_END - STAR_2026_START) * curve;
}

function AbstractStarGrowthGraph() {
  const uid = useId().replace(/:/g, "");
  const gradId = `star-area-${uid}`;
  const hatchId = `star-hatch-${uid}`;

  const W = 960;
  const H = 192;
  const padLeft = 18;
  const padRight = 22;
  const padTop = 26;
  const padBottom = 26;
  const plotW = W - padLeft - padRight;
  const plotH = H - padTop - padBottom;
  const baseY = H - padBottom;

  const xOf = (t: number) => padLeft + t * plotW;
  const yOf = (s: number) => baseY - (s / MAX_STARS) * plotH;
  const start2026Y = yOf(STAR_2026_START);

  // Dense samples across 2026 for a crisp curve and abstract vertical telemetry bars
  const barCount = 56;
  const bars = Array.from({ length: barCount }, (_, i) => {
    const t = i / (barCount - 1);
    const s = starsAtMonth2026(t);
    return {
      t,
      x: xOf(t),
      y: yOf(s),
    };
  });

  const linePath = bars
    .map(
      (pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`,
    )
    .join(" ");

  const fullAreaPath = `${linePath} L ${bars[bars.length - 1].x.toFixed(1)} ${baseY} L ${bars[0].x.toFixed(1)} ${baseY} Z`;

  // Hatched band representing new stars gained during 2026 (above the 19.6K start-of-year line)
  const growth2026Path = `${linePath} L ${bars[bars.length - 1].x.toFixed(1)} ${start2026Y.toFixed(1)} L ${bars[0].x.toFixed(1)} ${start2026Y.toFixed(1)} Z`;

  const startPt = bars[0];
  const endPt = bars[bars.length - 1];

  return (
    <figure className="mt-7 m-0 w-full">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] text-text-secondary">
          <Star className="w-3.5 h-3.5 text-text-tertiary" />
          <span className="font-medium text-text-primary">
            GitHub star growth in 2026
          </span>
          <span className="text-text-tertiary">langfuse/langfuse</span>
        </div>
        <div className="flex items-baseline gap-2 text-[12px]">
          <span className="font-sans font-semibold tabular-nums text-text-primary">
            38,586
          </span>
          <span className="text-text-tertiary">+97% vs 2025</span>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-[2px] border border-line-structure bg-surface-1/40 px-2 pt-2 pb-1">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full h-auto"
          role="img"
          aria-label="Abstract graph of Langfuse GitHub star growth across 2026 from 19.6K to 38,586 stars (+97%)"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--text-primary)"
                stopOpacity="0.08"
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
                strokeOpacity="0.55"
              />
            );
          })}

          {/* Monthly grid hairlines and labels across 2026 */}
          {MONTHS_2026.map((label, idx) => {
            const x = xOf(idx / (MONTHS_2026.length - 1));
            const isQuarter = idx % 3 === 0 || idx === MONTHS_2026.length - 1;
            return (
              <g key={label}>
                <line
                  x1={x}
                  y1={padTop - 6}
                  x2={x}
                  y2={baseY}
                  stroke="var(--line-structure)"
                  strokeWidth="1"
                  strokeOpacity={isQuarter ? 0.65 : 0.35}
                />
                <text
                  x={x}
                  y={H - 8}
                  textAnchor={
                    idx === 0
                      ? "start"
                      : idx === MONTHS_2026.length - 1
                        ? "end"
                        : "middle"
                  }
                  fill={
                    idx === MONTHS_2026.length - 1
                      ? "var(--text-primary)"
                      : "var(--text-tertiary)"
                  }
                  fontSize="11"
                  fontWeight={idx === MONTHS_2026.length - 1 ? 600 : 400}
                >
                  {label}
                </text>
              </g>
            );
          })}

          {/* Subtle full-height wash + diagonal hatch highlighting 2026 growth above 19.6K */}
          <path d={fullAreaPath} fill={`url(#${gradId})`} />
          <path d={growth2026Path} fill={`url(#${hatchId})`} />

          {/* Start-of-2026 reference line (19.6K) */}
          <line
            x1={padLeft}
            y1={start2026Y}
            x2={W - padRight}
            y2={start2026Y}
            stroke="var(--text-secondary)"
            strokeWidth="1"
            strokeDasharray="3 3"
            strokeOpacity="0.45"
          />

          {/* Abstract vertical telemetry bars: subtle base + crisp 2026 growth segments */}
          {bars.map((bar, idx) => (
            <g key={idx}>
              <line
                x1={bar.x}
                y1={baseY}
                x2={bar.x}
                y2={start2026Y}
                stroke="var(--text-primary)"
                strokeWidth="1.25"
                strokeOpacity="0.08"
                strokeLinecap="round"
              />
              {bar.y < start2026Y - 2 ? (
                <line
                  x1={bar.x}
                  y1={start2026Y}
                  x2={bar.x}
                  y2={bar.y + 3}
                  stroke="var(--text-primary)"
                  strokeWidth="2"
                  strokeOpacity="0.26"
                  strokeLinecap="round"
                />
              ) : null}
            </g>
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

          {/* Primary 2026 growth curve */}
          <path
            d={linePath}
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Start of 2026 anchor */}
          <g>
            <circle
              cx={startPt.x}
              cy={startPt.y}
              r="3"
              fill="var(--surface-bg)"
              stroke="var(--text-primary)"
              strokeWidth="1.5"
            />
            <text
              x={startPt.x + 6}
              y={startPt.y - 10}
              textAnchor="start"
              fill="var(--text-secondary)"
              fontSize="11"
              fontWeight={500}
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              19.6K
            </text>
          </g>

          {/* End of 2026 peak */}
          <g>
            <circle
              cx={endPt.x}
              cy={endPt.y}
              r="7"
              fill="var(--text-primary)"
              fillOpacity="0.14"
            />
            <circle
              cx={endPt.x}
              cy={endPt.y}
              r="3.5"
              fill="var(--text-primary)"
            />
            <text
              x={endPt.x - 10}
              y={endPt.y - 10}
              textAnchor="end"
              fill="var(--text-primary)"
              fontSize="11"
              fontWeight={600}
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              38.6K (+19K)
            </text>
          </g>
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
            Look at the data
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
            hoverFact={stat.hoverFact}
            href={stat.href}
            onClick={(e) => handleAnchorClick(e, stat.href)}
            className="px-4 sm:px-5"
          />
        ))}
      </div>

      <AbstractStarGrowthGraph />
    </div>
  );
}
