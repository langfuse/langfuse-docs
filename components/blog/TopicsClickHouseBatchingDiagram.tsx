"use client";

import { useState } from "react";
import { TabButton } from "@/components/ui/tab-button";
import { cn } from "@/lib/utils";
import styles from "./diagram-fit.module.css";

// Keep labels and numbers in sync with renderTopicsClickHouseBatchingDiagram
// in lib/markdown-component-renderers.js.
const METRICS = [
  {
    label: "Queries",
    naive: 240,
    packed: 4,
    naiveText: "240",
    packedText: "4",
  },
  {
    label: "Query time",
    naive: 1149,
    packed: 54,
    naiveText: "1,149 ms",
    packedText: "54 ms",
    note: "21x faster",
  },
  {
    label: "Data read",
    naive: 1127,
    packed: 49.5,
    naiveText: "1,127 MB",
    packedText: "49.5 MB",
    note: "23x less data",
  },
];

const GRANULES = 28;
const HEALTHY_FROM = GRANULES - 3;

type Batch = "healthy" | "poison";

const ariaLabel =
  "Two panels. Reading 240 traces from 240 projects with one query per trace took 240 queries, 1,149 ms and 1,127 MB read; packed into 4 batches it took 54 ms (21x faster) and 49.5 MB (23x less data). A healthy batch keeps its project_id and start_time bounds tight, so ClickHouse reads only a few recent granules. One trace with start_time 1970-01-01 used to stretch the batch's pruning bracket back to 1970, forcing a full-history scan that timed out all of the roughly 100 healthy traces in the batch. Traces older than one year are now excluded, and each project in a batch gets its own time window.";

export function TopicsClickHouseBatchingDiagram() {
  const [batch, setBatch] = useState<Batch>("healthy");
  const poison = batch === "poison";

  return (
    <figure
      className={`not-prose my-8 leading-snug ${styles.figure}`}
      aria-label={ariaLabel}
    >
      <div className="grid gap-3 border border-line-structure bg-surface-1 p-4 text-left @min-[640px]:grid-cols-2">
        {/* Panel 1: naive vs packed reads */}
        <div className="min-w-0 border border-line-structure bg-surface-bg p-3">
          <div className="text-[11px] font-medium text-text-primary">
            Naive vs. packed reads
          </div>
          <div className="mb-3 text-[10px] text-text-tertiary">
            240 traces across 240 projects, local benchmark
          </div>
          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-text-tertiary">
            <span className="flex items-center gap-1.5">
              <Swatch className="border-line-structure bg-surface-2" />
              One query per trace
            </span>
            <span className="flex items-center gap-1.5">
              <Swatch className="border-line-cta bg-surface-cta-primary" />
              Packed into 4 batches
            </span>
          </div>
          <div className="space-y-3" aria-hidden="true">
            {METRICS.map((m) => (
              <div key={m.label}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-[10px]">
                  <span className="font-medium text-text-secondary">
                    {m.label}
                  </span>
                  {m.note && (
                    <span className="bg-surface-cta-primary px-1 font-mono text-text-primary">
                      {m.note}
                    </span>
                  )}
                </div>
                <Bar share={1} muted value={m.naiveText} />
                <Bar share={m.packed / m.naive} value={m.packedText} />
              </div>
            ))}
          </div>
        </div>

        {/* Panel 2: granule pruning */}
        <div className="flex min-w-0 flex-col border border-line-structure bg-surface-bg p-3">
          <div className="text-[11px] font-medium text-text-primary">
            How one bad timestamp broke granule pruning
          </div>
          <div className="mb-2 text-[10px] text-text-tertiary">
            Granules ordered by project_id, start_time
          </div>
          <div
            role="group"
            aria-label="Batch"
            className="-ml-1 mb-3 flex flex-wrap"
          >
            {(
              [
                ["healthy", "Healthy batch"],
                ["poison", "1 trace from 1970"],
              ] as const
            ).map(([value, label]) => (
              <TabButton
                key={value}
                active={batch === value}
                aria-pressed={batch === value}
                onClick={() => setBatch(value)}
              >
                {label}
              </TabButton>
            ))}
          </div>

          <div aria-hidden="true">
            {/* Traces in the batch */}
            <div className="relative h-4">
              <span
                className={cn(
                  "absolute top-1 size-2 rounded-full border border-line-cta bg-surface-bg transition-opacity duration-300 motion-reduce:transition-none",
                  poison ? "opacity-100" : "opacity-0",
                )}
                style={{ left: "1px" }}
              />
              <div
                className="absolute top-1 flex justify-around"
                style={{
                  left: `${(HEALTHY_FROM / GRANULES) * 100}%`,
                  right: 0,
                }}
              >
                {Array.from({ length: 5 }, (_, i) => (
                  <span
                    key={i}
                    className="size-2 rounded-full bg-text-tertiary"
                  />
                ))}
              </div>
            </div>

            {/* Pruning bracket */}
            <div className="relative h-3">
              <div
                className="absolute bottom-0 h-2 border-l border-r border-t border-line-cta transition-[left] duration-700 ease-out motion-reduce:transition-none"
                style={{
                  left: poison ? "0%" : `${(HEALTHY_FROM / GRANULES) * 100}%`,
                  right: 0,
                }}
              />
            </div>

            {/* Granules */}
            <div className="mt-1 flex gap-px">
              {Array.from({ length: GRANULES }, (_, i) => {
                const read = poison || i >= HEALTHY_FROM;
                return (
                  <div
                    key={i}
                    className={cn(
                      "h-6 flex-1 border transition-colors duration-200 motion-reduce:transition-none",
                      read
                        ? "border-line-cta bg-surface-cta-primary"
                        : "border-line-structure bg-surface-1",
                      i === 1 && "mr-2",
                    )}
                    style={{
                      transitionDelay: poison
                        ? `${(GRANULES - 1 - i) * 20}ms`
                        : "0ms",
                    }}
                  />
                );
              })}
            </div>
            <div className="mt-1 flex justify-between font-mono text-[10px] text-text-tertiary">
              <span>1970</span>
              <span>Today</span>
            </div>
          </div>

          <p
            className="mt-3 text-[11px] leading-snug text-text-secondary"
            aria-live="polite"
          >
            {poison
              ? "The pruning bracket, min(start_time) to max(start_time), reached back to 1970. ClickHouse scanned the full project history and all ~100 healthy traces in the batch timed out."
              : "Tight project_id and start_time bounds: ClickHouse reads only a few recent granules."}
          </p>
        </div>

        <p className="text-[11px] leading-snug text-text-tertiary @min-[640px]:col-span-2">
          1970 start times explained roughly 97% of ClickHouse timeouts in one
          region and two-thirds in the other. Traces older than one year are now
          excluded, and each project in a batch gets its own time window.
        </p>
      </div>
    </figure>
  );
}

function Swatch({ className }: { className: string }) {
  return <span className={cn("inline-block h-2.5 w-4 border", className)} />;
}

function Bar({
  share,
  value,
  muted,
}: {
  share: number;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="mb-0.5 flex items-center gap-1.5">
      <div
        className={cn(
          "h-3 border",
          muted
            ? "border-line-structure bg-surface-2"
            : "border-line-cta bg-surface-cta-primary",
        )}
        // Leave room for the value label; keep tiny shares visible.
        style={{ width: `max(2px, calc((100% - 4.5rem) * ${share}))` }}
      />
      <span className="whitespace-nowrap font-mono text-[10px] text-text-secondary">
        {value}
      </span>
    </div>
  );
}
