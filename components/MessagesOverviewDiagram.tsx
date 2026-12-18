// Keep labels in sync with renderMessagesOverviewDiagram in
// lib/markdown-component-renderers.js.
const traces = [
  [
    { name: "get_prompt", depth: 0 },
    { name: "agent run", depth: 0 },
    { name: "OpenAI LLM call", depth: 1 },
    { name: "use-mcp", depth: 1 },
    { name: "mcp", depth: 2 },
    { name: "OpenAI LLM call", depth: 1 },
  ],
  [
    { name: "Opus 5.5", depth: 0 },
    { name: "search-internet", depth: 0 },
    { name: "Opus 5.5", depth: 0 },
  ],
];

const messages = [
  { role: "user", width: "w-2/5" },
  { role: "assistant", width: "w-1/2" },
  { role: "tool", width: "w-1/3" },
  { role: "assistant", width: "w-[45%]" },
];

const consumers = [
  { title: "Trace evaluators", href: "/docs/evaluation/core-concepts#rules" },
  { title: "Topics", href: "/docs/observability/features/topics" },
];

const traceDescription =
  "Shows every technical detail, structured the way you instrumented it and true to how the run went.";
const messagesDescription =
  "Abstracts away technical details and shows the conversation as a person reads it, in one format across providers.";

const depthMargin = ["", "ml-4", "ml-8"];
const pairRows = [
  { row: "row-start-2", padding: "pt-4 pb-2" },
  { row: "row-start-3", padding: "pt-2 pb-4" },
];

const rowClass =
  "border border-line-structure bg-surface-1 px-2 py-0.5 font-mono text-xs text-text-secondary";
const cardClass =
  "flex flex-col gap-1 border border-line-structure bg-surface-bg p-3";
const boundaryClass = "border border-dashed border-line-cta";
const captionClass = "pt-3 text-center text-[13px] text-text-tertiary";

function TraceCard({
  observations,
}: {
  observations: (typeof traces)[number];
}) {
  return (
    <div className={cardClass}>
      {observations.map((obs, i) => (
        <div
          key={`${obs.name}-${i}`}
          className={`${rowClass} ${depthMargin[obs.depth]}`}
        >
          {obs.name}
        </div>
      ))}
    </div>
  );
}

function MessagesCard() {
  return (
    <div className={cardClass}>
      {messages.map((message, i) => (
        <div key={`${message.role}-${i}`} className="flex items-center gap-2">
          <div className={`${rowClass} w-20 shrink-0`}>{message.role}</div>
          <div
            className={`h-1.5 rounded-full bg-line-structure ${message.width}`}
          />
        </div>
      ))}
    </div>
  );
}

function ColumnHeader({
  title,
  description,
  highlight,
}: {
  title: string;
  description: string;
  highlight?: boolean;
}) {
  return (
    <div className="pb-3">
      <div
        className={`w-fit text-[15px] font-semibold text-text-primary ${highlight ? "bg-surface-cta-primary" : ""}`}
      >
        {title}
      </div>
      <p className="mt-1 text-[13px] leading-snug text-text-secondary">
        {description}
      </p>
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex w-full items-center self-center" aria-hidden="true">
      <div className="h-px flex-1 bg-line-cta" />
      <svg viewBox="0 0 6 10" className="h-2.5 w-1.5 shrink-0 text-line-cta">
        <path
          d="M0.5 1 L5.5 5 L0.5 9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
        />
      </svg>
    </div>
  );
}

function ConsumerCard({ consumer }: { consumer?: (typeof consumers)[number] }) {
  if (!consumer) {
    return (
      <div className="flex h-12 items-center border border-dashed border-line-structure px-3 text-[13px] text-text-tertiary">
        And more
      </div>
    );
  }
  return (
    <a
      href={consumer.href}
      className="flex h-12 items-center border border-line-structure bg-surface-bg px-3 text-sm font-semibold text-text-primary hover:bg-surface-1"
    >
      {consumer.title}
    </a>
  );
}

function ConsumerList() {
  return (
    <>
      {consumers.map((consumer) => (
        <ConsumerCard key={consumer.title} consumer={consumer} />
      ))}
      <ConsumerCard />
    </>
  );
}

// Card centers sit at 24, 88 and 152px: three h-12 cards with gap-4.
function Fan() {
  return (
    <svg
      viewBox="0 0 36 176"
      className="h-44 w-full text-line-cta"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {[24, 88, 152].map((y) => (
        <g key={y} fill="none" stroke="currentColor" strokeWidth="1.25">
          <path
            d={`M0 88 C18 88, 16 ${y}, 35 ${y}`}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M31 ${y - 4} L35 ${y} L31 ${y + 4}`}
            vectorEffect="non-scaling-stroke"
          />
        </g>
      ))}
    </svg>
  );
}

const ariaLabel =
  "A trace shows every technical detail of a run, such as prompt fetches, agent spans, LLM calls, and MCP tool calls. Langfuse turns each trace into messages: one readable sequence of user, assistant, and tool messages that looks the same across providers. The trace tree shows the trace, the Messages tab shows the messages, and features such as trace evaluators and Topics read the messages.";

export function MessagesOverviewDiagram() {
  return (
    <figure className="not-prose @container my-6" aria-label={ariaLabel}>
      <div className="hidden grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)_36px_minmax(0,0.7fr)] @[600px]:grid">
        <div className="col-start-1 row-start-1">
          <ColumnHeader title="Trace" description={traceDescription} />
        </div>
        <div className="col-start-3 row-start-1">
          <ColumnHeader
            title="Messages"
            description={messagesDescription}
            highlight
          />
        </div>
        <div className="col-start-5 row-start-1">
          <ColumnHeader
            title="Used by"
            description="Langfuse features that read messages"
          />
        </div>

        <div
          className={`${boundaryClass} col-start-1 row-span-2 row-start-2`}
        />
        <div
          className={`${boundaryClass} col-start-3 row-span-2 row-start-2`}
        />

        {traces.map((observations, i) => (
          <div key={pairRows[i].row} className="contents">
            <div
              className={`col-start-1 ${pairRows[i].row} ${pairRows[i].padding} self-center px-4`}
            >
              <TraceCard observations={observations} />
            </div>
            <div className={`col-start-2 ${pairRows[i].row} flex`}>
              <Arrow />
            </div>
            <div
              className={`col-start-3 ${pairRows[i].row} ${pairRows[i].padding} self-center px-4`}
            >
              <MessagesCard />
            </div>
          </div>
        ))}

        <div className="col-start-4 row-span-2 row-start-2 self-center">
          <Fan />
        </div>
        <div className="col-start-5 row-span-2 row-start-2 flex flex-col gap-4 self-center">
          <ConsumerList />
        </div>

        <p className={`${captionClass} col-start-1 row-start-4`}>
          Shown in the trace tree
        </p>
        <p className={`${captionClass} col-start-3 row-start-4`}>
          Shown in the Messages tab
        </p>
      </div>

      <div className="flex flex-col gap-4 @[600px]:hidden">
        <div>
          <ColumnHeader
            title="Trace"
            description={`${traceDescription} Shown in the trace tree.`}
          />
          <div className={`${boundaryClass} p-3`}>
            <TraceCard observations={traces[0]} />
          </div>
        </div>
        <div>
          <ColumnHeader
            title="Messages"
            description={`${messagesDescription} Shown in the Messages tab.`}
            highlight
          />
          <div className={`${boundaryClass} p-3`}>
            <MessagesCard />
          </div>
        </div>
        <div>
          <ColumnHeader
            title="Used by"
            description="Langfuse features that read messages"
          />
          <div className="flex flex-col gap-2">
            <ConsumerList />
          </div>
        </div>
      </div>
    </figure>
  );
}
