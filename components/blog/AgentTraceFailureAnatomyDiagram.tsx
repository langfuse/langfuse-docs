"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import styles from "./diagram-fit.module.css";

type BucketId = "unverified" | "wrong-path" | "wasted";

const BUCKETS: {
  id: BucketId;
  label: string;
  color: string;
}[] = [
  {
    id: "unverified",
    label: "Unverified outcomes",
    color: "var(--callout-error)",
  },
  {
    id: "wrong-path",
    label: "Wrong path",
    color: "var(--text-links)",
  },
  {
    id: "wasted",
    label: "Wasted steps",
    color: "var(--callout-warning)",
  },
];

const STEPS: {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  w: number;
  buckets: BucketId[];
}[] = [
  {
    id: "prompt",
    label: "User prompt",
    sublabel: "constraints",
    x: 12,
    w: 102,
    buckets: ["wrong-path"],
  },
  {
    id: "plan",
    label: "Plan",
    sublabel: "generation",
    x: 144,
    w: 94,
    buckets: ["wrong-path", "wasted"],
  },
  {
    id: "tool-call",
    label: "Tool call",
    sublabel: "arguments",
    x: 268,
    w: 102,
    buckets: ["wrong-path", "wasted"],
  },
  {
    id: "tool-output",
    label: "Tool output",
    sublabel: "result / error",
    x: 400,
    w: 112,
    buckets: ["unverified", "wrong-path", "wasted"],
  },
  {
    id: "reply",
    label: "Final reply",
    sublabel: "generation",
    x: 548,
    w: 120,
    buckets: ["unverified"],
  },
];

const MOBILE_STAGES: {
  step: string;
  sublabel: string;
  callouts: {
    bucket: BucketId;
    title: string;
    detail: string;
  }[];
}[] = [
  {
    step: "User prompt -> Plan",
    sublabel: "Deciding what to do",
    callouts: [
      {
        bucket: "wrong-path",
        title: "Wrong path",
        detail:
          "Goal drift, misread constraints, acting on missing info, or accepting a false premise",
      },
    ],
  },
  {
    step: "Tool call <-> Tool output (Retry loop)",
    sublabel: "Executing and recovering",
    callouts: [
      {
        bucket: "wasted",
        title: "Wasted steps",
        detail:
          "Invalid invocations, repeated failing tool loops, or lost earlier context forcing rework",
      },
      {
        bucket: "wrong-path",
        title: "Unsafe trust of external content",
        detail:
          "Following instructions embedded inside a tool output or retrieved document",
      },
    ],
  },
  {
    step: "Tool output -> Final reply",
    sublabel: "Reporting what happened",
    callouts: [
      {
        bucket: "unverified",
        title: "Unverified outcomes",
        detail:
          "False completion, ignored tool errors, misread tool output, or ungrounded answers",
      },
    ],
  },
];

const BUCKET_COLOR: Record<BucketId, string> = {
  unverified: "var(--callout-error)",
  "wrong-path": "var(--text-links)",
  wasted: "var(--callout-warning)",
};

export function AgentTraceFailureAnatomyDiagram() {
  const [activeBucket, setActiveBucket] = useState<BucketId | null>(null);
  const arrowId = useId();
  const loopArrowId = useId();

  const isBucketActive = (bucket: BucketId) =>
    activeBucket === null || activeBucket === bucket;

  const isStepActive = (buckets: BucketId[]) =>
    activeBucket === null || buckets.includes(activeBucket);

  const spineY = 166;
  const stepH = 48;
  const stepMidY = spineY + stepH / 2;

  return (
    <figure className={`not-prose my-8 ${styles.figure}`}>
      {/* Interactive filter legend */}
      <div
        className="mb-3 flex flex-wrap items-center gap-1.5 text-xs"
        role="group"
        aria-label="Filter failure categories in diagram"
      >
        <button
          type="button"
          onClick={() => setActiveBucket(null)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 transition-colors",
            activeBucket === null
              ? "border-line-cta bg-surface-1 font-medium text-text-primary"
              : "border-line-structure bg-surface-bg text-text-secondary hover:text-text-primary",
          )}
        >
          All failure types
        </button>
        {BUCKETS.map((bucket) => {
          const selected = activeBucket === bucket.id;
          return (
            <button
              key={bucket.id}
              type="button"
              onClick={() => setActiveBucket(selected ? null : bucket.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 transition-colors",
                selected
                  ? "border-line-cta bg-surface-1 font-medium text-text-primary"
                  : "border-line-structure bg-surface-bg text-text-secondary hover:text-text-primary",
              )}
            >
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: bucket.color }}
              />
              {bucket.label}
            </button>
          );
        })}
      </div>

      {/* Desktop / tablet layout */}
      <div className={styles.desktop}>
        <svg
          viewBox="0 0 680 352"
          role="img"
          aria-label="Anatomy of a failing agent trace from User prompt through Plan, Tool call, Tool output (with retry loop), and Final reply, showing where Wrong path, Wasted steps, and Unverified outcomes hide."
          className="block h-auto w-full text-text-primary"
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerUnits="userSpaceOnUse"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M0 1 L7 4 L0 7 Z" fill="var(--text-secondary)" />
            </marker>
            <marker
              id={loopArrowId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerUnits="userSpaceOnUse"
              markerWidth="7"
              markerHeight="7"
              orient="auto"
            >
              <path d="M0 1 L7 4 L0 7 Z" fill="var(--callout-warning)" />
            </marker>
          </defs>

          {/* Outer container */}
          <rect
            x="1"
            y="1"
            width="678"
            height="350"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
            shapeRendering="crispEdges"
          />

          {/* Top Callout 1: Wrong path (above User prompt + Plan) */}
          <g
            opacity={isBucketActive("wrong-path") ? 1 : 0.22}
            style={{ transition: "opacity 150ms ease-out" }}
          >
            <rect
              x="16"
              y="18"
              width="216"
              height="94"
              fill="var(--surface-1)"
              stroke="var(--line-structure)"
              strokeWidth="1"
              shapeRendering="crispEdges"
            />
            <rect
              x="16"
              y="18"
              width="3"
              height="94"
              fill="var(--text-links)"
            />
            <text
              x="28"
              y="38"
              fontSize="12"
              fontWeight="600"
              fill="var(--text-links)"
            >
              Wrong path
            </text>
            <text x="28" y="57" fontSize="11.5" fill="var(--text-secondary)">
              Goal drift, misread constraints
            </text>
            <text x="28" y="74" fontSize="11.5" fill="var(--text-secondary)">
              Acted on missing information
            </text>
            <text x="28" y="91" fontSize="11.5" fill="var(--text-secondary)">
              Accepted a false premise
            </text>
            {/* Leader lines to User prompt and Plan */}
            <line
              x1="63"
              y1="112"
              x2="63"
              y2={spineY}
              stroke="var(--text-links)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle cx="63" cy={spineY} r="2.5" fill="var(--text-links)" />
            <line
              x1="176"
              y1="112"
              x2="176"
              y2={spineY}
              stroke="var(--text-links)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle cx="176" cy={spineY} r="2.5" fill="var(--text-links)" />
          </g>

          {/* Top Callout 2: Wasted steps (above Plan <-> Tool call <-> Tool output) */}
          <g
            opacity={isBucketActive("wasted") ? 1 : 0.22}
            style={{ transition: "opacity 150ms ease-out" }}
          >
            <rect
              x="246"
              y="18"
              width="214"
              height="94"
              fill="var(--surface-1)"
              stroke="var(--line-structure)"
              strokeWidth="1"
              shapeRendering="crispEdges"
            />
            <rect
              x="246"
              y="18"
              width="3"
              height="94"
              fill="var(--callout-warning)"
            />
            <text
              x="258"
              y="38"
              fontSize="12"
              fontWeight="600"
              fill="var(--callout-warning)"
            >
              Wasted steps
            </text>
            <text x="258" y="57" fontSize="11.5" fill="var(--text-secondary)">
              Tool loops and no recovery
            </text>
            <text x="258" y="74" fontSize="11.5" fill="var(--text-secondary)">
              Invalid tool invocation
            </text>
            <text x="258" y="91" fontSize="11.5" fill="var(--text-secondary)">
              Lost earlier context
            </text>
            {/* Leader line to Tool call */}
            <line
              x1="319"
              y1="112"
              x2="319"
              y2={spineY}
              stroke="var(--callout-warning)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx="319"
              cy={spineY}
              r="2.5"
              fill="var(--callout-warning)"
            />

            {/* Retry loop arc from Tool output back to Plan */}
            <path
              d={`M 442 ${spineY} C 442 128, 206 128, 206 ${spineY - 4}`}
              fill="none"
              stroke="var(--callout-warning)"
              strokeWidth="1.25"
              strokeDasharray="4 3"
              markerEnd={`url(#${loopArrowId})`}
            />
            <rect
              x="332"
              y="124"
              width="68"
              height="16"
              fill="var(--surface-bg)"
            />
            <text
              x="366"
              y="135"
              fontSize="10.5"
              fontWeight="500"
              fill="var(--callout-warning)"
              textAnchor="middle"
            >
              retry loop
            </text>
          </g>

          {/* Top Callout 3: Unverified outcomes (above Final reply) */}
          <g
            opacity={isBucketActive("unverified") ? 1 : 0.22}
            style={{ transition: "opacity 150ms ease-out" }}
          >
            <rect
              x="474"
              y="18"
              width="190"
              height="94"
              fill="var(--surface-1)"
              stroke="var(--line-structure)"
              strokeWidth="1"
              shapeRendering="crispEdges"
            />
            <rect
              x="474"
              y="18"
              width="3"
              height="94"
              fill="var(--callout-error)"
            />
            <text
              x="486"
              y="38"
              fontSize="12"
              fontWeight="600"
              fill="var(--callout-error)"
            >
              Unverified outcomes
            </text>
            <text x="486" y="57" fontSize="11.5" fill="var(--text-secondary)">
              False completion
            </text>
            <text x="486" y="74" fontSize="11.5" fill="var(--text-secondary)">
              Ignored tool errors
            </text>
            <text x="486" y="91" fontSize="11.5" fill="var(--text-secondary)">
              Ungrounded or vague reply
            </text>
            {/* Leader line to Final reply */}
            <line
              x1="608"
              y1="112"
              x2="608"
              y2={spineY}
              stroke="var(--callout-error)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle cx="608" cy={spineY} r="2.5" fill="var(--callout-error)" />
          </g>

          {/* Horizontal connecting arrows along the trace spine */}
          {STEPS.slice(0, -1).map((step, index) => {
            const next = STEPS[index + 1];
            return (
              <line
                key={`${step.id}-${next.id}`}
                x1={step.x + step.w}
                y1={stepMidY}
                x2={next.x - 4}
                y2={stepMidY}
                stroke="var(--text-secondary)"
                strokeWidth="1.25"
                markerEnd={`url(#${arrowId})`}
              />
            );
          })}

          {/* Trace spine nodes */}
          {STEPS.map((step) => {
            const active = isStepActive(step.buckets);
            return (
              <g
                key={step.id}
                opacity={active ? 1 : 0.35}
                style={{ transition: "opacity 150ms ease-out" }}
              >
                <rect
                  x={step.x}
                  y={spineY}
                  width={step.w}
                  height={stepH}
                  fill="var(--surface-bg)"
                  stroke="var(--line-cta)"
                  strokeWidth="1.25"
                  shapeRendering="crispEdges"
                />
                <text
                  x={step.x + step.w / 2}
                  y={spineY + 20}
                  fontSize="12.5"
                  fontWeight="600"
                  fill="var(--text-primary)"
                  textAnchor="middle"
                >
                  {step.label}
                </text>
                <text
                  x={step.x + step.w / 2}
                  y={spineY + 36}
                  fontSize="10.5"
                  fill="var(--text-tertiary)"
                  textAnchor="middle"
                >
                  {step.sublabel}
                </text>
              </g>
            );
          })}

          {/* Bottom Callout 1: Unsafe trust of external content (Tool output -> next Tool call) */}
          <g
            opacity={isBucketActive("wrong-path") ? 1 : 0.22}
            style={{ transition: "opacity 150ms ease-out" }}
          >
            <path
              d={`M 432 ${spineY + stepH} L 432 238 L 319 238 L 319 ${spineY + stepH}`}
              fill="none"
              stroke="var(--text-links)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <line
              x1="319"
              y1="238"
              x2="319"
              y2="258"
              stroke="var(--text-links)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx="432"
              cy={spineY + stepH}
              r="2.5"
              fill="var(--text-links)"
            />
            <circle
              cx="319"
              cy={spineY + stepH}
              r="2.5"
              fill="var(--text-links)"
            />
            <rect
              x="16"
              y="258"
              width="318"
              height="74"
              fill="var(--surface-1)"
              stroke="var(--line-structure)"
              strokeWidth="1"
              shapeRendering="crispEdges"
            />
            <rect
              x="16"
              y="258"
              width="3"
              height="74"
              fill="var(--text-links)"
            />
            <text
              x="28"
              y="278"
              fontSize="12"
              fontWeight="600"
              fill="var(--text-links)"
            >
              Unsafe trust of external content (wrong path)
            </text>
            <text x="28" y="297" fontSize="11.5" fill="var(--text-secondary)">
              Instructions inside a tool output or retrieved doc
            </text>
            <text x="28" y="314" fontSize="11.5" fill="var(--text-secondary)">
              hijack the agent&apos;s next tool call.
            </text>
          </g>

          {/* Bottom Callout 2: Cross-step contradiction (Tool output vs Final reply) */}
          <g
            opacity={isBucketActive("unverified") ? 1 : 0.22}
            style={{ transition: "opacity 150ms ease-out" }}
          >
            <path
              d={`M 476 ${spineY + stepH} L 476 238 L 608 238 L 608 ${spineY + stepH}`}
              fill="none"
              stroke="var(--callout-error)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <line
              x1="542"
              y1="238"
              x2="542"
              y2="258"
              stroke="var(--callout-error)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx="476"
              cy={spineY + stepH}
              r="2.5"
              fill="var(--callout-error)"
            />
            <circle
              cx="608"
              cy={spineY + stepH}
              r="2.5"
              fill="var(--callout-error)"
            />
            <rect
              x="350"
              y="258"
              width="314"
              height="74"
              fill="var(--surface-1)"
              stroke="var(--line-structure)"
              strokeWidth="1"
              shapeRendering="crispEdges"
            />
            <rect
              x="350"
              y="258"
              width="3"
              height="74"
              fill="var(--callout-error)"
            />
            <text
              x="362"
              y="278"
              fontSize="12"
              fontWeight="600"
              fill="var(--callout-error)"
            >
              Misread output and contradiction (unverified)
            </text>
            <text x="362" y="297" fontSize="11.5" fill="var(--text-secondary)">
              Output-only evals see only the final reply. Only
            </text>
            <text x="362" y="314" fontSize="11.5" fill="var(--text-secondary)">
              the trace reveals the mismatch with tool results.
            </text>
          </g>
        </svg>
      </div>

      {/* Mobile stacked layout */}
      <div className={`${styles.mobile} text-xs`}>
        <div className="flex flex-col gap-3">
          {MOBILE_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="border border-line-structure bg-surface-bg p-3"
            >
              <div className="font-semibold text-text-primary">
                {stage.step}
              </div>
              <div className="mb-2 text-[11px] text-text-tertiary">
                {stage.sublabel}
              </div>
              <div className="flex flex-col gap-2">
                {stage.callouts.map((callout) => {
                  const active = isBucketActive(callout.bucket);
                  return (
                    <div
                      key={callout.title}
                      className={cn(
                        "border border-line-structure border-l-[3px] bg-surface-1 px-2.5 py-2 transition-opacity",
                        !active && "opacity-25",
                      )}
                      style={{
                        borderLeftColor: BUCKET_COLOR[callout.bucket],
                      }}
                    >
                      <div
                        className="font-semibold"
                        style={{ color: BUCKET_COLOR[callout.bucket] }}
                      >
                        {callout.title}
                      </div>
                      <div className="mt-0.5 text-text-secondary">
                        {callout.detail}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <figcaption className="mt-2 text-xs text-text-tertiary">
        Where common agent failures hide across a trace. Click a category above
        to highlight its steps.
      </figcaption>
    </figure>
  );
}
