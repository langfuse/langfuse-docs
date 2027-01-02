import { useId } from "react";
import styles from "./diagram-fit.module.css";

export function ByocSplitLoopDiagram() {
  const uid = useId().replace(/:/g, "");
  const solidArrowId = `bsld-solid-${uid}`;
  const dashedArrowId = `bsld-dashed-${uid}`;
  const darkArrowId = `bsld-dark-${uid}`;

  return (
    <figure className={`not-prose my-8 ${styles.figure} ${styles.wide}`}>
      <div className={styles.desktop}>
        <svg
          viewBox="0 0 760 426"
          role="img"
          aria-label="BYOC AI engineering loop split across two clouds. In the customer cloud (production): 1. Agent and self-hosted Langfuse keep full traces in the VPC, 2. Code evals, local judges, and user signals score traces, and 3. Annotation Queues let customer experts review flagged traces. Optional masked traces, score counts only, and labels and bug summaries cross into your cloud (development): Metrics API v2 aggregates score and signal counts by release, 4. Synthetic datasets and experiments recreate the bug in CI, and 5. A new release rolls out with LANGFUSE_RELEASE=v1.9.0 back into the customer cloud."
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
            <marker
              id={darkArrowId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0 1 L7 4 L0 7 Z" fill="var(--text-primary)" />
            </marker>
          </defs>

          {/* Left boundary: Customer cloud (production) */}
          <rect
            x="24"
            y="16"
            width="256"
            height="346"
            rx="2"
            fill="var(--surface-1)"
            fillOpacity="0.5"
            stroke="var(--line-divider-dash)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <image
            href="/langfuse-icon.svg"
            x="38"
            y="29"
            width="14"
            height="14"
          />
          <text
            x="58"
            y="40"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            Customer cloud (production)
          </text>

          {/* Right boundary: Your cloud (development) */}
          <rect
            x="492"
            y="16"
            width="256"
            height="346"
            rx="2"
            fill="var(--surface-1)"
            fillOpacity="0.25"
            stroke="var(--line-divider-dash)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <image
            href="/langfuse-icon.svg"
            x="506"
            y="29"
            width="14"
            height="14"
          />
          <text
            x="526"
            y="40"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            Your cloud (development)
          </text>

          {/* Card 1: Agent + self-hosted Langfuse */}
          <rect
            x="38"
            y="56"
            width="228"
            height="76"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="50"
            y="79"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            1. Agent + self-hosted Langfuse
          </text>
          <text x="50" y="100" fontSize="11.5" fill="var(--text-secondary)">
            Full traces stay in VPC
          </text>
          <text x="50" y="117" fontSize="10.5" fill="var(--text-tertiary)">
            Prompts, retrieved docs &amp; tool I/O
          </text>

          <line
            x1="152"
            y1="132"
            x2="152"
            y2="158"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />

          {/* Card 2: Code evals, local judges & signals */}
          <rect
            x="38"
            y="162"
            width="228"
            height="76"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="50"
            y="185"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            2. Code evals, judges &amp; signals
          </text>
          <text x="50" y="205" fontSize="11.5" fill="var(--text-secondary)">
            True/false, fixed categories,
          </text>
          <text x="50" y="222" fontSize="11.5" fill="var(--text-secondary)">
            user feedback, and topics
          </text>

          <line
            x1="152"
            y1="238"
            x2="152"
            y2="264"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />

          {/* Card 3: Annotation Queues */}
          <rect
            x="38"
            y="268"
            width="228"
            height="76"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="50"
            y="291"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            3. Annotation Queues
          </text>
          <text x="50" y="311" fontSize="11.5" fill="var(--text-secondary)">
            Customer experts review
          </text>
          <text x="50" y="328" fontSize="11.5" fill="var(--text-secondary)">
            flagged traces in their UI
          </text>

          {/* Card D: Metrics API v2 */}
          <rect
            x="506"
            y="56"
            width="228"
            height="76"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <rect
            x="516"
            y="65"
            width="102"
            height="20"
            rx="2"
            fill="var(--surface-cta-primary)"
          />
          <text
            x="522"
            y="79"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            Metrics API v2
          </text>
          <text x="518" y="101" fontSize="11.5" fill="var(--text-secondary)">
            Score and signal counts
          </text>
          <text x="518" y="118" fontSize="11.5" fill="var(--text-secondary)">
            by release
          </text>

          <line
            x1="620"
            y1="132"
            x2="620"
            y2="158"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />

          {/* Card E: 4. Synthetic datasets + experiments */}
          <rect
            x="506"
            y="162"
            width="228"
            height="76"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="518"
            y="185"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            4. Synthetic datasets + CI
          </text>
          <text x="518" y="205" fontSize="11.5" fill="var(--text-secondary)">
            Recreate the bug in
          </text>
          <text x="518" y="222" fontSize="11.5" fill="var(--text-secondary)">
            experiments with synthetic data
          </text>

          <line
            x1="620"
            y1="238"
            x2="620"
            y2="264"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />

          {/* Card F: 5. Roll out new release */}
          <rect
            x="506"
            y="268"
            width="228"
            height="76"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="518"
            y="291"
            fontSize="12.5"
            fontWeight="600"
            fill="var(--text-primary)"
          >
            5. Roll out new release
          </text>
          <text x="518" y="311" fontSize="11.5" fill="var(--text-secondary)">
            Ship updated agent, prompts,
          </text>
          <text x="518" y="328" fontSize="11.5" fill="var(--text-secondary)">
            and evals across accounts
          </text>

          {/* Cross-cloud arrows: Customer cloud -> Your cloud */}
          <path
            d="M 266 78 H 502"
            fill="none"
            stroke="var(--text-tertiary)"
            strokeWidth="1.1"
            strokeDasharray="4 4"
            markerEnd={`url(#${dashedArrowId})`}
          />
          <text
            x="372"
            y="69"
            fontSize="11"
            fill="var(--text-tertiary)"
            textAnchor="middle"
          >
            Optional masked traces
          </text>

          <path
            d="M 266 200 H 458 Q 466 200 466 192 V 104 Q 466 96 474 96 H 502"
            fill="none"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />
          <text
            x="366"
            y="191"
            fontSize="11.5"
            fontWeight="500"
            fill="var(--text-primary)"
            textAnchor="middle"
          >
            Score counts only
          </text>

          <path
            d="M 266 306 H 476 Q 484 306 484 298 V 122 Q 484 114 492 114 H 502"
            fill="none"
            stroke="var(--line-cta)"
            strokeWidth="1.15"
            markerEnd={`url(#${solidArrowId})`}
          />
          <text
            x="366"
            y="297"
            fontSize="11.5"
            fontWeight="500"
            fill="var(--text-primary)"
            textAnchor="middle"
          >
            Labels &amp; bug summaries
          </text>

          {/* Bottom return loop: 5. Roll out new release -> 1. Agent + self-hosted Langfuse */}
          <path
            d="M 620 344 V 396 H 10 V 94 H 36"
            fill="none"
            stroke="var(--surface-cta-primary)"
            strokeWidth="10"
            strokeLinecap="butt"
            strokeLinejoin="miter"
          />
          <path
            d="M 620 344 V 396 H 10 V 94 H 34"
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="1.2"
            strokeDasharray="4 3"
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd={`url(#${darkArrowId})`}
          />
          <rect
            x="282"
            y="384"
            width="196"
            height="24"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="1"
          />
          <text
            x="380"
            y="400"
            fontSize="11"
            fontFamily="var(--font-mono)"
            fill="var(--text-primary)"
            textAnchor="middle"
          >
            LANGFUSE_RELEASE=v1.9.0
          </text>
        </svg>
      </div>

      {/* Mobile stacked layout */}
      <div className={`${styles.mobile} space-y-3 text-xs text-text-secondary`}>
        <div className="space-y-2 border border-dashed border-line-divider-dash bg-surface-1/50 p-3">
          <div className="flex items-center gap-1.5 font-semibold text-text-primary">
            <img
              src="/langfuse-icon.svg"
              alt=""
              width={14}
              height={14}
              className="size-3.5 shrink-0"
            />
            Customer cloud (production)
          </div>
          <div className="border border-line-structure bg-surface-bg p-2.5">
            <div className="font-medium text-text-primary">
              1. Agent + self-hosted Langfuse
            </div>
            <div className="mt-0.5 text-[11px]">Full traces stay in VPC</div>
          </div>
          <div className="border border-line-structure bg-surface-bg p-2.5">
            <div className="font-medium text-text-primary">
              2. Code evals, local judges &amp; signals
            </div>
            <div className="mt-0.5 text-[11px]">
              True/false, fixed categories, user feedback, and topics
            </div>
          </div>
          <div className="border border-line-structure bg-surface-bg p-2.5">
            <div className="font-medium text-text-primary">
              3. Annotation Queues
            </div>
            <div className="mt-0.5 text-[11px]">
              Customer experts review flagged traces
            </div>
          </div>
        </div>

        <div className="space-y-1 border-l-2 border-line-cta py-1 pl-3 text-[11px]">
          <div className="font-medium text-text-primary">
            ↓ Crosses VPC boundary into your cloud
          </div>
          <div>– Score counts only (from step 2)</div>
          <div>– Labels &amp; bug summaries (from step 3)</div>
          <div className="text-text-tertiary">
            – Optional masked traces (from step 1)
          </div>
        </div>

        <div className="space-y-2 border border-dashed border-line-divider-dash bg-surface-1/25 p-3">
          <div className="flex items-center gap-1.5 font-semibold text-text-primary">
            <img
              src="/langfuse-icon.svg"
              alt=""
              width={14}
              height={14}
              className="size-3.5 shrink-0"
            />
            Your cloud (development)
          </div>
          <div className="border border-line-structure bg-surface-bg p-2.5">
            <span className="bg-surface-cta-primary px-1.5 py-0.5 font-medium text-text-primary">
              Metrics API v2
            </span>
            <div className="mt-1 text-[11px]">
              Score and signal counts by release
            </div>
          </div>
          <div className="border border-line-structure bg-surface-bg p-2.5">
            <div className="font-medium text-text-primary">
              4. Synthetic datasets + experiments
            </div>
            <div className="mt-0.5 text-[11px]">Recreate the bug in CI</div>
          </div>
          <div className="border border-line-structure bg-surface-bg p-2.5">
            <div className="font-medium text-text-primary">
              5. Roll out new release
            </div>
            <div className="mt-0.5 text-[11px]">
              Ship updated agent, prompts, and evals
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center border border-line-structure bg-surface-cta-primary px-3 py-2 font-mono text-[11px] text-text-primary">
          ↑ Ship LANGFUSE_RELEASE=v1.9.0 back to customer cloud
        </div>
      </div>
    </figure>
  );
}
