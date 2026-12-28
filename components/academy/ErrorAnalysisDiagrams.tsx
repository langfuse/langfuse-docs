import React from "react";
import { CornerBox } from "@/components/ui/corner-box";

const ACCENT_STROKE =
  "color-mix(in oklab, var(--surface-cta-primary) 80%, var(--text-tertiary))";

function ThinRightArrow({ width = 32 }: { width?: number }) {
  return (
    <svg
      width={width}
      height="10"
      viewBox={`0 0 ${width} 10`}
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[var(--text-secondary)]"
    >
      <line
        x1="0"
        y1="5"
        x2={width - 3}
        y2="5"
        stroke="currentColor"
        strokeWidth="0.8"
      />
      <polyline
        points={`${width - 7.5},1.8 ${width - 2.5},5 ${width - 7.5},8.2`}
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ThinDownArrow({
  height = 22,
  dashed = false,
}: {
  height?: number;
  dashed?: boolean;
}) {
  return (
    <svg
      width="10"
      height={height}
      viewBox={`0 0 10 ${height}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[var(--text-secondary)]"
    >
      <line
        x1="5"
        y1="0"
        x2="5"
        y2={height - 3}
        stroke="currentColor"
        strokeWidth="0.8"
        strokeDasharray={dashed ? "3 3" : undefined}
      />
      <polyline
        points={`1.8,${height - 7.5} 5,${height - 2.5} 8.2,${height - 7.5}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const ERROR_ANALYSIS_STEPS = [
  {
    num: "01",
    title: "Select a sample",
    summary:
      "Pull 50-100 traces from random traffic, user signals, or outliers",
  },
  {
    num: "02",
    title: "Open coding",
    summary: "Read each trace, mark Pass/Fail, and write raw notes",
  },
  {
    num: "03",
    title: "Axial coding",
    summary: "Group notes into named failure modes and count prevalence",
  },
  {
    num: "04",
    title: "Fix or evaluate",
    summary: "Ship obvious fixes directly; build evaluators for what recurs",
  },
];

/**
 * The four sequential steps of error analysis:
 * Select a sample -> Open coding -> Axial coding -> Fix or evaluate.
 */
export function ErrorAnalysisWorkflowDiagram() {
  return (
    <figure
      className="my-7 not-prose"
      aria-label="The four steps of error analysis: 01 Select a sample, 02 Open coding, 03 Axial coding, and 04 Fix or evaluate"
    >
      <div className="flex flex-col sm:flex-row items-stretch gap-2">
        {ERROR_ANALYSIS_STEPS.map((step, idx) => (
          <React.Fragment key={step.num}>
            <CornerBox className="flex-1 p-4 flex flex-col justify-start">
              <div className="mb-2.5 flex items-center">
                <span
                  className="px-0.5 leading-none"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 11,
                    letterSpacing: "0.02em",
                    color: "var(--text-primary)",
                    backgroundImage:
                      "linear-gradient(transparent 55%, color-mix(in oklab, var(--surface-cta-primary) 85%, transparent) 55% 95%, transparent 95%)",
                  }}
                >
                  {step.num}
                </span>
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
                {step.title}
              </div>
              <div className="mt-2 text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                {step.summary}
              </div>
            </CornerBox>

            {idx < ERROR_ANALYSIS_STEPS.length - 1 && (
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
        ))}
      </div>
    </figure>
  );
}

const OPEN_CODE_EXAMPLES = [
  {
    trace: "#04",
    note: "Quoted a 90-day refund window; actual policy is 30 days",
  },
  {
    trace: "#11",
    note: "User asked about Nov duplicate charge, tool fetched Oct invoice",
  },
  {
    trace: "#19",
    note: "Promised pro-rata refund on annual plan without checking policy",
  },
  {
    trace: "#27",
    note: "Dumped invoice rows as plain text instead of linking the PDF",
  },
  {
    trace: "#34",
    note: "Resolved 'this month' to October instead of November",
  },
];

const AXIAL_CLUSTERS = [
  {
    name: "skipped_policy_lookup",
    share: "35%",
    barPct: 100,
    desc: "Answered refund or plan rules from memory instead of calling get_policy.",
  },
  {
    name: "wrong_invoice_period",
    share: "25%",
    barPct: 71,
    desc: "Queried the wrong billing month when resolving relative dates.",
  },
  {
    name: "missing_invoice_pdf_link",
    share: "18%",
    barPct: 51,
    desc: "Pasted line items as text instead of returning the downloadable PDF.",
  },
];

/**
 * Concrete worked visual of open coding notes being grouped into distinct
 * failure modes (axial coding) with prevalence counts.
 */
export function OpenToAxialCodingDiagram() {
  return (
    <figure
      className="my-7 not-prose"
      aria-label="Example showing messy free-text open-coding notes per trace grouped into named failure modes with prevalence shares during axial coding"
    >
      <div
        className="grid grid-cols-1 md:grid-cols-[1fr_auto_1.08fr] items-center gap-3 md:gap-4"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        {/* Left: Open codes */}
        <div className="border border-[var(--line-structure)] bg-[var(--surface-1)]/60 p-3.5">
          <div className="mb-2.5 flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--line-divider-dash)] pb-2">
            <span className="text-[13px] font-medium text-[var(--text-primary)]">
              Open codes
            </span>
            <span className="text-[11.5px] text-[var(--text-tertiary)]">
              raw note per failed trace
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {OPEN_CODE_EXAMPLES.map((item) => (
              <div
                key={item.trace}
                className="flex items-baseline gap-2 border border-[var(--line-structure)] bg-[var(--surface-bg)] px-2.5 py-1.5 text-[12px] leading-snug"
              >
                <span
                  className="shrink-0 text-[11px] text-[var(--text-tertiary)]"
                  style={{ fontFamily: "var(--font-mono)" }}
                >
                  {item.trace}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {item.note}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Connector arrow */}
        <div className="hidden md:flex items-center justify-center px-1">
          <ThinRightArrow width={36} />
        </div>
        <div className="flex md:hidden items-center justify-center py-0.5">
          <ThinDownArrow height={22} />
        </div>

        {/* Right: Axial codes */}
        <div className="border border-[var(--line-structure)] bg-[var(--surface-1)]/60 p-3.5">
          <div className="mb-2.5 flex items-baseline justify-between gap-2 border-b border-dashed border-[var(--line-divider-dash)] pb-2">
            <span className="text-[13px] font-medium text-[var(--text-primary)]">
              Axial codes
            </span>
            <span className="text-[11.5px] text-[var(--text-tertiary)]">
              grouped failure modes
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {AXIAL_CLUSTERS.map((cluster) => (
              <div
                key={cluster.name}
                className="border border-[var(--line-structure)] bg-[var(--surface-bg)] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[12px] font-medium text-[var(--text-primary)]"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {cluster.name}
                  </span>
                  <span
                    className="shrink-0 text-[11.5px] text-[var(--text-secondary)]"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {cluster.share}
                  </span>
                </div>
                <div className="mt-1.5 h-[5px] w-full bg-[var(--surface-2)]">
                  <div
                    className="h-full"
                    style={{
                      width: `${cluster.barPct}%`,
                      background: "var(--surface-cta-primary)",
                      border: `0.5px solid ${ACCENT_STROKE}`,
                    }}
                  />
                </div>
                <div className="mt-1.5 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                  {cluster.desc}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
