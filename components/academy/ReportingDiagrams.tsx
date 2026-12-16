// Reporting agent performance and value diagrams & template charts.
// Drop into `components/academy/ReportingDiagrams.tsx` in `langfuse/langfuse-docs`
// and register the exported components in `mdx-components.tsx`.
// Uses design tokens from `style.css` so all figures adapt to light and dark mode.

import React from "react";
import { CornerBox } from "@/components/ui/corner-box";

/**
 * Two-column Tired vs. Wired comparison container used on Academy pages.
 */
export function Column({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function SideBySide({
  leftTitle = "Tired",
  rightTitle = "Wired",
  children,
}: {
  leftTitle?: string;
  rightTitle?: string;
  children: React.ReactNode;
}) {
  const items = React.Children.toArray(children);
  const left = items[0] ?? null;
  const right = items[1] ?? null;

  return (
    <div className="my-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
      <div className="p-4 border border-[var(--line-structure)] bg-[var(--surface-1)]/65 flex flex-col">
        <div className="not-prose pb-2 mb-2 border-b border-dashed border-[var(--line-divider-dash)]">
          <div
            className="text-[18px] text-[var(--text-secondary)]"
            style={{ fontFamily: "var(--font-analog)", lineHeight: 1.2 }}
          >
            {leftTitle}
          </div>
        </div>
        <div className="text-[13.5px] [&>ul]:my-1 [&>p]:my-1">{left}</div>
      </div>

      <CornerBox className="p-4 flex flex-col">
        <div className="not-prose pb-2 mb-2 border-b border-dashed border-[var(--line-divider-dash)]">
          <div
            className="inline-block px-1.5 text-[18px] text-[var(--text-primary)] bg-[var(--surface-cta-primary)] self-start"
            style={{ fontFamily: "var(--font-analog)", lineHeight: 1.2 }}
          >
            {rightTitle}
          </div>
        </div>
        <div className="text-[13.5px] [&>ul]:my-1 [&>p]:my-1">{right}</div>
      </CornerBox>
    </div>
  );
}

/**
 * Monitoring (inward) vs. reporting (outward) visual.
 */
export function MonitoringVsReportingDiagram() {
  const rows = [0, 1, 2, 3, 4];
  const peopleXs = [1004, 1074, 1144];

  return (
    <figure
      className="my-6 not-prose"
      aria-label="Monitoring loops back inward into your traces so people can look inward, while reporting communicates outward to stakeholders"
    >
      <svg
        viewBox="0 0 1200 330"
        role="img"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <defs>
          <marker
            id="mvr-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="11"
            markerHeight="11"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M1,1 L9,5 L1,9"
              fill="none"
              stroke="var(--text-secondary)"
              strokeWidth="1.2"
            />
          </marker>
        </defs>

        <rect
          x="32"
          y="20"
          width="330"
          height="276"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        {rows.map((idx) => (
          <rect
            key={idx}
            x="56"
            y={44 + idx * 48}
            width="282"
            height="36"
            fill="var(--surface-1)"
            stroke="var(--text-tertiary)"
            strokeWidth="1"
          />
        ))}

        <path
          d="M 380 60 Q 478 140 380 220"
          fill="none"
          stroke="var(--text-secondary)"
          strokeWidth="1.3"
          markerEnd="url(#mvr-arrow)"
        />

        <g stroke="var(--text-secondary)" strokeWidth="1.4" fill="none">
          <circle cx="468" cy="134" r="9" fill="var(--surface-bg)" />
          <line x1="474.5" y1="140.5" x2="482" y2="148" strokeLinecap="round" />
        </g>

        <text
          x="500"
          y="130"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 450,
            letterSpacing: "-0.005em",
          }}
        >
          monitoring is for people to
        </text>
        <text
          x="500"
          y="160"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 450,
            letterSpacing: "-0.005em",
          }}
        >
          (decide to) look inward
        </text>

        <line
          x1="380"
          y1="264"
          x2="958"
          y2="264"
          stroke="var(--text-secondary)"
          strokeWidth="1.3"
          markerEnd="url(#mvr-arrow)"
        />
        <text
          x="669"
          y="306"
          textAnchor="middle"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 450,
            letterSpacing: "-0.005em",
          }}
        >
          reporting is to communicate outward
        </text>

        {peopleXs.map((px) => (
          <g
            key={px}
            stroke="var(--text-secondary)"
            strokeWidth="1.4"
            strokeLinecap="round"
            fill="none"
          >
            <circle cx={px} cy={196} r="18" fill="var(--surface-bg)" />
            <line x1={px} y1={214} x2={px} y2={260} />
            <line x1={px - 17} y1={234} x2={px + 17} y2={234} />
            <line x1={px} y1={260} x2={px - 13} y2={292} />
            <line x1={px} y1={260} x2={px + 13} y2={292} />
          </g>
        ))}
      </svg>
    </figure>
  );
}

/**
 * Alternating narrative interpretation + numbers on a report page.
 */
export function ReportStructureDiagram() {
  const barHeights = [40, 64, 82, 50, 56, 88];
  const barBaseY = 516;

  const renderRightCallout = (y: number, label: string) => (
    <g key={`${y}-${label}`}>
      <line
        x1="824"
        y1={y}
        x2="722"
        y2={y}
        stroke="var(--text-secondary)"
        strokeWidth="1.2"
        markerEnd="url(#report-structure-arrow)"
      />
      <text
        x="842"
        y={y + 8}
        fill="var(--text-secondary)"
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: 23,
          fontWeight: 450,
          letterSpacing: "-0.005em",
        }}
      >
        {label}
      </text>
    </g>
  );

  return (
    <figure
      className="my-6 not-prose"
      aria-label="A good report alternates written interpretation of numbers above the numbers and charts themselves"
    >
      <svg
        viewBox="0 0 1200 556"
        role="img"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <defs>
          <marker
            id="report-structure-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="11"
            markerHeight="11"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M1,1 L9,5 L1,9"
              fill="none"
              stroke="var(--text-secondary)"
              strokeWidth="1.2"
            />
          </marker>
        </defs>

        <rect
          x="40"
          y="20"
          width="656"
          height="516"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />

        <line
          x1="84"
          y1="64"
          x2="646"
          y2="64"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <line
          x1="84"
          y1="92"
          x2="646"
          y2="92"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <line
          x1="84"
          y1="120"
          x2="612"
          y2="120"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />

        <path
          d="M 96 270 C 114 232, 132 232, 146 256 C 160 278, 178 236, 196 256 C 214 274, 256 228, 290 194"
          fill="none"
          stroke="var(--text-secondary)"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points="276,194 291,193 290,208"
          fill="none"
          stroke="var(--text-secondary)"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <circle
          cx="500"
          cy="232"
          r="60"
          fill="var(--surface-1)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <circle
          cx="500"
          cy="232"
          r="19"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <line
          x1="510"
          y1="216"
          x2="534"
          y2="182"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <line
          x1="483"
          y1="239"
          x2="443"
          y2="255"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <line
          x1="512"
          y1="248"
          x2="536"
          y2="280"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />

        <line
          x1="84"
          y1="334"
          x2="646"
          y2="334"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <line
          x1="84"
          y1="362"
          x2="646"
          y2="362"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <line
          x1="84"
          y1="390"
          x2="604"
          y2="390"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />

        <line
          x1="90"
          y1="420"
          x2="90"
          y2={barBaseY}
          stroke="var(--text-tertiary)"
          strokeWidth="1.2"
        />
        <line
          x1="90"
          y1={barBaseY}
          x2="646"
          y2={barBaseY}
          stroke="var(--text-tertiary)"
          strokeWidth="1.2"
        />
        {barHeights.map((h, idx) => {
          const bx = 122 + idx * 88;
          return (
            <rect
              key={idx}
              x={bx}
              y={barBaseY - h}
              width="42"
              height={h}
              fill="var(--surface-1)"
              stroke="var(--text-secondary)"
              strokeWidth="1.2"
            />
          );
        })}

        {renderRightCallout(92, "interpretation of numbers")}
        {renderRightCallout(232, "numbers")}
        {renderRightCallout(362, "interpretation of numbers")}
        {renderRightCallout(472, "numbers")}
      </svg>
    </figure>
  );
}

/**
 * Four levels of metrics: Activity -> Output -> Outcome -> Impact.
 */
export function ReportingLevelsDiagram() {
  const levels = [
    {
      title: "Activity",
      examples: "Sessions, tokens, tool calls",
      elevated: false,
    },
    {
      title: "Output",
      examples: "Replies sent, drafts, PRs opened",
      elevated: false,
    },
    {
      title: "Outcome",
      examples: "Solved & no reopen, PR merged & kept, flag acted on",
      elevated: true,
    },
    {
      title: "Impact",
      examples: "Cost per outcome, turnaround time, capacity, risk",
      elevated: true,
    },
  ];

  return (
    <figure
      className="my-7 not-prose"
      aria-label="Four levels a report can speak at: Activity, Output, Outcome, and Impact"
    >
      <div className="flex flex-col sm:flex-row items-stretch gap-2">
        {levels.map((lv, idx) => {
          const cardContent = (
            <>
              <div className="h-4 mb-2.5 flex items-center">
                {lv.elevated && (
                  <span
                    className="px-0.5 leading-none"
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 10.5,
                      letterSpacing: "0.01em",
                      color: "var(--text-primary)",
                      backgroundImage:
                        "linear-gradient(transparent 55%, color-mix(in oklab, var(--surface-cta-primary) 85%, transparent) 55% 95%, transparent 95%)",
                    }}
                  >
                    Decision-grade
                  </span>
                )}
              </div>
              <div
                style={{
                  fontFamily: "var(--font-analog), serif",
                  fontWeight: 500,
                  fontSize: 16,
                  lineHeight: 1.2,
                  letterSpacing: "-0.005em",
                  color: "var(--text-primary)",
                }}
              >
                {lv.title}
              </div>
              <div className="mt-2 text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                {lv.examples}
              </div>
            </>
          );

          return (
            <React.Fragment key={lv.title}>
              {lv.elevated ? (
                <CornerBox className="flex-1 p-4 flex flex-col justify-start">
                  {cardContent}
                </CornerBox>
              ) : (
                <div
                  className="flex-1 p-4 flex flex-col justify-start border border-[var(--line-structure)]"
                  style={{
                    background:
                      "color-mix(in oklab, var(--surface-1) 55%, var(--surface-bg))",
                  }}
                >
                  {cardContent}
                </div>
              )}

              {idx < levels.length - 1 && (
                <>
                  <div
                    aria-hidden="true"
                    className="hidden sm:flex items-center justify-center text-[var(--line-cta)] shrink-0"
                  >
                    <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
                      <line
                        x1="1"
                        y1="6"
                        x2="13"
                        y2="6"
                        stroke="currentColor"
                        strokeWidth="1.2"
                      />
                      <polyline
                        points="9,2.5 13.5,6 9,9.5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div
                    aria-hidden="true"
                    className="sm:hidden flex justify-center py-0.5 text-[var(--line-cta)] text-[12px]"
                  >
                    ↓
                  </div>
                </>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </figure>
  );
}

/**
 * One shared source of truth with cascading audience report views.
 */
export function SharedEvidenceViewsDiagram() {
  const topBox = { x: 322, y: 50, w: 496, h: 186 };
  const cols = 11;
  const rows = 4;
  const sq = 24;
  const gapX = 19;
  const gapY = 16;
  const padX = 21;
  const padY = 21;

  const sheets = [
    { label: "builders", x: 322, y: 306, arrowX: 462 },
    { label: "product", x: 414, y: 354, arrowX: 554 },
    { label: "executives", x: 506, y: 402, arrowX: 646 },
    { label: "risk & audit", x: 598, y: 450, arrowX: 738 },
  ];
  const sheetW = 280;
  const sheetH = 160;

  return (
    <figure
      className="my-6 not-prose"
      aria-label="Underlying data as the single source of truth feeding tailored reports for builders, product, executives, and risk and audit"
    >
      <svg
        viewBox="0 0 1200 624"
        role="img"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <defs>
          <marker
            id="shared-evidence-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="11"
            markerHeight="11"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M1,1 L9,5 L1,9"
              fill="none"
              stroke="var(--text-secondary)"
              strokeWidth="1.2"
            />
          </marker>
        </defs>

        <text
          x={topBox.x}
          y={topBox.y - 14}
          fill="var(--text-secondary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 23,
            fontWeight: 450,
            letterSpacing: "-0.005em",
          }}
        >
          data (source of truth)
        </text>

        <rect
          x={topBox.x}
          y={topBox.y}
          width={topBox.w}
          height={topBox.h}
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />

        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((__, c) => {
            const sx = topBox.x + padX + c * (sq + gapX);
            const sy = topBox.y + padY + r * (sq + gapY);
            return (
              <rect
                key={`${r}-${c}`}
                x={sx}
                y={sy}
                width={sq}
                height={sq}
                fill="var(--surface-1)"
                stroke="var(--text-tertiary)"
                strokeWidth="1"
              />
            );
          }),
        )}

        {sheets.map((s) => (
          <g key={s.label}>
            <rect
              x={s.x}
              y={s.y}
              width={sheetW}
              height={sheetH}
              fill="var(--surface-bg)"
              stroke="var(--text-secondary)"
              strokeWidth="1.2"
            />
            <text
              x={s.x + 24}
              y={s.y + 33}
              fill="var(--text-primary)"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 23,
                fontWeight: 450,
                letterSpacing: "-0.005em",
              }}
            >
              {s.label}
            </text>
          </g>
        ))}

        {sheets.map((s) => (
          <line
            key={`arrow-${s.label}`}
            x1={s.arrowX}
            y1={topBox.y + topBox.h + 10}
            x2={s.arrowX}
            y2={s.y - 8}
            stroke="var(--text-secondary)"
            strokeWidth="1.2"
            strokeDasharray="6 6"
            markerEnd="url(#shared-evidence-arrow)"
          />
        ))}
      </svg>
    </figure>
  );
}

/**
 * Drilling down / segmenting an overall average to uncover actionable insights.
 */
export function SegmentationDrilldownDiagram() {
  const segments = [
    { label: "password resets", pct: 96, highlight: false },
    { label: "order tracking", pct: 86, highlight: false },
    { label: "billing & refunds", pct: 41, highlight: true },
  ];
  const rightX = 540;
  const rightW = 620;
  const cardH = 72;
  const cardYs = [86, 176, 266];
  const barX = 776;
  const barMaxW = 284;

  return (
    <figure
      className="my-6 not-prose"
      aria-label="An 82% overall average hiding a 41% failure rate in billing and refunds until broken down by request type"
    >
      <svg
        viewBox="0 0 1200 356"
        role="img"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <defs>
          <marker
            id="seg-drill-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="11"
            markerHeight="11"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M1,1 L9,5 L1,9"
              fill="none"
              stroke="var(--text-secondary)"
              strokeWidth="1.2"
            />
          </marker>
        </defs>

        <text
          x="40"
          y="36"
          fill="var(--text-secondary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 450,
            letterSpacing: "-0.005em",
          }}
        >
          overall average
        </text>
        <text
          x={rightX}
          y="36"
          fill="var(--text-secondary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 450,
            letterSpacing: "-0.005em",
          }}
        >
          segmented by request type
        </text>

        <rect
          x="40"
          y="158"
          width="360"
          height="108"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <text
          x="64"
          y="196"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 450,
            letterSpacing: "-0.005em",
          }}
        >
          all requests
        </text>
        <text
          x="376"
          y="196"
          textAnchor="end"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 450,
          }}
        >
          82%
        </text>
        <rect
          x="64"
          y="214"
          width="312"
          height="22"
          fill="var(--surface-bg)"
          stroke="var(--text-tertiary)"
          strokeWidth="1"
        />
        <rect
          x="64"
          y="214"
          width={Math.round(312 * 0.82)}
          height="22"
          fill="var(--surface-2)"
          stroke="var(--text-secondary)"
          strokeWidth="1"
        />

        {cardYs.map((cy, idx) => (
          <line
            key={idx}
            x1="412"
            y1="212"
            x2={rightX - 12}
            y2={cy + cardH / 2}
            stroke="var(--text-secondary)"
            strokeWidth="1.2"
            strokeDasharray="6 6"
            markerEnd="url(#seg-drill-arrow)"
          />
        ))}

        {segments.map((seg, idx) => {
          const cy = cardYs[idx];
          const fillW = Math.round((barMaxW * seg.pct) / 100);
          return (
            <g key={seg.label}>
              <rect
                x={rightX}
                y={cy}
                width={rightW}
                height={cardH}
                fill="var(--surface-bg)"
                stroke="var(--text-secondary)"
                strokeWidth="1.2"
              />
              <text
                x={rightX + 24}
                y={cy + 43}
                fill="var(--text-primary)"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 21,
                  fontWeight: 450,
                  letterSpacing: "-0.005em",
                }}
              >
                {seg.label}
              </text>
              <rect
                x={barX}
                y={cy + 25}
                width={barMaxW}
                height="22"
                fill="var(--surface-bg)"
                stroke="var(--text-tertiary)"
                strokeWidth="1"
              />
              <rect
                x={barX}
                y={cy + 25}
                width={fillW}
                height="22"
                fill={
                  seg.highlight
                    ? "var(--surface-cta-primary)"
                    : "var(--surface-2)"
                }
                stroke="var(--text-secondary)"
                strokeWidth="1"
              />
              <text
                x={rightX + rightW - 24}
                y={cy + 43}
                textAnchor="end"
                fill="var(--text-primary)"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 21,
                  fontWeight: 450,
                }}
              >
                {seg.pct}%
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/**
 * Weekly builder & product report template charts.
 */
export function WeeklyReportTemplateChart() {
  const wXs = [122, 234, 346, 458];
  const solved = [76, 79, 82, 83];
  const dropoff = [5, 5, 4, 4];
  const yPct = (p: number) => 268 - p * 1.55;

  const topics = [
    { label: "password resets", pct: 95, highlight: false },
    { label: "order tracking", pct: 88, highlight: false },
    { label: "billing & refunds", pct: 41, highlight: true },
  ];

  return (
    <figure
      className="my-4 not-prose"
      aria-label="Weekly report charts showing overall resolution just below the 85% target bar and billing and refunds at 41%"
    >
      <svg
        viewBox="0 0 1120 336"
        role="img"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <rect
          x="12"
          y="10"
          width="532"
          height="316"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <text
          x="36"
          y="46"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 19.5,
            fontWeight: 500,
          }}
        >
          Resolution sits just under 85% bar
        </text>
        <text
          x="36"
          y="72"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 16 }}
        >
          solved rate vs. user drop-off
        </text>

        {[0, 50, 100].map((t) => (
          <g key={t}>
            <line
              x1="82"
              y1={yPct(t)}
              x2="504"
              y2={yPct(t)}
              stroke="var(--line-divider-dash)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x="72"
              y={yPct(t) + 5}
              textAnchor="end"
              fill="var(--text-tertiary)"
              style={{ fontFamily: "var(--font-sans)", fontSize: 14.5 }}
            >
              {t}%
            </text>
          </g>
        ))}

        <line
          x1="82"
          y1={yPct(85)}
          x2="504"
          y2={yPct(85)}
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
          strokeDasharray="6 5"
        />
        <text
          x="504"
          y={yPct(85) - 8}
          textAnchor="end"
          fill="var(--text-secondary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 14.5 }}
        >
          85% rollout target
        </text>

        <path
          d={solved
            .map((v, i) => `${i === 0 ? "M" : "L"}${wXs[i]},${yPct(v)}`)
            .join(" ")}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth="1.8"
        />
        {solved.map((v, i) => (
          <circle
            key={`s-${i}`}
            cx={wXs[i]}
            cy={yPct(v)}
            r="4"
            fill="var(--surface-bg)"
            stroke="var(--text-primary)"
            strokeWidth="1.5"
          />
        ))}
        <text
          x={wXs[3] + 10}
          y={yPct(solved[3]) + 5}
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 15,
            fontWeight: 500,
          }}
        >
          83%
        </text>

        <path
          d={dropoff
            .map((v, i) => `${i === 0 ? "M" : "L"}${wXs[i]},${yPct(v)}`)
            .join(" ")}
          fill="none"
          stroke="var(--text-tertiary)"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />
        {dropoff.map((v, i) => (
          <circle
            key={`d-${i}`}
            cx={wXs[i]}
            cy={yPct(v)}
            r="3.2"
            fill="var(--surface-bg)"
            stroke="var(--text-tertiary)"
            strokeWidth="1.3"
          />
        ))}
        <text
          x={wXs[3]}
          y={yPct(dropoff[3]) - 10}
          textAnchor="middle"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 14 }}
        >
          4% drop-off
        </text>

        {["W1", "W2", "W3", "W4"].map((lbl, i) => (
          <text
            key={lbl}
            x={wXs[i]}
            y="296"
            textAnchor="middle"
            fill="var(--text-tertiary)"
            style={{ fontFamily: "var(--font-sans)", fontSize: 15 }}
          >
            {lbl}
          </text>
        ))}

        <rect
          x="576"
          y="10"
          width="532"
          height="316"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <text
          x="600"
          y="46"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 19.5,
            fontWeight: 500,
          }}
        >
          Billing & refunds pull down the total
        </text>
        <text
          x="600"
          y="72"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 16 }}
        >
          solved rate by topic (this week)
        </text>

        {topics.map((t, idx) => {
          const rowY = 118 + idx * 66;
          const maxBar = 224;
          const fillW = Math.round((maxBar * t.pct) / 100);
          return (
            <g key={t.label}>
              <text
                x="600"
                y={rowY + 17}
                fill="var(--text-primary)"
                style={{ fontFamily: "var(--font-sans)", fontSize: 17.5 }}
              >
                {t.label}
              </text>
              <rect
                x="792"
                y={rowY}
                width={maxBar}
                height="22"
                fill="var(--surface-bg)"
                stroke="var(--text-tertiary)"
                strokeWidth="1"
              />
              <rect
                x="792"
                y={rowY}
                width={fillW}
                height="22"
                fill={
                  t.highlight
                    ? "var(--surface-cta-primary)"
                    : "var(--surface-2)"
                }
                stroke="var(--text-secondary)"
                strokeWidth="1"
              />
              <text
                x="1080"
                y={rowY + 17}
                textAnchor="end"
                fill="var(--text-primary)"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 17.5,
                  fontWeight: 450,
                }}
              >
                {t.pct}%
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/**
 * Monthly executive summary template charts.
 */
export function ExecReportTemplateChart() {
  const months = [
    { m: "Jan", human: 12, agent: 3 },
    { m: "Feb", human: 12, agent: 6 },
    { m: "Mar", human: 11, agent: 10 },
    { m: "Apr", human: 11, agent: 13 },
  ];
  const mXs = [138, 240, 342, 444];
  const baseY = 270;
  const pxPerK = 6.2;

  return (
    <figure
      className="my-4 not-prose"
      aria-label="Executive report charts showing Q2 ticket growth absorbed by the agent and all-in cost per solved ticket reduced compared to manual baseline"
    >
      <svg
        viewBox="0 0 1120 336"
        role="img"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <rect
          x="12"
          y="10"
          width="532"
          height="316"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <text
          x="36"
          y="46"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 19.5,
            fontWeight: 500,
          }}
        >
          Agent absorbed Q2 ticket growth
        </text>
        <text
          x="36"
          y="72"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 16 }}
        >
          monthly tickets handled
        </text>

        <rect
          x="358"
          y="60"
          width="12"
          height="12"
          fill="var(--surface-2)"
          stroke="var(--text-secondary)"
          strokeWidth="1"
        />
        <text
          x="376"
          y="71"
          fill="var(--text-secondary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 14.5 }}
        >
          human
        </text>
        <rect
          x="438"
          y="60"
          width="12"
          height="12"
          fill="var(--surface-cta-primary)"
          stroke="var(--text-secondary)"
          strokeWidth="1"
        />
        <text
          x="456"
          y="71"
          fill="var(--text-secondary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 14.5 }}
        >
          agent
        </text>

        {[0, 12, 24].map((k) => {
          const y = baseY - k * pxPerK;
          return (
            <g key={k}>
              <line
                x1="78"
                y1={y}
                x2="504"
                y2={y}
                stroke="var(--line-divider-dash)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x="68"
                y={y + 5}
                textAnchor="end"
                fill="var(--text-tertiary)"
                style={{ fontFamily: "var(--font-sans)", fontSize: 14.5 }}
              >
                {k === 0 ? "0" : `${k}k`}
              </text>
            </g>
          );
        })}

        {months.map((row, idx) => {
          const cx = mXs[idx];
          const hHuman = row.human * pxPerK;
          const hAgent = row.agent * pxPerK;
          const yHuman = baseY - hHuman;
          const yAgent = yHuman - hAgent;
          return (
            <g key={row.m}>
              <rect
                x={cx - 24}
                y={yHuman}
                width="48"
                height={hHuman}
                fill="var(--surface-2)"
                stroke="var(--text-secondary)"
                strokeWidth="1"
              />
              <rect
                x={cx - 24}
                y={yAgent}
                width="48"
                height={hAgent}
                fill="var(--surface-cta-primary)"
                stroke="var(--text-secondary)"
                strokeWidth="1"
              />
              <text
                x={cx}
                y="296"
                textAnchor="middle"
                fill="var(--text-tertiary)"
                style={{ fontFamily: "var(--font-sans)", fontSize: 15 }}
              >
                {row.m}
              </text>
            </g>
          );
        })}

        <rect
          x="576"
          y="10"
          width="532"
          height="316"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <text
          x="600"
          y="46"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 19.5,
            fontWeight: 500,
          }}
        >
          All-in cost per solved ticket down ~70%
        </text>
        <text
          x="600"
          y="72"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 16 }}
        >
          manual baseline vs. agent (tokens + review)
        </text>

        <text
          x="600"
          y="150"
          fill="var(--text-primary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 17.5 }}
        >
          before (manual)
        </text>
        <rect
          x="764"
          y="132"
          width="240"
          height="26"
          fill="var(--surface-2)"
          stroke="var(--text-secondary)"
          strokeWidth="1"
        />
        <text
          x="1080"
          y="151"
          textAnchor="end"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 17.5,
            fontWeight: 450,
          }}
        >
          $4.90
        </text>

        <text
          x="600"
          y="226"
          fill="var(--text-primary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 17.5 }}
        >
          with agent
        </text>
        <rect
          x="764"
          y="208"
          width="14"
          height="26"
          fill="var(--surface-cta-primary)"
          stroke="var(--text-secondary)"
          strokeWidth="1"
        />
        <rect
          x="778"
          y="208"
          width="55"
          height="26"
          fill="var(--surface-2)"
          stroke="var(--text-secondary)"
          strokeWidth="1"
        />
        <text
          x="1080"
          y="227"
          textAnchor="end"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 17.5,
            fontWeight: 450,
          }}
        >
          $1.40
        </text>
        <text
          x="764"
          y="258"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 14.5 }}
        >
          includes model compute + human review on escalations
        </text>
      </svg>
    </figure>
  );
}

/**
 * Internal agent check-in template charts.
 */
export function InternalReportTemplateChart() {
  const wXs = [138, 240, 342, 444];
  const comments = [410, 390, 220, 210];
  const fixPct = [50, 52, 76, 79];
  const baseY = 270;

  const rXs = [682, 794, 906, 1018];
  const notUseful = [13, 14, 7, 6];
  const yNoise = (p: number) => 270 - p * 8;

  return (
    <figure
      className="my-4 not-prose"
      aria-label="Internal PR review bot charts showing fewer comments paired with higher developer fix rate, and Not useful clicks dropping below the 10% limit"
    >
      <svg
        viewBox="0 0 1120 336"
        role="img"
        style={{ display: "block", width: "100%", height: "auto" }}
      >
        <rect
          x="12"
          y="10"
          width="532"
          height="316"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <text
          x="36"
          y="46"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 19.5,
            fontWeight: 500,
          }}
        >
          Fewer comments, higher fix rate
        </text>
        <text
          x="36"
          y="72"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 16 }}
        >
          comments posted (bars) vs. fix rate (line)
        </text>

        <line
          x1="82"
          y1={baseY}
          x2="504"
          y2={baseY}
          stroke="var(--line-divider-dash)"
          strokeWidth="1"
        />

        <line
          x1="291"
          y1="104"
          x2="291"
          y2={baseY}
          stroke="var(--text-tertiary)"
          strokeWidth="1.1"
          strokeDasharray="4 4"
        />
        <text
          x="297"
          y="116"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 14 }}
        >
          muted style nits
        </text>

        {comments.map((c, idx) => {
          const h = (c / 450) * 145;
          return (
            <g key={`c-${idx}`}>
              <rect
                x={wXs[idx] - 20}
                y={baseY - h}
                width="40"
                height={h}
                fill="var(--surface-2)"
                stroke="var(--text-tertiary)"
                strokeWidth="1"
              />
              <text
                x={wXs[idx]}
                y="296"
                textAnchor="middle"
                fill="var(--text-tertiary)"
                style={{ fontFamily: "var(--font-sans)", fontSize: 15 }}
              >
                {`W${idx + 1}`}
              </text>
            </g>
          );
        })}

        <path
          d={fixPct
            .map(
              (p, i) => `${i === 0 ? "M" : "L"}${wXs[i]},${baseY - p * 1.65}`,
            )
            .join(" ")}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth="1.8"
        />
        {fixPct.map((p, i) => (
          <circle
            key={`f-${i}`}
            cx={wXs[i]}
            cy={baseY - p * 1.65}
            r="4"
            fill="var(--surface-bg)"
            stroke="var(--text-primary)"
            strokeWidth="1.5"
          />
        ))}
        <text
          x={wXs[3]}
          y={baseY - fixPct[3] * 1.65 - 10}
          textAnchor="middle"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 15,
            fontWeight: 500,
          }}
        >
          79% fixed
        </text>

        <rect
          x="576"
          y="10"
          width="532"
          height="316"
          fill="var(--surface-bg)"
          stroke="var(--text-secondary)"
          strokeWidth="1.2"
        />
        <text
          x="600"
          y="46"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 19.5,
            fontWeight: 500,
          }}
        >
          &apos;Not useful&apos; clicks back under 10% limit
        </text>
        <text
          x="600"
          y="72"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 16 }}
        >
          developer noise rate vs. auto-pause bar
        </text>

        {[0, 10, 20].map((t) => (
          <g key={t}>
            <line
              x1="636"
              y1={yNoise(t)}
              x2="1068"
              y2={yNoise(t)}
              stroke={
                t === 10 ? "var(--text-secondary)" : "var(--line-divider-dash)"
              }
              strokeWidth={t === 10 ? "1.2" : "1"}
              strokeDasharray={t === 10 ? "6 5" : "3 3"}
            />
            <text
              x="626"
              y={yNoise(t) + 5}
              textAnchor="end"
              fill="var(--text-tertiary)"
              style={{ fontFamily: "var(--font-sans)", fontSize: 14.5 }}
            >
              {t}%
            </text>
          </g>
        ))}
        <text
          x="1068"
          y={yNoise(10) - 8}
          textAnchor="end"
          fill="var(--text-secondary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 14.5 }}
        >
          10% auto-pause limit
        </text>

        <path
          d={notUseful
            .map((v, i) => `${i === 0 ? "M" : "L"}${rXs[i]},${yNoise(v)}`)
            .join(" ")}
          fill="none"
          stroke="var(--text-primary)"
          strokeWidth="1.8"
        />
        {notUseful.map((v, i) => (
          <circle
            key={`n-${i}`}
            cx={rXs[i]}
            cy={yNoise(v)}
            r="4"
            fill="var(--surface-bg)"
            stroke="var(--text-primary)"
            strokeWidth="1.5"
          />
        ))}
        <text
          x={rXs[3] + 10}
          y={yNoise(notUseful[3]) + 5}
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 15,
            fontWeight: 500,
          }}
        >
          6%
        </text>

        {["W1", "W2", "W3", "W4"].map((lbl, i) => (
          <text
            key={lbl}
            x={rXs[i]}
            y="296"
            textAnchor="middle"
            fill="var(--text-tertiary)"
            style={{ fontFamily: "var(--font-sans)", fontSize: 15 }}
          >
            {lbl}
          </text>
        ))}
      </svg>
    </figure>
  );
}

/**
 * Example chart card applying the page's reporting best practices:
 * takeaway title, action threshold, segmented breakdown with rate and total count,
 * and a concise metric definition footnote at the bottom.
 */
export function MetricDefinitionExampleDiagram() {
  const rows = [
    {
      label: "Password resets",
      pct: 94,
      total: "1,420",
      highlight: false,
    },
    {
      label: "Order tracking",
      pct: 88,
      total: "1,180",
      highlight: false,
    },
    {
      label: "Shipping updates",
      pct: 86,
      total: "890",
      highlight: false,
    },
    {
      label: "Billing & refunds",
      pct: 41,
      total: "340",
      highlight: true,
    },
  ];

  return (
    <figure
      className="my-6 not-prose"
      aria-label="Example report chart titled Billing and refunds is the only topic below our 85% resolution target, with an 85% target threshold, total ticket counts, and a concise metric definition footnote at the bottom"
    >
      <CornerBox className="p-5">
        <div
          className="text-[15.5px] font-medium text-[var(--text-primary)] leading-snug"
          style={{ fontFamily: "var(--font-sans)", letterSpacing: "-0.005em" }}
        >
          Billing &amp; refunds is the only topic below our 85% resolution
          target
        </div>

        <div className="mt-4 pt-3 border-t border-dashed border-[var(--line-divider-dash)]">
          <div
            className="grid grid-cols-[120px_1fr_84px] sm:grid-cols-[140px_1fr_96px] items-center gap-2.5 sm:gap-3 pb-2.5 text-[11px] leading-none text-[var(--text-tertiary)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            <span />
            <div className="relative h-3">
              <span
                className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[10.5px] text-[var(--text-secondary)]"
                style={{ left: "85%" }}
              >
                85% bar
              </span>
            </div>
            <span className="text-right">resolved (n)</span>
          </div>

          <div className="flex flex-col gap-2.5">
            {rows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[120px_1fr_84px] sm:grid-cols-[140px_1fr_96px] items-center gap-2.5 sm:gap-3 text-[12.5px]"
              >
                <span
                  className={
                    row.highlight
                      ? "text-[var(--text-primary)] font-medium truncate"
                      : "text-[var(--text-primary)] truncate"
                  }
                >
                  {row.label}
                </span>

                <div className="h-5 bg-[var(--surface-bg)] border border-[var(--line-structure)] relative">
                  <div
                    className="h-full border-r border-[var(--text-secondary)]"
                    style={{
                      width: `${row.pct}%`,
                      background: row.highlight
                        ? "var(--surface-cta-primary)"
                        : "var(--surface-2)",
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute top-[-3px] bottom-[-3px] border-l border-dashed border-[var(--text-secondary)] pointer-events-none"
                    style={{ left: "85%" }}
                  />
                </div>

                <span
                  className="text-right text-[var(--text-primary)] tabular-nums whitespace-nowrap"
                  style={{ fontFamily: "var(--font-mono)", fontSize: 11.5 }}
                >
                  {row.pct}%{" "}
                  <span className="text-[var(--text-tertiary)]">
                    ({row.total})
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 text-[11.5px] text-[var(--text-secondary)] leading-snug">
          Resolved = solved by the agent with no customer reopen within 7 days
          (past 30 days, n = 3,830)
        </div>
      </CornerBox>
    </figure>
  );
}

/**
 * End-to-end vertical flowchart for building a report, from picking an audience
 * through iterative context and scannability checks.
 */
export function ReportingFlowchartDiagram() {
  const renderConnector = (label: string) => (
    <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center py-0.5">
      <div />
      <svg
        width="12"
        height="36"
        viewBox="0 0 12 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-[var(--text-secondary)]"
      >
        <line
          x1="6"
          y1="0"
          x2="6"
          y2="32"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <polyline
          points="2.5,27 6,33 9.5,27"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="pl-3 text-left text-[11.5px] text-[var(--text-secondary)] leading-snug"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        {label}
      </span>
    </div>
  );

  const renderLoopBack = (label: string) => (
    <div className="mt-2 md:mt-0 md:pl-1.5 flex items-center justify-center md:justify-start gap-1.5 min-w-0">
      <svg
        width="24"
        height="26"
        viewBox="0 0 24 26"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-[var(--text-secondary)] hidden md:block"
      >
        <path
          d="M 1 20 C 18 20, 21 13, 21 13 C 21 13, 18 6, 3 6"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="3 3"
          fill="none"
        />
        <polyline
          points="8,2.5 2.5,6 8,9.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div
        className="text-[11px] text-[var(--text-secondary)] leading-snug px-2 py-1.5 border border-dashed border-[var(--line-divider-dash)] bg-[var(--surface-1)]/60 text-center md:text-left"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        <span className="text-[var(--text-primary)] font-medium">if no:</span>{" "}
        {label}
      </div>
    </div>
  );

  const boxClass =
    "w-full md:w-[340px] mx-auto px-4 py-3 border border-[var(--line-structure)] bg-[var(--surface-bg)] text-[13.5px] text-[var(--text-primary)] leading-snug text-center";

  return (
    <figure
      className="my-7 not-prose"
      aria-label="Flowchart for building an agent report: identify your audience, understand what they care about, analyze the data, shape the story, pick supporting graphs, check whether good and bad is clear with context, and review scannability as a whole"
    >
      <div className="flex flex-col items-center">
        <div className={boxClass}>
          <div className="font-medium">Who is your audience?</div>
        </div>

        {renderConnector("I know my audience")}

        <div className={boxClass}>
          <div className="font-medium">What do they care about?</div>
          <ul className="mt-1.5 space-y-0.5 text-[12.5px] text-[var(--text-secondary)] list-none pl-0">
            <li>– what questions might they have</li>
            <li>– what decisions do they make where your agent is relevant</li>
          </ul>
        </div>

        {renderConnector("analyze the data with this in mind")}

        <div className={boxClass}>
          <div className="font-medium">
            What did you find in the data that&apos;s interesting for them?
          </div>
        </div>

        {renderConnector("I found a couple of things they will care about")}

        <div className={boxClass}>
          <div className="font-medium">
            If you need to convince them about your findings, what story would
            you bring?
          </div>
        </div>

        {renderConnector("I have the structure of my report")}

        <div className={boxClass}>
          <div className="font-medium">
            For each claim, find an appropriate graph to support it
          </div>
        </div>

        {renderConnector("I have my graphs")}

        <div className="w-full grid grid-cols-1 md:grid-cols-[1fr_340px_1fr] items-center">
          <div className="hidden md:block" />
          <CornerBox className="w-full px-4 py-3 text-[13.5px] text-[var(--text-primary)] leading-snug text-center">
            <div className="font-medium">
              For each graph, is it clear to the reader whether the numbers
              shown are good/bad?
            </div>
          </CornerBox>
          {renderLoopBack("add context")}
        </div>

        {renderConnector("yes")}

        <div className="w-full grid grid-cols-1 md:grid-cols-[1fr_340px_1fr] items-center">
          <div className="hidden md:block" />
          <CornerBox className="w-full px-4 py-3 text-[13.5px] text-[var(--text-primary)] leading-snug text-center">
            <div className="font-medium">
              Review as a whole: when a reader scans this report, are take-aways
              immediately clear?
            </div>
          </CornerBox>
          {renderLoopBack(
            "fix titles, cut noise, highlight things, etc. until clear",
          )}
        </div>
      </div>
    </figure>
  );
}
