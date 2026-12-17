import { ArrowDown, ArrowRight } from "lucide-react";

// Keep content in sync with renderMessagesDeduplicationDiagram in
// lib/markdown-component-renderers.js.
const traceObservations = [
  {
    name: "Generation 1",
    type: "generation",
    rows: [
      {
        side: "input",
        lines: [{ text: "User: Refund order 123.", repeated: false }],
      },
      {
        side: "output",
        lines: [{ text: "Assistant: [calls refund_order]", repeated: false }],
      },
    ],
  },
  {
    name: "Tool",
    type: "tool",
    rows: [
      {
        side: "output",
        lines: [{ text: "Refund succeeded.", repeated: false }],
      },
    ],
  },
  {
    name: "Generation 2",
    type: "generation",
    rows: [
      {
        side: "input",
        lines: [
          { text: "User: Refund order 123.", repeated: true },
          { text: "Assistant: [calls refund_order]", repeated: true },
          { text: "Tool: Refund succeeded.", repeated: true },
        ],
      },
      {
        side: "output",
        lines: [
          { text: "Assistant: Your refund is on its way.", repeated: false },
        ],
      },
    ],
  },
];

const deduplicatedMessages = [
  { role: "user", text: "Refund order 123." },
  { role: "assistant", text: "[calls refund_order]" },
  { role: "tool", text: "Refund succeeded." },
  { role: "assistant", text: "Your refund is on its way." },
];

export function MessagesDeduplicationDiagram() {
  return (
    <figure
      className="not-prose my-6"
      aria-label="Example showing how a trace with Generation 1, Tool, and Generation 2 (which resends earlier history) maps into four deduplicated Messages"
    >
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="flex flex-col border border-line-structure bg-surface-1/40 p-3.5 sm:p-4">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-text-primary">
              Trace observations
            </span>
            <span className="text-xs text-text-tertiary">3 observations</span>
          </div>

          <div className="flex flex-col gap-2.5">
            {traceObservations.map((obs) => (
              <div
                key={obs.name}
                className="border border-line-structure bg-surface-bg p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-text-primary">
                    {obs.name}
                  </span>
                  <span className="border border-line-structure bg-surface-1 px-1.5 py-0.5 font-mono text-[11px] text-text-secondary">
                    {obs.type}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {obs.rows.map((row) => (
                    <div
                      key={row.side}
                      className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-2 text-xs leading-relaxed"
                    >
                      <span className="font-mono text-[11px] text-text-tertiary">
                        {row.side}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        {row.lines.map((line) => (
                          <span
                            key={line.text}
                            className={
                              line.repeated
                                ? "text-text-tertiary line-through decoration-line-structure"
                                : "text-text-secondary"
                            }
                          >
                            {line.text}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          className="flex items-center justify-center py-0.5 text-text-tertiary md:px-1 md:py-0"
          aria-hidden="true"
        >
          <ArrowDown className="size-4 md:hidden" />
          <ArrowRight className="hidden size-4 md:block" />
        </div>

        <div className="flex flex-col border border-line-structure bg-surface-1/40 p-3.5 sm:p-4">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <span className="text-sm font-medium text-text-primary">
              Messages
            </span>
            <span className="text-xs text-text-tertiary">4 messages</span>
          </div>

          <div className="flex flex-1 flex-col gap-2">
            {deduplicatedMessages.map((msg, index) => (
              <div
                key={`${msg.role}-${index}`}
                className="flex flex-col gap-1 border border-line-structure bg-surface-bg p-3"
              >
                <span className="w-fit border border-line-structure bg-surface-1 px-1.5 py-0.5 font-mono text-[11px] text-text-secondary">
                  {msg.role}
                </span>
                <span className="text-xs leading-relaxed text-text-primary">
                  {msg.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <figcaption className="mt-2.5 text-xs text-text-tertiary">
        Struck-through lines in Generation 2 are repeated history and are
        omitted from the resulting Messages sequence.
      </figcaption>
    </figure>
  );
}
