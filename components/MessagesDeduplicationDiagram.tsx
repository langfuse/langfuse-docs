// Keep content in sync with renderMessagesDeduplicationDiagram in
// lib/markdown-component-renderers.js.
const trace = [
  {
    name: "Generation 1",
    lines: [
      { text: "User: Refund order 123." },
      { text: "Assistant: [calls refund_order]" },
    ],
  },
  {
    name: "Tool",
    lines: [{ text: "Refund succeeded." }],
  },
  {
    name: "Generation 2",
    lines: [
      { text: "User: Refund order 123.", repeated: true },
      { text: "Assistant: [calls refund_order]", repeated: true },
      { text: "Tool: Refund succeeded.", repeated: true },
      { text: "Assistant: Your refund is on its way." },
    ],
  },
];

const messages = [
  "User: Refund order 123.",
  "Assistant: [calls refund_order]",
  "Tool: Refund succeeded.",
  "Assistant: Your refund is on its way.",
];

export function MessagesDeduplicationDiagram() {
  return (
    <figure
      className="not-prose my-6 grid grid-cols-1 gap-3 text-sm md:grid-cols-2"
      aria-label="A trace with two generations and a tool call becomes four messages. The history that Generation 2 resends is dropped."
    >
      <div className="border border-line-structure bg-surface-bg">
        <div className="border-b border-line-structure px-4 py-2 font-medium text-text-primary">
          Trace
        </div>
        <div className="divide-y divide-line-structure">
          {trace.map((obs) => (
            <div key={obs.name} className="px-4 py-3">
              <div className="mb-1 font-mono text-xs text-text-tertiary">
                {obs.name}
              </div>
              {obs.lines.map((line) => (
                <div
                  key={line.text}
                  className={
                    line.repeated
                      ? "text-text-tertiary line-through"
                      : "text-text-secondary"
                  }
                >
                  {line.text}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="border border-line-structure bg-surface-bg">
        <div className="border-b border-line-structure px-4 py-2 font-medium text-text-primary">
          Messages
        </div>
        <div className="px-4 py-3">
          {messages.map((text) => (
            <div key={text} className="py-0.5 text-text-secondary">
              {text}
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
