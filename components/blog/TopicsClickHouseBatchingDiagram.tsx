import { cn } from "@/lib/utils";
import styles from "./diagram-fit.module.css";

// Keep labels in sync with renderTopicsClickHouseBatchingDiagram in
// lib/markdown-component-renderers.js.
const GRANULES = 28;
const HEALTHY_FROM = GRANULES - 3;

const ariaLabel =
  "Granule pruning for a batched read. A healthy batch keeps its project_id and start_time bounds tight, so ClickHouse reads only a few recent granules. One trace with start_time 1970-01-01 used to stretch the batch's time window back to 1970, forcing a full-history scan that timed out all of the roughly 100 healthy traces in the batch. Traces older than one year are now excluded, and each project in a batch gets its own time window.";

export function TopicsClickHouseBatchingDiagram() {
  return (
    <figure
      className={`not-prose my-8 leading-snug ${styles.figure}`}
      aria-label={ariaLabel}
    >
      <div className="border border-line-structure bg-surface-1 p-4 text-left">
        <div className="text-[11px] font-medium text-text-primary">
          What a batched read touches
        </div>
        <div className="mb-3 text-[10px] text-text-tertiary">
          Granules of one project, ordered by start_time
        </div>

        <div className="grid gap-3 @min-[640px]:grid-cols-2">
          <GranuleStrip
            label="Healthy batch"
            note="Tight project_id and start_time bounds: ClickHouse reads only a few recent granules."
          />
          <GranuleStrip
            poison
            label="Same batch with 1 trace from 1970"
            note="The time window, min(start_time) to max(start_time), reached back to 1970. ClickHouse scanned the full project history and all ~100 healthy traces in the batch timed out."
          />
        </div>

        <p className="mt-3 text-[11px] leading-snug text-text-tertiary">
          Traces older than one year are now excluded, and each project in a
          batch gets its own time window.
        </p>
      </div>
    </figure>
  );
}

function GranuleStrip({
  label,
  note,
  poison,
}: {
  label: string;
  note: string;
  poison?: boolean;
}) {
  const from = poison ? 0 : HEALTHY_FROM;
  return (
    <div className="min-w-0 border border-line-structure bg-surface-bg p-3">
      <div className="mb-1 text-[10px] font-medium text-text-secondary">
        {label}
      </div>
      <div aria-hidden="true">
        {/* Traces in the batch */}
        <div className="relative h-4">
          {poison && (
            <span
              className="absolute top-1 size-2 rounded-full border border-line-cta bg-surface-bg"
              style={{ left: "1px" }}
            />
          )}
          <div
            className="absolute top-1 flex justify-around"
            style={{ left: `${(HEALTHY_FROM / GRANULES) * 100}%`, right: 0 }}
          >
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="size-2 rounded-full bg-text-tertiary" />
            ))}
          </div>
        </div>

        {/* Time window of the read */}
        <div className="relative h-3">
          <div
            className="absolute bottom-0 h-2 border-l border-r border-t border-line-cta"
            style={{ left: `${(from / GRANULES) * 100}%`, right: 0 }}
          />
        </div>

        {/* Granules */}
        <div className="mt-1 flex gap-px">
          {Array.from({ length: GRANULES }, (_, i) => (
            <div
              key={i}
              className={cn(
                "h-5 flex-1 border",
                i >= from
                  ? "border-line-cta bg-surface-cta-primary"
                  : "border-line-structure bg-surface-1",
                i === 1 && "mr-2",
              )}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10px] text-text-tertiary">
          <span>1970</span>
          <span>Today</span>
        </div>
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-text-secondary">
        {note}
      </p>
    </div>
  );
}
