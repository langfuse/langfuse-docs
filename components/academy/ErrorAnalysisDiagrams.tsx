import React from "react";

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

/**
 * Shows where error analysis sits in the workflow: sampling strategies (random,
 * user signals, outliers) feed a trace sample into error analysis (open coding
 * -> axial coding), which produces direct fixes as well as evaluators and
 * dataset cases.
 */
export function ErrorAnalysisWorkflowDiagram() {
  return (
    <figure
      className="my-7 not-prose"
      aria-label="Workflow diagram showing traces filtered into a sample using random sampling, user signals, and outliers, analyzed via open coding and axial coding inside error analysis, and resulting in direct fixes or automated evaluators and datasets"
    >
      {/* Desktop horizontal layout */}
      <svg
        viewBox="0 0 1200 328"
        role="img"
        className="hidden sm:block w-full h-auto"
      >
        <defs>
          <marker
            id="eaw-arrow"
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
              stroke="var(--text-secondary)"
              strokeWidth="1.15"
            />
          </marker>
          <marker
            id="eaw-note-arrow"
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
        </defs>

        {/* 1. Traces */}
        <rect
          x="20"
          y="96"
          width="148"
          height="92"
          fill="var(--surface-1)"
          stroke="var(--line-structure)"
          strokeWidth="1.1"
        />
        <text
          x="94"
          y="136"
          textAnchor="middle"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 500,
          }}
        >
          Traces
        </text>
        <text
          x="94"
          y="164"
          textAnchor="middle"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 18 }}
        >
          all traffic
        </text>

        <line
          x1="168"
          y1="142"
          x2="214"
          y2="142"
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
          markerEnd="url(#eaw-arrow)"
        />

        {/* 2. Sample */}
        <rect
          x="222"
          y="96"
          width="174"
          height="92"
          fill="var(--surface-1)"
          stroke="var(--line-structure)"
          strokeWidth="1.1"
        />
        <text
          x="309"
          y="136"
          textAnchor="middle"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 22,
            fontWeight: 500,
          }}
        >
          Trace sample
        </text>
        <text
          x="309"
          y="164"
          textAnchor="middle"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-mono)", fontSize: 17 }}
        >
          ~50-100 traces
        </text>

        {/* Sampling inputs feeding Trace sample from below */}
        <line
          x1="309"
          y1="246"
          x2="309"
          y2="196"
          stroke="var(--text-tertiary)"
          strokeWidth="1.1"
          strokeDasharray="4 4"
          markerEnd="url(#eaw-note-arrow)"
        />
        <text
          x="309"
          y="274"
          textAnchor="middle"
          fill="var(--text-secondary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 20 }}
        >
          random mix, user signals, outliers
        </text>
        <text
          x="309"
          y="300"
          textAnchor="middle"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 18 }}
        >
          choose what you read
        </text>

        <line
          x1="396"
          y1="142"
          x2="442"
          y2="142"
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
          markerEnd="url(#eaw-arrow)"
        />

        {/* 3. Error analysis container */}
        <rect
          x="450"
          y="42"
          width="426"
          height="182"
          fill="color-mix(in oklab, var(--surface-cta-primary) 22%, var(--surface-bg))"
          stroke={ACCENT_STROKE}
          strokeWidth="1.15"
        />
        <text
          x="472"
          y="74"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 21,
            fontWeight: 500,
          }}
        >
          Error analysis
        </text>

        {/* Open coding */}
        <rect
          x="472"
          y="96"
          width="174"
          height="92"
          fill="var(--surface-bg)"
          stroke="var(--line-structure)"
          strokeWidth="1.05"
        />
        <text
          x="559"
          y="135"
          textAnchor="middle"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 21,
            fontWeight: 500,
          }}
        >
          Open coding
        </text>
        <text
          x="559"
          y="163"
          textAnchor="middle"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 18 }}
        >
          read + raw notes
        </text>

        <line
          x1="646"
          y1="142"
          x2="674"
          y2="142"
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
          markerEnd="url(#eaw-arrow)"
        />

        {/* Axial coding */}
        <rect
          x="682"
          y="96"
          width="172"
          height="92"
          fill="var(--surface-bg)"
          stroke="var(--line-structure)"
          strokeWidth="1.05"
        />
        <text
          x="768"
          y="135"
          textAnchor="middle"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 21,
            fontWeight: 500,
          }}
        >
          Axial coding
        </text>
        <text
          x="768"
          y="163"
          textAnchor="middle"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 18 }}
        >
          failure modes
        </text>

        {/* Branching outputs */}
        <path
          d="M876,120 L912,120 L912,72 L946,72"
          fill="none"
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
          markerEnd="url(#eaw-arrow)"
        />
        <path
          d="M876,164 L912,164 L912,208 L946,208"
          fill="none"
          stroke="var(--text-secondary)"
          strokeWidth="1.15"
          markerEnd="url(#eaw-arrow)"
        />

        {/* 4a. Direct fixes */}
        <rect
          x="954"
          y="28"
          width="226"
          height="88"
          fill="var(--surface-1)"
          stroke="var(--line-structure)"
          strokeWidth="1.1"
        />
        <text
          x="1067"
          y="67"
          textAnchor="middle"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 21,
            fontWeight: 500,
          }}
        >
          Direct fixes
        </text>
        <text
          x="1067"
          y="95"
          textAnchor="middle"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 18 }}
        >
          prompt, tool, or UX
        </text>

        {/* 4b. Evaluators & datasets */}
        <rect
          x="954"
          y="164"
          width="226"
          height="88"
          fill="var(--surface-1)"
          stroke="var(--line-structure)"
          strokeWidth="1.1"
        />
        <text
          x="1067"
          y="203"
          textAnchor="middle"
          fill="var(--text-primary)"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 21,
            fontWeight: 500,
          }}
        >
          Evaluators &amp; datasets
        </text>
        <text
          x="1067"
          y="231"
          textAnchor="middle"
          fill="var(--text-tertiary)"
          style={{ fontFamily: "var(--font-sans)", fontSize: 18 }}
        >
          measure what recurs
        </text>
      </svg>

      {/* Stacked mobile layout */}
      <div
        className="sm:hidden flex flex-col items-center text-center"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <div className="w-full max-w-[280px] border border-[var(--line-structure)] bg-[var(--surface-1)] px-3.5 py-2.5">
          <div className="text-[13px] font-medium text-[var(--text-primary)]">
            Traces
          </div>
          <div className="text-[11.5px] text-[var(--text-tertiary)]">
            all traffic
          </div>
        </div>

        <ThinDownArrow />

        <div className="w-full max-w-[280px] border border-[var(--line-structure)] bg-[var(--surface-1)] px-3.5 py-2.5">
          <div className="text-[13px] font-medium text-[var(--text-primary)]">
            Trace sample{" "}
            <span
              className="text-[11.5px] font-normal text-[var(--text-tertiary)]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              (~50-100)
            </span>
          </div>
          <div className="mt-0.5 text-[11.5px] text-[var(--text-secondary)]">
            from random mix, user signals, outliers
          </div>
        </div>

        <ThinDownArrow />

        <div
          className="w-full max-w-[280px] p-3 border"
          style={{
            background:
              "color-mix(in oklab, var(--surface-cta-primary) 22%, var(--surface-bg))",
            borderColor: ACCENT_STROKE,
          }}
        >
          <div className="mb-2 text-left text-[12px] font-medium text-[var(--text-primary)]">
            Error analysis
          </div>
          <div className="border border-[var(--line-structure)] bg-[var(--surface-bg)] px-3 py-2">
            <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
              Open coding
            </div>
            <div className="text-[11.5px] text-[var(--text-tertiary)]">
              read + raw notes
            </div>
          </div>
          <div className="flex justify-center py-0.5">
            <ThinDownArrow height={18} />
          </div>
          <div className="border border-[var(--line-structure)] bg-[var(--surface-bg)] px-3 py-2">
            <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
              Axial coding
            </div>
            <div className="text-[11.5px] text-[var(--text-tertiary)]">
              group into failure modes
            </div>
          </div>
        </div>

        <ThinDownArrow />

        <div className="grid w-full max-w-[280px] grid-cols-2 gap-2">
          <div className="border border-[var(--line-structure)] bg-[var(--surface-1)] px-2.5 py-2.5">
            <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
              Direct fixes
            </div>
            <div className="text-[11px] text-[var(--text-tertiary)]">
              prompt, tool, UX
            </div>
          </div>
          <div className="border border-[var(--line-structure)] bg-[var(--surface-1)] px-2.5 py-2.5">
            <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
              Evaluators &amp; datasets
            </div>
            <div className="text-[11px] text-[var(--text-tertiary)]">
              measure what recurs
            </div>
          </div>
        </div>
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
