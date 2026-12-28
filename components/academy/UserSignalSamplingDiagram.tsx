import React from "react";

const ISSUE_STROKE =
  "color-mix(in oklab, var(--surface-cta-primary) 80%, var(--text-tertiary))";

const TIME_BARS: Array<{
  rows: number;
  issues: Array<[number, number]>;
}> = [
  {
    rows: 2,
    issues: [
      [0, 1],
      [1, 0],
      [1, 3],
    ],
  },
  {
    rows: 3,
    issues: [
      [0, 2],
      [1, 0],
      [2, 3],
    ],
  },
  {
    rows: 4,
    issues: [
      [0, 1],
      [2, 0],
      [3, 2],
    ],
  },
  {
    rows: 6,
    issues: [
      [1, 2],
      [4, 0],
    ],
  },
  {
    rows: 9,
    issues: [
      [5, 1],
      [7, 3],
    ],
  },
  {
    rows: 13,
    issues: [
      [6, 2],
      [11, 0],
    ],
  },
  {
    rows: 19,
    issues: [
      [8, 2],
      [15, 0],
    ],
  },
];

function TraceSwatchLegend() {
  return (
    <div
      className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] text-[var(--text-tertiary)]"
      style={{ fontFamily: "var(--font-sans)" }}
    >
      <span className="inline-flex items-center gap-2">
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="0.3"
            y="0.3"
            width="9.4"
            height="9.4"
            fill="var(--surface-cta-primary)"
            stroke={ISSUE_STROKE}
            strokeWidth="0.5"
          />
        </svg>
        <span>something went wrong</span>
      </span>
      <span className="inline-flex items-center gap-2">
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="0.3"
            y="0.3"
            width="9.4"
            height="9.4"
            fill="var(--surface-2)"
            stroke="var(--line-structure)"
            strokeWidth="0.5"
          />
        </svg>
        <span>nothing to fix</span>
      </span>
    </div>
  );
}

/**
 * Visualization 1: As traffic grows over time, total traces climb steeply while
 * your capacity to read traces stays constant, and obvious issues become a rare
 * sliver inside a growing pile of uneventful traces.
 */
export function TraceVolumeCapacityDiagram() {
  const cols = 4;
  const cell = 17;
  const gap = 5.5;
  const pitch = cell + gap;
  const barWidth = cols * cell + (cols - 1) * gap;
  const barGap = 62;
  const startX = 112;
  const axisX = 64;
  const axisY = 498;
  const bottomCellY = axisY - 6 - cell;
  const capacityY = bottomCellY - 3 * pitch - gap / 2;

  const trendCurvePath = Array.from({ length: 37 })
    .map((_, i) => {
      const x = 112 + (i * (1004 - 112)) / 36;
      const y = 485.5 - 43.5 * Math.exp(0.00254 * (x - 86));
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <figure
      className="my-7 not-prose trace-volume-capacity"
      aria-label="Graph of traces over time showing your agent's traffic growing over time along an upward trend curve, your capacity to read traces staying constant as a flat horizontal line, and fewer and fewer traces where you find something to fix"
    >
      <svg
        viewBox="0 0 1200 538"
        role="img"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <defs>
          <marker
            id="tvc-note-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="9"
            markerHeight="9"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M1.5,1.5 L9,5 L1.5,8.5"
              fill="none"
              stroke="var(--text-tertiary)"
              strokeWidth="1.1"
            />
          </marker>
          <marker
            id="tvc-trend-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="10"
            markerHeight="10"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M1.5,1.5 L9,5 L1.5,8.5"
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="1.2"
            />
          </marker>
        </defs>

        {/* Axes */}
        <polyline
          points="58,34 64,23 70,34"
          fill="none"
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
        />
        <line
          x1={axisX}
          y1="24"
          x2={axisX}
          y2={axisY}
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
        />
        <polyline
          points="1127,492 1138,498 1127,504"
          fill="none"
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
        />
        <line
          x1={axisX}
          y1={axisY}
          x2="1137"
          y2={axisY}
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
        />

        <text
          x="42"
          y="28"
          transform="rotate(-90 42 28)"
          textAnchor="end"
          fill="var(--text-tertiary)"
          className="tvc-axis-label"
        >
          traces
        </text>
        <text
          x="1138"
          y="528"
          textAnchor="end"
          fill="var(--text-tertiary)"
          className="tvc-axis-label"
        >
          time
        </text>

        {/* Growing trace bars */}
        {TIME_BARS.map((bar, barIdx) => {
          const bx = startX + barIdx * (barWidth + barGap);
          const issueKeySet = new Set(bar.issues.map(([r, c]) => `${r}-${c}`));

          return (
            <g key={barIdx}>
              {Array.from({ length: bar.rows }).map((_, r) =>
                Array.from({ length: cols }).map((__, c) => {
                  const isIssue = issueKeySet.has(`${r}-${c}`);
                  const x = bx + c * pitch;
                  const y = bottomCellY - r * pitch;

                  return (
                    <rect
                      key={`${r}-${c}`}
                      x={x}
                      y={y}
                      width={cell}
                      height={cell}
                      fill={
                        isIssue
                          ? "var(--surface-cta-primary)"
                          : "var(--surface-2)"
                      }
                      stroke={isIssue ? ISSUE_STROKE : "var(--line-structure)"}
                      strokeWidth="0.85"
                    />
                  );
                }),
              )}
            </g>
          );
        })}

        {/* Traffic growth trend line */}
        <path
          d={trendCurvePath}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          markerEnd="url(#tvc-trend-arrow)"
        />

        {/* Constant reading capacity line */}
        <line
          x1={axisX}
          y1={capacityY}
          x2="1120"
          y2={capacityY}
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
          strokeDasharray="7 5"
        />

        {/* Capacity annotation */}
        <text fill="var(--text-primary)" className="tvc-note">
          <tspan x="112" y="314">
            your capacity to read traces
          </tspan>
          <tspan x="112" y="344">
            stays constant
          </tspan>
        </text>
        <line
          x1="210"
          y1="356"
          x2="210"
          y2={capacityY - 8}
          stroke="var(--text-tertiary)"
          strokeWidth="1.1"
          strokeDasharray="4 4"
          markerEnd="url(#tvc-note-arrow)"
        />

        {/* Traffic growth trend annotation */}
        <text
          x="646"
          y="226"
          textAnchor="end"
          fill="var(--text-primary)"
          className="tvc-note"
        >
          your agent&apos;s traffic grows over time
        </text>
        <line
          x1="660"
          y1="221"
          x2="740"
          y2="248"
          stroke="var(--text-tertiary)"
          strokeWidth="1.1"
          strokeDasharray="4 4"
          markerEnd="url(#tvc-note-arrow)"
        />

        {/* Fewer issues annotation pointing directly to yellow square [15, 0] in Bar 6 */}
        <text
          textAnchor="end"
          fill="var(--text-secondary)"
          className="tvc-note"
        >
          <tspan x="808" y="60">
            as you are continuously improving, there are
          </tspan>
          <tspan x="808" y="90">
            fewer and fewer traces where you find
          </tspan>
          <tspan x="808" y="120">
            something to fix
          </tspan>
        </text>
        <line
          x1="822"
          y1="114"
          x2="983"
          y2="145"
          stroke="var(--text-tertiary)"
          strokeWidth="1.1"
          strokeDasharray="4 4"
          markerEnd="url(#tvc-note-arrow)"
        />
      </svg>

      <TraceSwatchLegend />

      <style>{`
        .trace-volume-capacity .tvc-axis-label {
          font-family: var(--font-mono);
          font-size: 20px;
        }
        .trace-volume-capacity .tvc-note {
          font-family: var(--font-sans);
          font-size: 23px;
          letter-spacing: -0.005em;
        }
        @media (max-width: 640px) {
          .trace-volume-capacity .tvc-axis-label {
            font-size: 25px;
          }
          .trace-volume-capacity .tvc-note {
            font-size: 27px;
          }
        }
      `}</style>
    </figure>
  );
}

const RANDOM_SAMPLE_ISSUES = new Set([12, 47, 73]);

const NEGATIVE_SIGNAL_ISSUES = new Set([
  0, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 19, 20, 23, 24, 26, 28, 30, 31, 32,
  35, 37, 38, 39, 41, 43, 44, 46, 47, 50, 52, 54, 55, 56, 58, 60, 61, 63, 65,
  67, 69, 71, 72, 74, 76, 78, 79, 80, 83, 85, 86, 87, 91, 92, 94, 97, 98,
]);

function SquareSampleGrid({ highlights }: { highlights: Set<number> }) {
  const cols = 10;
  const rows = 10;
  const cell = 17;
  const gap = 5.5;
  const pad = 0.5;
  const width = pad * 2 + cols * cell + (cols - 1) * gap;
  const height = pad * 2 + rows * cell + (rows - 1) * gap;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="block w-[125px] h-[125px] shrink-0"
    >
      {Array.from({ length: cols * rows }).map((_, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const x = pad + col * (cell + gap);
        const y = pad + row * (cell + gap);
        const isHighlighted = highlights.has(idx);

        return (
          <rect
            key={idx}
            x={x}
            y={y}
            width={cell}
            height={cell}
            fill={
              isHighlighted ? "var(--surface-cta-primary)" : "var(--surface-2)"
            }
            stroke={isHighlighted ? ISSUE_STROKE : "var(--line-structure)"}
            strokeWidth="0.85"
          />
        );
      })}
    </svg>
  );
}

/**
 * Visualization 2: Within your fixed capacity to read traces at scale, a random
 * sample surfaces very few failures while sampling traces with a negative user
 * signal concentrates traces where expectations were not met.
 */
export function UserSignalSamplingDiagram() {
  return (
    <figure
      className="my-7 not-prose"
      aria-label="Comparison of your fixed trace review capacity at scale: a random sample surfaces almost only uneventful traces with very few issues, whereas sampling traces with a negative user signal concentrates traces where something went wrong"
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-6">
        <div className="flex flex-col items-start">
          <div
            className="mb-2 text-[12.5px] text-[var(--text-secondary)] leading-snug whitespace-nowrap"
            style={{
              fontFamily: "var(--font-sans)",
              letterSpacing: "-0.005em",
            }}
          >
            Random sample
          </div>
          <SquareSampleGrid highlights={RANDOM_SAMPLE_ISSUES} />
        </div>

        <div
          aria-hidden="true"
          className="hidden sm:flex items-center justify-center pt-[25px] h-[150px] text-[var(--text-secondary)] shrink-0"
        >
          <svg width="36" height="10" viewBox="0 0 36 10" fill="none">
            <line
              x1="0"
              y1="5"
              x2="33"
              y2="5"
              stroke="currentColor"
              strokeWidth="0.7"
            />
            <polyline
              points="28.5,1.8 33.5,5 28.5,8.2"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div
          aria-hidden="true"
          className="sm:hidden flex items-center pl-[57px] py-0.5 text-[var(--text-secondary)]"
        >
          <svg width="10" height="24" viewBox="0 0 10 24" fill="none">
            <line
              x1="5"
              y1="0"
              x2="5"
              y2="21"
              stroke="currentColor"
              strokeWidth="0.7"
            />
            <polyline
              points="1.8,16.5 5,21.5 8.2,16.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="flex flex-col items-start">
          <div
            className="mb-2 text-[12.5px] text-[var(--text-secondary)] leading-snug whitespace-nowrap"
            style={{
              fontFamily: "var(--font-sans)",
              letterSpacing: "-0.005em",
            }}
          >
            Traces with a negative user signal
          </div>
          <SquareSampleGrid highlights={NEGATIVE_SIGNAL_ISSUES} />
        </div>
      </div>

      <TraceSwatchLegend />
    </figure>
  );
}
