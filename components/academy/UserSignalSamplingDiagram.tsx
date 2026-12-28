import React from "react";

const EARLY_RANDOM_HIGHLIGHTS = new Set([
  1, 6, 8, 13, 19, 20, 24, 27, 32, 35, 39, 41, 48, 50, 53, 56, 64, 67, 69, 71,
  75, 80, 82, 86, 88, 93, 95, 99,
]);

const MATURE_RANDOM_HIGHLIGHTS = new Set([12, 47, 73]);

const NEGATIVE_SIGNAL_HIGHLIGHTS = new Set([
  0, 2, 3, 5, 6, 8, 9, 11, 12, 14, 15, 17, 19, 20, 23, 24, 26, 28, 30, 31, 32,
  35, 37, 38, 39, 41, 43, 44, 46, 47, 50, 52, 54, 55, 56, 58, 60, 61, 63, 65,
  67, 69, 71, 72, 74, 76, 78, 79, 80, 83, 85, 86, 87, 91, 92, 94, 97, 98,
]);

const STAGES = [
  {
    label: "Random sample early on",
    highlights: EARLY_RANDOM_HIGHLIGHTS,
  },
  {
    label: "Random sample later on",
    highlights: MATURE_RANDOM_HIGHLIGHTS,
  },
  {
    label: "With a negative user signal",
    highlights: NEGATIVE_SIGNAL_HIGHLIGHTS,
  },
];

function TraceSampleGrid({ highlights }: { highlights: Set<number> }) {
  const cell = 17;
  const gap = 3;
  const pad = 1;
  const size = pad * 2 + 10 * cell + 9 * gap;

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
      className="block w-full h-auto"
    >
      {Array.from({ length: 100 }).map((_, idx) => {
        const row = Math.floor(idx / 10);
        const col = idx % 10;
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
            stroke={
              isHighlighted ? "var(--text-secondary)" : "var(--line-structure)"
            }
            strokeWidth={isHighlighted ? "1" : "0.8"}
          />
        );
      })}
    </svg>
  );
}

export function UserSignalSamplingDiagram() {
  return (
    <figure
      className="my-7 not-prose"
      aria-label="Comparison of 100 reviewed traces: a random sample early on surfaces many traces worth looking at, a random sample later on surfaces very few as obvious issues become rarer, and filtering on negative user signals concentrates traces worth looking at again"
    >
      <div className="flex flex-col sm:flex-row sm:items-start gap-2.5 sm:gap-3">
        {STAGES.map((stage, idx) => (
          <React.Fragment key={stage.label}>
            <div className="flex-1 min-w-0 w-full max-w-[220px] sm:max-w-none mx-auto sm:mx-0">
              <div
                className="mb-2 text-[12.5px] text-[var(--text-secondary)] leading-snug"
                style={{
                  fontFamily: "var(--font-sans)",
                  letterSpacing: "-0.005em",
                }}
              >
                {stage.label}
              </div>
              <TraceSampleGrid highlights={stage.highlights} />
            </div>

            {idx < STAGES.length - 1 && (
              <>
                <div
                  aria-hidden="true"
                  className="hidden sm:flex items-center justify-center self-stretch pt-[24px] text-[var(--text-secondary)] shrink-0"
                >
                  <svg width="20" height="12" viewBox="0 0 20 12" fill="none">
                    <line
                      x1="1"
                      y1="6"
                      x2="17"
                      y2="6"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                    <polyline
                      points="12.5,2 17.5,6 12.5,10"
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
                  className="sm:hidden flex justify-center py-1 text-[var(--text-secondary)]"
                >
                  <svg width="12" height="18" viewBox="0 0 12 18" fill="none">
                    <line
                      x1="6"
                      y1="1"
                      x2="6"
                      y2="15"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                    <polyline
                      points="2,11 6,16 10,11"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </>
            )}
          </React.Fragment>
        ))}
      </div>

      <div
        className="mt-3 flex items-center justify-center sm:justify-start gap-2 text-[12px] text-[var(--text-tertiary)]"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <svg
          width="11"
          height="11"
          viewBox="0 0 11 11"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect
            x="0.5"
            y="0.5"
            width="10"
            height="10"
            fill="var(--surface-cta-primary)"
            stroke="var(--text-secondary)"
            strokeWidth="1"
          />
        </svg>
        <span>trace worth looking at</span>
      </div>
    </figure>
  );
}
