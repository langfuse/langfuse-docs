import { useId } from "react";
import styles from "./diagram-fit.module.css";

export function ByocVpcScoringDiagram() {
  const uid = useId().replace(/:/g, "");
  const solidArrowId = `bvsd-solid-${uid}`;
  const dashedArrowId = `bvsd-dashed-${uid}`;

  return (
    <figure className={`not-prose my-8 ${styles.figure} ${styles.wide}`}>
      <div className={styles.desktop}>
        <svg
          viewBox="0 0 760 304"
          role="img"
          aria-label="Inside the customer VPC, evaluators read the full trace before any masking: code evaluators emit boolean scores, local category judges emit fixed categorical labels while keeping free-text comments inside the VPC, and user signals and Topics track complaints. Across the VPC boundary, only aggregated score counts via Metrics API v2 and optional post-scoring masked trace structure leave the VPC."
          className="block h-auto w-full font-sans text-text-primary"
        >
          <defs>
            <marker
              id={solidArrowId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0 1 L7 4 L0 7 Z" fill="var(--line-cta)" />
            </marker>
            <marker
              id={dashedArrowId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0 1 L7 4 L0 7 Z" fill="var(--text-tertiary)" />
            </marker>
          </defs>

          {/* Customer VPC boundary */}
          <rect
            x="16"
            y="16"
            width="504"
            height="272"
            rx="2"
            fill="var(--surface-1)"
            fillOpacity="0.5"
            stroke="var(--line-divider-dash)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <text
            x="30"
            y="38"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            Customer VPC (score first, mask after)
          </text>

          {/* Right header */}
          <text
            x="554"
            y="38"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-secondary)"
          >
            Exported to you
          </text>

          {/* Full trace box */}
          <rect
            x="30"
            y="54"
            width="156"
            height="156"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="42"
            y="76"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            Full trace
          </text>
          <line
            x1="42"
            y1="87"
            x2="174"
            y2="87"
            stroke="var(--line-structure)"
            strokeWidth="0.75"
          />
          <text x="42" y="108" fontSize="11.5" fill="var(--text-secondary)">
            – User message
          </text>
          <text x="42" y="127" fontSize="11.5" fill="var(--text-secondary)">
            – Policy &amp; docs
          </text>
          <text x="42" y="146" fontSize="11.5" fill="var(--text-secondary)">
            – Tool args &amp; outputs
          </text>
          <rect
            x="42"
            y="164"
            width="132"
            height="32"
            rx="2"
            fill="var(--surface-1)"
            stroke="var(--line-structure)"
            strokeWidth="0.85"
            strokeDasharray="3 3"
          />
          <text
            x="108"
            y="184"
            fontSize="10.5"
            fill="var(--text-tertiary)"
            textAnchor="middle"
          >
            Raw text stays in VPC
          </text>

          {/* Optional post-scoring masking box */}
          <line
            x1="108"
            y1="210"
            x2="108"
            y2="222"
            stroke="var(--text-tertiary)"
            strokeWidth="1"
            strokeDasharray="3 3"
            markerEnd={`url(#${dashedArrowId})`}
          />
          <rect
            x="30"
            y="226"
            width="156"
            height="48"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          <text
            x="42"
            y="246"
            fontSize="11.5"
            fontWeight="500"
            fill="var(--text-primary)"
          >
            Mask after scoring
          </text>
          <text x="42" y="263" fontSize="10.5" fill="var(--text-tertiary)">
            Strip text, keep tool order
          </text>

          {/* Arrows: Full trace -> 3 evaluators */}
          <line
            x1="186"
            y1="79"
            x2="218"
            y2="79"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />
          <line
            x1="186"
            y1="142"
            x2="218"
            y2="142"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />
          <path
            d="M 186 188 H 202 V 211 H 218"
            fill="none"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />

          {/* Evaluator 1: Code evaluators */}
          <rect
            x="222"
            y="54"
            width="282"
            height="50"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="234"
            y="75"
            fontSize="12"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            1. Code evaluators
          </text>
          <text x="234" y="93" fontSize="11" fill="var(--text-secondary)">
            Isolated runner,{" "}
            <tspan fontFamily="var(--font-mono)" fill="var(--text-primary)">
              BOOLEAN
            </tspan>{" "}
            scores
          </text>

          {/* Evaluator 2: Local category judges */}
          <rect
            x="222"
            y="114"
            width="282"
            height="62"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="234"
            y="134"
            fontSize="12"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            2. Category judges (customer cloud)
          </text>
          <text x="234" y="151" fontSize="11" fill="var(--text-secondary)">
            Fixed{" "}
            <tspan fontFamily="var(--font-mono)" fill="var(--text-primary)">
              CATEGORICAL
            </tspan>{" "}
            labels
          </text>
          <text x="234" y="167" fontSize="10.5" fill="var(--text-tertiary)">
            Written judge comment stays in VPC
          </text>

          {/* Evaluator 3: User signals & Topics */}
          <rect
            x="222"
            y="186"
            width="282"
            height="50"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="234"
            y="207"
            fontSize="12"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            3. User signals &amp; Topics
          </text>
          <text x="234" y="225" fontSize="11" fill="var(--text-secondary)">
            Thumbs-down, frustration, topic clusters
          </text>

          {/* Arrows crossing VPC boundary */}
          <path
            d="M 504 79 H 532 Q 538 79 538 85 V 102 H 550"
            fill="none"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />
          <line
            x1="504"
            y1="142"
            x2="550"
            y2="142"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />
          <path
            d="M 504 211 H 532 Q 538 211 538 205 V 180 H 550"
            fill="none"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />
          <line
            x1="186"
            y1="252"
            x2="550"
            y2="252"
            stroke="var(--text-tertiary)"
            strokeWidth="1.1"
            strokeDasharray="4 4"
            markerEnd={`url(#${dashedArrowId})`}
          />

          {/* Right box 1: Safe score counts */}
          <rect
            x="554"
            y="58"
            width="190"
            height="158"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <rect
            x="566"
            y="69"
            width="116"
            height="20"
            rx="2"
            fill="var(--surface-cta-primary)"
          />
          <text
            x="572"
            y="83"
            fontSize="12"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            Safe score counts
          </text>
          <text x="566" y="108" fontSize="11.5" fill="var(--text-secondary)">
            – True/false rates
          </text>
          <text x="566" y="127" fontSize="11.5" fill="var(--text-secondary)">
            – Fixed category counts
          </text>
          <text x="566" y="146" fontSize="11.5" fill="var(--text-secondary)">
            – Signal &amp; topic counts
          </text>
          <line
            x1="566"
            y1="162"
            x2="732"
            y2="162"
            stroke="var(--line-structure)"
            strokeWidth="0.75"
          />
          <text
            x="566"
            y="181"
            fontSize="10.5"
            fontFamily="var(--font-mono)"
            fill="var(--text-primary)"
          >
            GET /api/public/v2/metrics
          </text>
          <text x="566" y="198" fontSize="10.5" fill="var(--text-tertiary)">
            Grouped by traceRelease
          </text>

          {/* Right box 2: Masked traces (optional) */}
          <rect
            x="554"
            y="226"
            width="190"
            height="48"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
            strokeDasharray="4 3"
          />
          <text
            x="566"
            y="246"
            fontSize="11.5"
            fontWeight="500"
            fill="var(--text-primary)"
          >
            Masked traces (optional)
          </text>
          <text x="566" y="263" fontSize="10.5" fill="var(--text-tertiary)">
            Tool names, order &amp; latency
          </text>
        </svg>
      </div>

      {/* Mobile stacked layout */}
      <div
        className={`${styles.mobile} space-y-2.5 text-xs text-text-secondary`}
      >
        <div className="space-y-2 border border-dashed border-line-divider-dash bg-surface-1/50 p-3">
          <div className="font-semibold text-text-primary">
            Customer VPC (score first, mask after)
          </div>
          <div className="border border-line-structure bg-surface-bg p-2.5">
            <div className="font-medium text-text-primary">Full trace</div>
            <div className="mt-0.5 text-[11px]">
              User message, retrieved policy/medical docs, and tool
              inputs/outputs (raw text stays in VPC).
            </div>
          </div>
          <div className="space-y-1.5 pl-2">
            <div className="border border-line-structure bg-surface-bg p-2">
              <span className="font-medium text-text-primary">
                1. Code evaluators:
              </span>{" "}
              isolated runner, <code className="font-mono">BOOLEAN</code> scores
            </div>
            <div className="border border-line-structure bg-surface-bg p-2">
              <span className="font-medium text-text-primary">
                2. Category judges:
              </span>{" "}
              fixed <code className="font-mono">CATEGORICAL</code> labels
              (written judge <code className="font-mono">comment</code> stays in
              VPC)
            </div>
            <div className="border border-line-structure bg-surface-bg p-2">
              <span className="font-medium text-text-primary">
                3. User signals &amp; Topics:
              </span>{" "}
              thumbs-down, frustration, topic clusters
            </div>
          </div>
        </div>

        <div className="border border-line-structure bg-surface-bg p-3">
          <span className="bg-surface-cta-primary px-1.5 py-0.5 font-medium text-text-primary">
            Safe score counts
          </span>
          <div className="mt-1.5 text-[11px]">
            True/false rates, fixed category counts, and signal volume grouped
            by <code className="font-mono">traceRelease</code> via{" "}
            <code className="font-mono">GET /api/public/v2/metrics</code>.
          </div>
        </div>

        <div className="border border-dashed border-line-structure bg-surface-bg p-2.5 text-[11px]">
          <span className="font-medium text-text-primary">
            Optional (masked after scoring):
          </span>{" "}
          export tool names, call order, and step latency with user text
          removed.
        </div>
      </div>
    </figure>
  );
}
