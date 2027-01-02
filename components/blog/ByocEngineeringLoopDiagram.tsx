import { useId } from "react";
import styles from "./diagram-fit.module.css";

interface LoopStation {
  id: string;
  phase: "Online" | "Offline";
  lines: string[];
  meta: string;
  x: number;
  dimmed?: boolean;
}

const STATIONS: LoopStation[] = [
  {
    id: "trace",
    phase: "Online",
    lines: ["Trace"],
    meta: "no trace access",
    x: 1,
    dimmed: true,
  },
  {
    id: "monitor",
    phase: "Online",
    lines: ["Monitor"],
    meta: "metrics only",
    x: 137,
    dimmed: true,
  },
  {
    id: "dataset",
    phase: "Offline",
    lines: ["Build", "datasets"],
    meta: "synthetic cases",
    x: 283,
  },
  {
    id: "experiment",
    phase: "Offline",
    lines: ["Experiment"],
    meta: "prompts, tools",
    x: 421,
  },
  {
    id: "evaluate",
    phase: "Offline",
    lines: ["Evaluate"],
    meta: "evals, CI",
    x: 559,
  },
];

const BOX_W = 120;
const BOX_H = 132;
const BOX_TOP = 32;
const ARROW_Y = BOX_TOP + BOX_H / 2;
const BOX_BOTTOM = BOX_TOP + BOX_H;
const VPC_DIVIDER_X = 270;

export function ByocEngineeringLoopDiagram() {
  const uid = useId().replace(/:/g, "");
  const arrowId = `beld-arrow-${uid}`;
  const arrowDimId = `beld-arrow-dim-${uid}`;
  const arrowDarkId = `beld-arrow-dark-${uid}`;

  return (
    <figure className={`not-prose my-8 ${styles.figure}`}>
      {/* Desktop / tablet diagram */}
      <div className={styles.desktop}>
        <svg
          viewBox="0 0 680 262"
          role="img"
          aria-label="The AI engineering loop when raw traces stay in a customer VPC: Online Trace and Monitor sit behind the customer VPC boundary and are dimmed because you only receive operational metrics and cannot read raw traces, while Offline Build datasets, Experiment, and Evaluate remain active in your cloud with an Iterate subloop and a Ship new release path into the customer VPC."
          className="block h-auto w-full font-sans text-text-primary"
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-secondary)" />
            </marker>
            <marker
              id={arrowDimId}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path
                d="M 0 0 L 10 5 L 0 10 z"
                fill="var(--text-secondary)"
                fillOpacity="0.4"
              />
            </marker>
            <marker
              id={arrowDarkId}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--text-primary)" />
            </marker>
          </defs>

          {/* Zone labels + VPC boundary */}
          <text
            x="1"
            y="18"
            fontFamily="var(--font-mono)"
            fontSize="10.5"
            fill="var(--text-secondary)"
          >
            Customer VPC (raw traces stay private)
          </text>
          <text
            x="283"
            y="18"
            fontFamily="var(--font-mono)"
            fontSize="10.5"
            fill="var(--text-secondary)"
          >
            Your cloud
          </text>
          <line
            x1={VPC_DIVIDER_X}
            y1="6"
            x2={VPC_DIVIDER_X}
            y2="254"
            stroke="var(--line-divider-dash)"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />

          {/* Horizontal arrows between the 5 stations */}
          {STATIONS.slice(0, -1).map((station, i) => {
            const next = STATIONS[i + 1];
            const dimmed = i < 2;
            return (
              <line
                key={station.id}
                x1={station.x + BOX_W}
                y1={ARROW_Y}
                x2={next.x - 2}
                y2={ARROW_Y}
                stroke="var(--text-secondary)"
                strokeWidth="1.2"
                strokeDasharray={dimmed ? "4 4" : undefined}
                strokeOpacity={dimmed ? 0.38 : 1}
                markerEnd={`url(#${dimmed ? arrowDimId : arrowId})`}
                strokeLinecap="round"
              />
            );
          })}

          {/* Offline Iterate subloop (Evaluate -> Experiment) */}
          <path
            d={`M 610 ${BOX_BOTTOM} L 610 198 L 481 198 L 481 ${BOX_BOTTOM}`}
            fill="none"
            stroke="var(--surface-cta-primary)"
            strokeWidth="9"
            strokeLinecap="butt"
            strokeLinejoin="miter"
          />
          <path
            d={`M 610 ${BOX_BOTTOM} L 610 198 L 481 198 L 481 ${BOX_BOTTOM + 2}`}
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd={`url(#${arrowDarkId})`}
          />
          <rect
            x="516"
            y="188"
            width="59"
            height="20"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="545.5"
            y="201.5"
            fontFamily="var(--font-mono)"
            fontSize="10"
            letterSpacing="0.04em"
            fill="var(--text-secondary)"
            textAnchor="middle"
          >
            Iterate
          </text>

          {/* Ship release return path: active in Your cloud, dimmed after crossing VPC boundary */}
          <path
            d={`M 632 ${BOX_BOTTOM} L 632 238 L ${VPC_DIVIDER_X} 238`}
            fill="none"
            stroke="var(--surface-cta-primary)"
            strokeWidth="9"
            strokeLinecap="butt"
            strokeLinejoin="miter"
          />
          <path
            d={`M 632 ${BOX_BOTTOM} L 632 238 L ${VPC_DIVIDER_X} 238`}
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M ${VPC_DIVIDER_X} 238 L 54 238 L 54 ${BOX_BOTTOM + 2}`}
            fill="none"
            stroke="var(--text-secondary)"
            strokeOpacity="0.38"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd={`url(#${arrowDimId})`}
          />
          <rect
            x="379"
            y="227"
            width="144"
            height="22"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="451"
            y="241.5"
            fontFamily="var(--font-mono)"
            fontSize="10"
            letterSpacing="0.03em"
            fill="var(--text-primary)"
            textAnchor="middle"
          >
            Ship new release
          </text>

          {/* Five station cards */}
          {STATIONS.map((station) => {
            const dimmed = Boolean(station.dimmed);
            return (
              <g key={station.id} opacity={dimmed ? 0.5 : 1}>
                <rect
                  x={station.x}
                  y={BOX_TOP}
                  width={BOX_W}
                  height={BOX_H}
                  rx="2"
                  fill="var(--surface-bg)"
                  stroke="var(--line-structure)"
                  strokeWidth="1"
                  strokeDasharray={dimmed ? "4 4" : undefined}
                />

                {!dimmed && (
                  <rect
                    x={station.x + 12}
                    y={BOX_TOP + 17}
                    width="44"
                    height="5"
                    fill="var(--surface-cta-primary)"
                    fillOpacity="0.85"
                  />
                )}
                <text
                  x={station.x + 14}
                  y={BOX_TOP + 21}
                  fontFamily="var(--font-mono)"
                  fontSize="9.5"
                  letterSpacing="0.05em"
                  fill="var(--text-secondary)"
                >
                  {station.phase}
                </text>

                {station.lines.length === 1 ? (
                  <text
                    x={station.x + 14}
                    y={BOX_TOP + 72}
                    fontFamily="var(--font-analog), serif"
                    fontWeight="500"
                    fontSize={station.id === "experiment" ? "17" : "18.5"}
                    fill="var(--text-primary)"
                  >
                    {station.lines[0]}
                  </text>
                ) : (
                  <text
                    x={station.x + 14}
                    y={BOX_TOP + 62}
                    fontFamily="var(--font-analog), serif"
                    fontWeight="500"
                    fontSize="16.5"
                    fill="var(--text-primary)"
                  >
                    <tspan x={station.x + 14} dy="0">
                      {station.lines[0]}
                    </tspan>
                    <tspan x={station.x + 14} dy="19">
                      {station.lines[1]}
                    </tspan>
                  </text>
                )}

                <text
                  x={station.x + 14}
                  y={BOX_TOP + 116}
                  fontFamily="var(--font-mono)"
                  fontSize="9.5"
                  fill={
                    dimmed ? "var(--text-secondary)" : "var(--text-tertiary)"
                  }
                >
                  {station.meta}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Mobile stacked layout */}
      <div
        className={`${styles.mobile} space-y-2.5 text-xs text-text-secondary`}
      >
        <div className="space-y-1.5 border border-dashed border-line-divider-dash bg-surface-1/30 p-3 opacity-60">
          <div className="font-mono text-[10.5px] text-text-tertiary">
            Customer VPC (Online, raw traces stay private)
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="border border-dashed border-line-structure bg-surface-bg p-2.5">
              <div className="font-analog text-sm font-medium text-text-primary">
                Trace
              </div>
              <div className="mt-1 font-mono text-[10px] text-text-tertiary">
                no trace access
              </div>
            </div>
            <div className="border border-dashed border-line-structure bg-surface-bg p-2.5">
              <div className="font-analog text-sm font-medium text-text-primary">
                Monitor
              </div>
              <div className="mt-1 font-mono text-[10px] text-text-tertiary">
                metrics only
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-dashed border-line-divider-dash pt-1 text-center font-mono text-[10.5px] text-text-tertiary">
          VPC boundary blocks raw traces from feeding datasets
        </div>

        <div className="space-y-2 border border-line-structure bg-surface-bg p-3">
          <div className="font-mono text-[10.5px] text-text-secondary">
            Your cloud (Offline)
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="border border-line-structure bg-surface-bg p-2">
              <div className="font-analog text-sm font-medium leading-tight text-text-primary">
                Build datasets
              </div>
              <div className="mt-1 font-mono text-[10px] text-text-tertiary">
                synthetic cases
              </div>
            </div>
            <div className="border border-line-structure bg-surface-bg p-2">
              <div className="font-analog text-sm font-medium leading-tight text-text-primary">
                Experiment
              </div>
              <div className="mt-1 font-mono text-[10px] text-text-tertiary">
                prompts, tools
              </div>
            </div>
            <div className="border border-line-structure bg-surface-bg p-2">
              <div className="font-analog text-sm font-medium leading-tight text-text-primary">
                Evaluate
              </div>
              <div className="mt-1 font-mono text-[10px] text-text-tertiary">
                evals, CI
              </div>
            </div>
          </div>
          <div className="flex items-center justify-center bg-surface-cta-primary px-2.5 py-1.5 font-mono text-[10.5px] text-text-primary">
            Iterate offline, then ship new release to customer VPC
          </div>
        </div>
      </div>
    </figure>
  );
}
