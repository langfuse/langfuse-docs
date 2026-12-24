import { Head } from "./diagram-primitives";
import styles from "./diagram-fit.module.css";

// Keep labels in sync with renderTopicsIdleWindowDiagram in
// lib/markdown-component-renderers.js.
const EVENTS: {
  at: string;
  maxWidth: string;
  time: string;
  title: string;
  note: string;
  marker: "span" | "dispatch";
}[] = [
  {
    at: "2%",
    maxWidth: "10%",
    time: "t = 0s",
    title: "Span 1",
    note: "User prompt",
    marker: "span",
  },
  {
    at: "13%",
    maxWidth: "10%",
    time: "t = 8s",
    title: "Span 2",
    note: "Tool call",
    marker: "span",
  },
  {
    at: "24%",
    maxWidth: "30%",
    time: "t = 22s",
    title: "Span 3",
    note: "LLM response, idle window starts",
    marker: "span",
  },
  {
    at: "56%",
    maxWidth: "18%",
    time: "t = 5m 22s",
    title: "Idle window expires",
    note: "Dispatched in a ClickHouse batch, then summarized",
    marker: "dispatch",
  },
  {
    at: "75%",
    maxWidth: "25%",
    time: "t = 9m 10s",
    title: "Late span",
    note: "After human approval. Trace reopens, next read covers the full trace",
    marker: "span",
  },
];

export function TopicsIdleWindowDiagram() {
  return (
    <figure
      className={`not-prose my-8 leading-snug ${styles.figure}`}
      aria-label="Trace timeline. Spans arrive at 0, 8 and 22 seconds, and each one resets the idle countdown. Five minutes after the last span, at 5 minutes 22 seconds, the trace is dispatched in a ClickHouse batch and summarized. A late span at 9 minutes 10 seconds, for example after a human approval, reopens the trace, restarts the idle window, and the next read covers the full trace."
    >
      <div className="border border-line-structure bg-surface-1 px-5 py-5 text-left">
        <div className="mb-4 text-[11px] font-medium text-text-primary">
          When a trace counts as done (not to scale)
        </div>

        <div className={`${styles.desktop} select-none`} aria-hidden="true">
          {/* Window labels above the axis */}
          <div className="relative h-6">
            <span
              className="absolute bottom-1 -translate-x-1/2 text-[11px] font-medium text-text-primary"
              style={{ left: "40%" }}
            >
              5 min idle window
            </span>
            <span
              className="absolute bottom-1 -translate-x-1/2 whitespace-nowrap text-[11px] text-text-tertiary"
              style={{ left: "87%" }}
            >
              Window restarts
            </span>
          </div>

          {/* Axis */}
          <div className="relative h-8">
            <div className="absolute inset-x-0 top-1/2 border-t border-line-cta">
              <Head className="-right-px -top-[5px]" />
            </div>

            {/* Countdowns cut short by the next span */}
            {[
              { left: "2%", width: "11%" },
              { left: "13%", width: "11%" },
            ].map((band) => (
              <div
                key={band.left}
                className="absolute top-1/2 h-2 -translate-y-1/2 border border-dashed border-line-cta/60"
                style={band}
              />
            ))}

            {/* Idle window, from the last span to expiry */}
            <div
              className="absolute top-1/2 h-2.5 -translate-y-1/2 border border-line-cta bg-surface-cta-primary"
              style={{ left: "24%", width: "32%" }}
            />

            {/* Restarted window, still open */}
            <div
              className="absolute top-1/2 h-2.5 -translate-y-1/2 border border-dashed border-line-cta bg-surface-cta-primary/50"
              style={{ left: "75%", width: "23%" }}
            />

            {EVENTS.map((e) =>
              e.marker === "dispatch" ? (
                <div
                  key={e.title}
                  className="absolute top-1/2 h-6 -translate-x-1/2 -translate-y-1/2 border-l-2 border-line-cta"
                  style={{ left: e.at }}
                />
              ) : (
                <div
                  key={e.title}
                  className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line-cta bg-surface-bg"
                  style={{ left: e.at }}
                />
              ),
            )}
          </div>

          {/* Event labels below the axis */}
          <div className="relative mt-2 h-[68px]">
            {EVENTS.map((e) => (
              <div
                key={e.title}
                className="absolute top-0 flex flex-col leading-snug"
                style={{ left: e.at, maxWidth: e.maxWidth }}
              >
                <span className="whitespace-nowrap font-mono text-[10px] text-text-tertiary">
                  {e.time}
                </span>
                <span className="whitespace-nowrap text-[11px] font-medium text-text-primary">
                  {e.title}
                </span>
                <span className="text-[11px] text-text-tertiary">{e.note}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Mobile: stacked list */}
        <ol className={`${styles.mobile} space-y-1.5`}>
          {EVENTS.map((e) => (
            <li key={e.title} className="flex gap-3 text-[11px]">
              <span className="w-16 shrink-0 font-mono text-[10px] text-text-tertiary">
                {e.time}
              </span>
              <span className="text-text-secondary">
                <span className="font-medium text-text-primary">{e.title}</span>
                : {e.note}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}
