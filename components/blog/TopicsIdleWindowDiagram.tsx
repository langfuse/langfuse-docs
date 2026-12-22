import { Head } from "./diagram-primitives";
import styles from "./diagram-fit.module.css";

// Keep labels in sync with renderTopicsIdleWindowDiagram in
// lib/markdown-component-renderers.js.
type Step = 1 | 2 | 3;

const STEPS: { step: Step; label: string }[] = [
  { step: 1, label: "Spans arrive" },
  { step: 2, label: "Idle expires & dispatches" },
  { step: 3, label: "Late span reopens" },
];

const EVENTS: {
  step: Step;
  at: string;
  time: string;
  title: string;
  note: string;
  above?: boolean;
}[] = [
  {
    step: 1,
    at: "2%",
    time: "t = 0s",
    title: "Span 1",
    note: "User prompt",
  },
  {
    step: 1,
    at: "13%",
    time: "t = 8s",
    title: "Span 2",
    note: "Tool call, countdown resets",
    above: true,
  },
  {
    step: 1,
    at: "24%",
    time: "t = 22s",
    title: "Span 3",
    note: "LLM response, countdown starts",
  },
  {
    step: 2,
    at: "56%",
    time: "t = 5m 22s",
    title: "Idle window expires",
    note: "Dispatched in a ClickHouse batch, then summarized",
  },
  {
    step: 3,
    at: "75%",
    time: "t = 9m 10s",
    title: "Late span",
    note: "After human approval. Trace reopens, next read covers the full trace",
  },
];

export function TopicsIdleWindowDiagram() {
  return (
    <figure
      className={`not-prose my-8 leading-snug ${styles.figure}`}
      aria-label="Trace timeline. Spans arrive at 0, 8 and 22 seconds, and each one resets the idle countdown. Five minutes after the last span, at 5 minutes 22 seconds, the trace is dispatched in a ClickHouse batch and summarized. A late span at 9 minutes 10 seconds reopens the trace and restarts the five-minute window, so the next read covers the full trace."
    >
      <div className="border border-line-structure bg-surface-1 px-5 py-5 text-left">
        <div className="mb-4 text-[11px] font-medium text-text-primary">
          When a trace counts as done (not to scale)
        </div>

        <div className={`${styles.desktop} select-none`} aria-hidden="true">
          {/* Phase brackets */}
          <div className="relative h-9">
            {[
              { s: 1 as Step, left: "2%", width: "22%" },
              { s: 2 as Step, left: "24%", width: "32%" },
              { s: 3 as Step, left: "75%", width: "23%" },
            ].map(({ s, left, width }) => (
              <div
                key={s}
                className="absolute bottom-0 flex flex-col items-center"
                style={{ left, width }}
              >
                <span className="mb-1.5 whitespace-nowrap text-[11px] font-medium text-text-primary">
                  <span className="mr-1 font-mono text-[10px] text-text-tertiary">
                    {s}
                  </span>
                  {STEPS[s - 1].label}
                </span>
                <div className="h-2.5 w-full border-l border-r border-t border-dashed border-line-cta" />
              </div>
            ))}
          </div>

          {/* Labels above the axis */}
          <div className="relative mt-2 h-[68px]">
            {EVENTS.filter((e) => e.above).map((e) => (
              <div
                key={e.title}
                className="absolute bottom-1"
                style={{ left: e.at, maxWidth: "20%" }}
              >
                <EventLabel {...e} />
              </div>
            ))}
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

            {/* Dispatch marker */}
            <div
              className="absolute top-1/2 h-6 -translate-x-1/2 -translate-y-1/2 border-l-2 border-line-cta"
              style={{ left: "56%" }}
            />

            {EVENTS.filter((e) => e.step !== 2).map((e) => (
              <div
                key={e.title}
                className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line-cta bg-surface-bg"
                style={{ left: e.at }}
              />
            ))}
          </div>

          {/* Labels below the axis */}
          <div className="relative mt-2 h-[68px]">
            {EVENTS.filter((e) => !e.above).map((e) => (
              <div
                key={e.title}
                className="absolute top-0"
                style={{
                  left: e.at,
                  maxWidth: e.step === 3 ? "25%" : "18%",
                }}
              >
                <EventLabel {...e} />
              </div>
            ))}
          </div>
        </div>

        {/* Mobile: stacked list */}
        <ol className={`${styles.mobile} space-y-3`}>
          {STEPS.map(({ step: s, label }) => (
            <li key={s} className="border border-line-structure bg-surface-bg">
              <div className="border-b border-line-structure px-3 py-1.5 text-[11px] font-medium text-text-primary">
                <span className="mr-1 font-mono text-[10px] text-text-tertiary">
                  {s}
                </span>
                {label}
              </div>
              <ul className="space-y-1.5 px-3 py-2">
                {EVENTS.filter((e) => e.step === s).map((e) => (
                  <li key={e.title} className="flex gap-3 text-[11px]">
                    <span className="w-16 shrink-0 font-mono text-[10px] text-text-tertiary">
                      {e.time}
                    </span>
                    <span className="text-text-secondary">
                      <span className="font-medium text-text-primary">
                        {e.title}
                      </span>
                      : {e.note}
                    </span>
                  </li>
                ))}
                {s === 1 && (
                  <li className="text-[11px] text-text-tertiary">
                    The 5 min idle window starts after the last span.
                  </li>
                )}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}

function EventLabel({
  time,
  title,
  note,
}: {
  time: string;
  title: string;
  note: string;
}) {
  return (
    <div className="flex flex-col leading-snug">
      <span className="whitespace-nowrap font-mono text-[10px] text-text-tertiary">
        {time}
      </span>
      <span className="whitespace-nowrap text-[11px] font-medium text-text-primary">
        {title}
      </span>
      <span className="text-[11px] text-text-tertiary">{note}</span>
    </div>
  );
}
