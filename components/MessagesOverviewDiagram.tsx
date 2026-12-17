import { AiGatewayDiagramFigure } from "./AiGatewayDiagramShared";
import styles from "./AiGatewayDiagram.module.css";

// Keep labels in sync with renderMessagesOverviewDiagram in
// lib/markdown-component-renderers.js.
const traces = [
  {
    y: 92,
    observations: [
      { name: "get_prompt", depth: 0 },
      { name: "agent run", depth: 0 },
      { name: "OpenAI LLM call", depth: 1 },
      { name: "use-mcp", depth: 1 },
      { name: "mcp", depth: 2 },
      { name: "OpenAI LLM call", depth: 1 },
    ],
  },
  {
    y: 304,
    observations: [
      { name: "Opus 5.5", depth: 0 },
      { name: "search-internet", depth: 0 },
      { name: "Opus 5.5", depth: 0 },
    ],
  },
];

const messages = [
  { role: "user", width: 96 },
  { role: "assistant", width: 120 },
  { role: "tool", width: 72 },
  { role: "assistant", width: 108 },
];

const consumers = [
  { title: "Trace evaluators", href: "/docs/evaluation/core-concepts#rules" },
  { title: "Topics", href: "/docs/observability/features/topics" },
  { title: "And more", href: undefined },
];

const ariaLabel =
  "A trace shows every technical detail of a run, such as prompt fetches, agent spans, LLM calls, and MCP tool calls. Langfuse turns each trace into messages: one readable sequence of user, assistant, and tool messages that looks the same across providers. The trace tree shows the trace, the Messages tab shows the messages, and features such as trace evaluators and Topics read the messages.";

const titleStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 15,
  fontWeight: 600,
  fill: "var(--text-primary)",
} as const;

const bodyStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 13,
  fill: "var(--text-secondary)",
} as const;

const metaStyle = {
  fontFamily: "var(--font-sans)",
  fontSize: 13,
  fill: "var(--text-tertiary)",
} as const;

const monoStyle = {
  fontFamily: "var(--font-mono)",
  fontSize: 12,
  fill: "var(--text-secondary)",
} as const;

const lineStyle = {
  fill: "none",
  stroke: "var(--line-cta)",
  strokeWidth: 1.25,
  strokeLinejoin: "round",
} as const;

const cardStyle = {
  fill: "var(--surface-bg)",
  stroke: "var(--line-structure)",
} as const;

const rowStyle = {
  fill: "var(--surface-1)",
  stroke: "var(--line-structure)",
} as const;

const raisedFilter =
  "drop-shadow(-1px 2px 5px rgba(0, 0, 0, 0.04)) drop-shadow(-4px 8px 9px rgba(0, 0, 0, 0.03))";

const ROW = 28;
const PAD = 12;

function TraceCard({ trace }: { trace: (typeof traces)[number] }) {
  const height = trace.observations.length * ROW + PAD * 2 - 4;
  return (
    <g>
      <rect
        x={32}
        y={trace.y}
        width={244}
        height={height}
        rx={2}
        style={cardStyle}
      />
      {trace.observations.map((obs, i) => {
        const x = 44 + obs.depth * 20;
        const y = trace.y + PAD + i * ROW;
        return (
          <g key={`${obs.name}-${i}`}>
            <rect
              x={x}
              y={y}
              width={264 - x}
              height={24}
              rx={2}
              style={rowStyle}
            />
            <text x={x + 8} y={y + 16} style={monoStyle}>
              {obs.name}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function MessagesCard({ y }: { y: number }) {
  const height = messages.length * ROW + PAD * 2 - 4;
  return (
    <g>
      <rect
        x={340}
        y={y}
        width={232}
        height={height}
        rx={2}
        style={{ ...cardStyle, filter: raisedFilter }}
      />
      {messages.map((message, i) => {
        const rowY = y + PAD + i * ROW;
        return (
          <g key={`${message.role}-${i}`}>
            <rect
              x={352}
              y={rowY}
              width={76}
              height={24}
              rx={2}
              style={rowStyle}
            />
            <text x={360} y={rowY + 16} style={monoStyle}>
              {message.role}
            </text>
            <rect
              x={438}
              y={rowY + 9}
              width={message.width}
              height={6}
              rx={3}
              style={{ fill: "var(--line-structure)" }}
            />
          </g>
        );
      })}
    </g>
  );
}

function MobileRows({ rows }: { rows: string[] }) {
  return (
    <div className={styles.card}>
      <ul className={styles.bullets}>
        {rows.map((row, i) => (
          <li key={`${row}-${i}`}>
            <code>{row}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MessagesOverviewDiagram() {
  return (
    <AiGatewayDiagramFigure
      ariaLabel={ariaLabel}
      desktop={
        <svg
          viewBox="0 0 800 500"
          className={styles.diagram}
          role="img"
          aria-label={ariaLabel}
        >
          <defs>
            <marker
              id="messages-arrow"
              viewBox="0 0 8 10"
              refX="7"
              refY="5"
              markerWidth="8"
              markerHeight="10"
              markerUnits="userSpaceOnUse"
              orient="auto"
            >
              <path
                d="M1 1 L7 5 L1 9"
                style={lineStyle}
                strokeLinecap="round"
              />
            </marker>
            <filter
              id="messages-highlight"
              x="-0.04"
              y="-0.08"
              width="1.08"
              height="1.16"
            >
              <feFlood style={{ floodColor: "var(--surface-cta-primary)" }} />
              <feComposite in="SourceGraphic" operator="over" />
            </filter>
          </defs>

          <rect
            x={16}
            y={72}
            width={276}
            height={384}
            rx={2}
            style={{ ...lineStyle, strokeDasharray: "3 3" }}
          />
          <text x={16} y={24} style={titleStyle}>
            Trace
          </text>
          <text x={16} y={48} style={bodyStyle}>
            Every technical detail of the run
          </text>
          {traces.map((trace) => (
            <TraceCard key={trace.y} trace={trace} />
          ))}

          <rect
            x={324}
            y={72}
            width={264}
            height={384}
            rx={2}
            style={{ ...lineStyle, strokeDasharray: "3 3" }}
          />
          <text
            x={324}
            y={24}
            style={titleStyle}
            filter="url(#messages-highlight)"
          >
            Messages
          </text>
          <text x={324} y={48} style={bodyStyle}>
            One readable sequence, any provider
          </text>
          {traces.map((trace) => (
            <MessagesCard key={trace.y} y={trace.y} />
          ))}

          {traces.map((trace) => {
            const y = trace.y + 56;
            return (
              <path
                key={trace.y}
                d={`M 276 ${y} H 338`}
                style={lineStyle}
                markerEnd="url(#messages-arrow)"
              />
            );
          })}

          <text x={628} y={24} style={titleStyle}>
            Used by
          </text>
          <text x={628} y={48} style={bodyStyle}>
            Langfuse features that
          </text>
          <text x={628} y={67} style={bodyStyle}>
            read messages
          </text>
          {consumers.map((consumer, i) => {
            const y = 172 + i * 64;
            const last = i === consumers.length - 1;
            return (
              <g key={consumer.title}>
                <path
                  d={`M 588 260 C 608 260, 606 ${y + 24}, 626 ${y + 24}`}
                  style={lineStyle}
                  markerEnd="url(#messages-arrow)"
                />
                <rect
                  x={628}
                  y={y}
                  width={156}
                  height={48}
                  rx={2}
                  style={{
                    ...cardStyle,
                    strokeDasharray: last ? "3 3" : undefined,
                  }}
                />
                {consumer.href ? (
                  <a href={consumer.href}>
                    <text
                      x={644}
                      y={y + 29}
                      style={{ ...titleStyle, fontSize: 14 }}
                    >
                      {consumer.title}
                    </text>
                  </a>
                ) : (
                  <text x={644} y={y + 29} style={metaStyle}>
                    {consumer.title}
                  </text>
                )}
              </g>
            );
          })}

          <text x={154} y={484} textAnchor="middle" style={metaStyle}>
            Shown in the trace tree
          </text>
          <text x={456} y={484} textAnchor="middle" style={metaStyle}>
            Shown in the Messages tab
          </text>
        </svg>
      }
    >
      <div className={styles.boundary}>
        <div>
          <div className={styles.boundaryHeader}>Trace</div>
          <p className={styles.meta}>
            Every technical detail of the run, shown in the trace tree
          </p>
        </div>
        <MobileRows rows={traces[0].observations.map((obs) => obs.name)} />
      </div>
      <div className={styles.connector} aria-hidden="true">
        <span className={styles.rail} />
      </div>
      <div className={styles.boundary}>
        <div>
          <div className={styles.boundaryHeader}>Messages</div>
          <p className={styles.meta}>
            One readable sequence for any provider, shown in the Messages tab
          </p>
        </div>
        <MobileRows rows={messages.map((message) => message.role)} />
      </div>
      <div className={styles.connector}>
        <span className={styles.rail} aria-hidden="true" />
        <span>Used by</span>
      </div>
      <div className={styles.clients}>
        {consumers.map((consumer) => (
          <div key={consumer.title} className={styles.card}>
            <div className={consumer.href ? styles.title : styles.meta}>
              {consumer.href ? (
                <a href={consumer.href}>{consumer.title}</a>
              ) : (
                consumer.title
              )}
            </div>
          </div>
        ))}
      </div>
    </AiGatewayDiagramFigure>
  );
}
