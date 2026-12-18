"use client";

import { useState } from "react";
import { TabButton } from "@/components/ui/tab-button";
import { cn } from "@/lib/utils";
import { VerticalArrow } from "./diagram-primitives";
import styles from "./diagram-fit.module.css";

// Keep labels in sync with renderTopicsTranscriptDedupDiagram in
// lib/markdown-component-renderers.js.
const ROWS = [
  { step: "Step 1", repeated: [], added: "Prompt" },
  { step: "Step 2", repeated: ["Prompt"], added: "Tool call" },
  { step: "Step 3", repeated: ["Prompt", "Tool call"], added: "Assistant" },
  {
    step: "Step 4",
    repeated: ["Prompt", "Tool call", "Assistant"],
    added: "Tool call",
  },
  { step: "Step 30", repeated: ["Steps 1 to 29, resent"], added: "Assistant" },
];

// One part per step: part n is what step n added.
const TRANSCRIPT = [
  { n: "1", part: "User prompt" },
  { n: "2", part: "Tool call + result" },
  { n: "3", part: "Assistant" },
  { n: "4", part: "Tool call + result" },
  { n: "5 to 29", part: "One new part each" },
  { n: "30", part: "Assistant" },
];

const CONSUMERS = ["Topics", "Trace View", "Sessions", "Evals"];

type Mode = "raw" | "dedup";

const ariaLabel =
  "Raw observations versus the deduplicated transcript. In a trace with 30 LLM generations, each step resends every earlier message plus one new part, totaling 472,000 tokens of raw JSON. Deduplicated at the message-part level, the canonical transcript keeps each part once: 55,000 tokens, 88% less. It is stored once in S3 and read by Topics, Trace View, Sessions and Evals.";

export function TopicsTranscriptDedupDiagram() {
  const [mode, setMode] = useState<Mode>("raw");

  const raw = <RawPanel mode={mode} />;
  const transcript = <TranscriptPanel />;

  return (
    <figure
      className={`not-prose my-8 leading-snug ${styles.figure}`}
      aria-label={ariaLabel}
    >
      <div className="border border-line-structure bg-surface-1 px-5 py-5 text-left">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-text-primary">
            One agent trace, 30 LLM generations
          </span>
          <div
            role="group"
            aria-label="View"
            className="flex motion-reduce:hidden"
          >
            {(
              [
                ["raw", "Raw observations"],
                ["dedup", "Deduplicated transcript"],
              ] as const
            ).map(([value, label]) => (
              <TabButton
                key={value}
                active={mode === value}
                aria-pressed={mode === value}
                onClick={() => setMode(value)}
              >
                {label}
              </TabButton>
            ))}
          </div>
        </div>

        <div
          className={`${styles.desktop} grid grid-cols-[3fr_2fr] gap-5`}
          aria-hidden="true"
        >
          {raw}
          {transcript}
        </div>

        <div className={`${styles.mobile} space-y-2`} aria-hidden="true">
          {raw}
          <div className="flex justify-center">
            <div className="h-5">
              <VerticalArrow />
            </div>
          </div>
          {transcript}
        </div>
      </div>
    </figure>
  );
}

function RawPanel({ mode }: { mode: Mode }) {
  const dedup = mode === "dedup";
  return (
    <div className="min-w-0 border border-line-structure bg-surface-bg p-3">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="text-[11px] font-medium text-text-primary">
          {dedup ? "Each part once" : "Raw observations"}
        </span>
        <span className="font-mono text-[10px] text-text-tertiary">
          {dedup ? "55,000 tokens" : "472,000 tokens raw JSON"}
        </span>
      </div>

      <div className="space-y-1.5">
        {ROWS.map((row, i) => (
          <div key={row.step}>
            {i === ROWS.length - 1 && (
              <div className="mb-1.5 pl-14 font-mono text-[10px] text-text-tertiary">
                Steps 5 to 29
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="w-12 shrink-0 font-mono text-[10px] text-text-tertiary">
                {row.step}
              </span>
              <div className="flex min-w-0 flex-1">
                <div
                  className={cn(
                    "flex overflow-hidden transition-[width,opacity] duration-700 ease-in-out motion-reduce:transition-none",
                    dedup ? "opacity-0" : "opacity-100",
                  )}
                  style={{
                    width: dedup ? "0%" : `${(i === 4 ? 3 : i) * 25}%`,
                  }}
                >
                  {row.repeated.map((part, j) => (
                    <PartBlock key={j} repeated>
                      {part}
                    </PartBlock>
                  ))}
                </div>
                <div className="w-1/4 shrink-0">
                  <PartBlock>{row.added}</PartBlock>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-text-tertiary">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 border border-dashed border-line-cta/50" />
          Repeated across observations
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-4 border border-line-cta bg-surface-cta-primary" />
          New in this step
        </span>
      </div>
    </div>
  );
}

function PartBlock({
  repeated,
  children,
}: {
  repeated?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex h-7 min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap px-1.5 text-[10px]",
        repeated
          ? "-ml-px border border-dashed border-line-cta/50 text-text-tertiary first:ml-0"
          : "border border-line-cta bg-surface-cta-primary font-medium text-text-primary",
      )}
    >
      <span className="truncate">{children}</span>
    </div>
  );
}

function TranscriptPanel() {
  return (
    <div className="flex min-w-0 flex-col">
      <div className="border border-line-cta bg-surface-bg p-3">
        <div className="mb-3 text-[11px] font-medium text-text-primary">
          Canonical transcript, stored once in S3
        </div>
        <ol className="space-y-1">
          {TRANSCRIPT.map(({ n, part }) => (
            <li
              key={n}
              className={cn(
                "flex items-center gap-2 px-2 py-1 text-[10px]",
                n.includes(" ")
                  ? "border border-dashed border-line-structure text-text-tertiary"
                  : "border border-line-structure text-text-secondary",
              )}
            >
              <span className="shrink-0 font-mono text-text-tertiary">{n}</span>
              {part}
            </li>
          ))}
        </ol>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="font-mono text-[10px] text-text-tertiary">
            55,000 tokens
          </span>
          <span className="bg-surface-cta-primary px-1 font-mono text-[10px] font-medium text-text-primary">
            -88%
          </span>
        </div>
      </div>
      <div className="flex justify-center">
        <div className="h-5">
          <VerticalArrow />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {CONSUMERS.map((name) => (
          <span
            key={name}
            className="border border-line-structure bg-surface-bg px-2 py-1 text-center text-[10px] text-text-secondary"
          >
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
