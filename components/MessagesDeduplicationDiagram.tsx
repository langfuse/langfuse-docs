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
  { role: "user", part: "text", text: "Refund order 123." },
  { role: "assistant", part: "tool-call", text: "refund_order" },
  { role: "tool", part: "tool-result", text: "Refund succeeded." },
  { role: "assistant", part: "text", text: "Your refund is on its way." },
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
        <div className="divide-y divide-line-structure">
          {messages.map((message) => (
            <div key={message.text} className="px-4 py-3">
              <div className="mb-1 font-mono text-xs text-text-tertiary">
                role: {message.role}
              </div>
              <div className="flex items-baseline gap-2 text-text-secondary">
                <span className="shrink-0 border border-line-structure bg-surface-1 px-1.5 font-mono text-xs">
                  {message.part}
                </span>
                <span>{message.text}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </figure>
  );
}
