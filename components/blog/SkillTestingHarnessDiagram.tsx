import { useId } from "react";
import styles from "./diagram-fit.module.css";

export function SkillTestingHarnessDiagram() {
  const arrowId = useId();

  return (
    <figure className={`not-prose my-8 ${styles.figure} ${styles.wide}`}>
      {/* Desktop / tablet layout */}
      <div className={styles.desktop}>
        <svg
          viewBox="0 0 760 336"
          role="img"
          aria-label="Offline evaluation setup across three components: Langfuse holds Skill Management, datasets, traces and scores, and experiment runs; Harbor on Modal sandboxes runs coding agents with proxy sidecars, a separate verifier container, and the harbor-langfuse plugin; and coding-agent-testing defines the Harbor task suites, starter workspaces, and verifiers."
          className="block h-auto w-full font-sans text-text-primary"
        >
          <defs>
            <marker
              id={arrowId}
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M0 1 L7 4 L0 7 Z" fill="var(--text-secondary)" />
            </marker>
          </defs>

          {/* Left box: Langfuse */}
          <rect
            x="16"
            y="20"
            width="188"
            height="190"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="0.95"
          />
          <text
            x="32"
            y="46"
            fontSize="13.5"
            fontWeight="500"
            fill="var(--text-primary)"
          >
            Langfuse
          </text>
          <line
            x1="32"
            y1="58"
            x2="188"
            y2="58"
            stroke="var(--line-structure)"
            strokeWidth="0.75"
          />
          <rect
            x="30"
            y="72"
            width="126"
            height="22"
            rx="2"
            fill="var(--surface-cta-primary)"
          />
          <text
            x="36"
            y="87"
            fontSize="12.5"
            fontWeight="500"
            fill="var(--text-primary)"
          >
            Skill Management
          </text>
          <text x="36" y="116" fontSize="12.5" fill="var(--text-secondary)">
            datasets
          </text>
          <text x="36" y="140" fontSize="12.5" fill="var(--text-secondary)">
            traces &amp; scores
          </text>
          <text x="36" y="164" fontSize="12.5" fill="var(--text-secondary)">
            experiment runs
          </text>

          {/* Top-right box: Harbor (on Modal sandboxes) */}
          <rect
            x="500"
            y="20"
            width="244"
            height="174"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="0.95"
          />
          <text
            x="516"
            y="46"
            fontSize="13.5"
            fontWeight="500"
            fill="var(--text-primary)"
          >
            Harbor (on Modal sandboxes)
          </text>
          <line
            x1="516"
            y1="58"
            x2="728"
            y2="58"
            stroke="var(--line-structure)"
            strokeWidth="0.75"
          />
          <text x="516" y="82" fontSize="12.5" fill="var(--text-secondary)">
            coding agent + proxy sidecars
          </text>
          <text x="516" y="100" fontSize="11" fill="var(--text-tertiary)">
            Claude Code, Codex, Cursor
          </text>
          <text x="516" y="126" fontSize="12.5" fill="var(--text-secondary)">
            separate verifier container
          </text>
          <text x="516" y="152" fontSize="12.5" fill="var(--text-secondary)">
            harbor-langfuse plugin
          </text>

          {/* Bottom-right box: coding-agent-testing */}
          <rect
            x="500"
            y="230"
            width="244"
            height="94"
            rx="2"
            fill="var(--surface-bg)"
            stroke="var(--line-structure)"
            strokeWidth="0.95"
          />
          <text
            x="516"
            y="256"
            fontSize="13.5"
            fontWeight="500"
            fill="var(--text-primary)"
          >
            coding-agent-testing
          </text>
          <line
            x1="516"
            y1="268"
            x2="728"
            y2="268"
            stroke="var(--line-structure)"
            strokeWidth="0.75"
          />
          <text x="516" y="290" fontSize="12.5" fill="var(--text-secondary)">
            Harbor task suites &amp; verifiers
          </text>
          <text x="516" y="312" fontSize="12.5" fill="var(--text-secondary)">
            starter workspaces
          </text>

          {/* Arrow: coding-agent-testing -> Harbor */}
          <line
            x1="622"
            y1="230"
            x2="622"
            y2="198"
            stroke="var(--text-secondary)"
            strokeWidth="0.95"
            markerEnd={`url(#${arrowId})`}
          />
          <text x="632" y="217" fontSize="11" fill="var(--text-tertiary)">
            builds tasks
          </text>

          {/* Step 1: Langfuse Skill Management -> Harbor */}
          <text
            x="352"
            y="34"
            fontSize="11.5"
            fontWeight="500"
            fill="var(--text-primary)"
            textAnchor="middle"
          >
            1. Pull candidate skill version
          </text>
          <text
            x="352"
            y="50"
            fontSize="11"
            fill="var(--text-tertiary)"
            textAnchor="middle"
          >
            staging / vN + lockfile
          </text>
          <line
            x1="204"
            y1="62"
            x2="496"
            y2="62"
            stroke="var(--text-secondary)"
            strokeWidth="0.95"
            markerEnd={`url(#${arrowId})`}
          />

          {/* Step 2: Harbor <-> Langfuse ephemeral scratch project */}
          <text
            x="352"
            y="96"
            fontSize="11.5"
            fill="var(--text-secondary)"
            textAnchor="middle"
          >
            2. Ephemeral scratch project per trial
          </text>
          <line
            x1="500"
            y1="108"
            x2="208"
            y2="108"
            stroke="var(--text-secondary)"
            strokeWidth="0.95"
            markerEnd={`url(#${arrowId})`}
          />
          <line
            x1="204"
            y1="120"
            x2="496"
            y2="120"
            stroke="var(--text-secondary)"
            strokeWidth="0.95"
            strokeDasharray="4 3"
            markerEnd={`url(#${arrowId})`}
          />

          {/* Step 3: Harbor -> Langfuse results ingested */}
          <text
            x="352"
            y="152"
            fontSize="11.5"
            fill="var(--text-secondary)"
            textAnchor="middle"
          >
            3. Traces, skill links &amp; verifier scores
          </text>
          <line
            x1="500"
            y1="164"
            x2="208"
            y2="164"
            stroke="var(--text-secondary)"
            strokeWidth="0.95"
            markerEnd={`url(#${arrowId})`}
          />
        </svg>
      </div>

      {/* Mobile stacked layout */}
      <div className={`${styles.mobile} text-xs text-text-secondary`}>
        <div className="space-y-2.5">
          <div className="border border-line-structure bg-surface-bg p-3">
            <div className="font-medium text-text-primary">Langfuse</div>
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
              <span className="bg-surface-cta-primary px-1.5 py-0.5 font-medium text-text-primary">
                Skill Management
              </span>
              <span className="border border-line-structure px-1.5 py-0.5">
                datasets
              </span>
              <span className="border border-line-structure px-1.5 py-0.5">
                traces &amp; scores
              </span>
              <span className="border border-line-structure px-1.5 py-0.5">
                experiment runs
              </span>
            </div>
          </div>

          <div className="space-y-1 px-2 text-[11px] text-text-secondary">
            <div>
              1. Pull candidate skill version from Skill Management (with
              lockfile)
            </div>
            <div>
              2. Proxy sidecar provisions an ephemeral scratch project per trial
            </div>
            <div>
              3. Export trajectories, skill links &amp; verifier scores to
              Langfuse
            </div>
          </div>

          <div className="border border-line-structure bg-surface-bg p-3">
            <div className="font-medium text-text-primary">
              Harbor (on Modal sandboxes)
            </div>
            <div className="mt-1 text-[11px] text-text-secondary">
              coding agent + proxy sidecars (Claude Code, Codex, Cursor),
              separate verifier container, harbor-langfuse plugin
            </div>
          </div>

          <div className="px-2 text-[11px] text-text-tertiary">
            ↑ builds tasks from coding-agent-testing
          </div>

          <div className="border border-line-structure bg-surface-bg p-3">
            <div className="font-medium text-text-primary">
              coding-agent-testing
            </div>
            <div className="mt-1 text-[11px] text-text-secondary">
              Harbor task suites &amp; verifiers, starter workspaces
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}
