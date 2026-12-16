"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  TraceEmbedData,
  TraceEmbedScore,
} from "@/lib/trace-embed/public-trace";
import { JsonValue, RawJson } from "./JsonValue";
import { TypeIcon } from "./type-styles";
import {
  asChatMessages,
  formatCost,
  formatLatency,
  formatNumber,
  formatScoreValue,
  formatTimestamp,
  formatTokens,
  isEmptyValue,
  typeLabel,
  type TraceNode,
} from "./utils";

type Tab = "preview" | "metadata" | "scores";

export function Chip({
  children,
  title,
  className,
}: {
  children: ReactNode;
  title?: string;
  className?: string;
}) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex max-w-full items-center truncate rounded border border-line-structure px-1.5 py-px font-mono text-[11px] leading-4 text-text-secondary",
        className,
      )}
    >
      {children}
    </span>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-fit items-center gap-1 text-xs font-medium text-text-primary"
      >
        {title}
        <ChevronDown
          aria-hidden
          className={cn(
            "size-3 text-text-tertiary transition-transform",
            !open && "-rotate-90",
          )}
        />
      </button>
      {open && (
        <div className="min-w-0 rounded-md bg-surface-1 px-3 py-2">
          {children}
        </div>
      )}
    </section>
  );
}

const roleTitle = (role: string) =>
  role.charAt(0).toUpperCase() + role.slice(1);

function Preview({
  input,
  output,
  raw,
}: {
  input: unknown;
  output: unknown;
  raw: boolean;
}) {
  if (raw) {
    return (
      <>
        <Section title="Input">
          <RawJson value={input} />
        </Section>
        <Section title="Output">
          <RawJson value={output} />
        </Section>
      </>
    );
  }
  const inputMessages = asChatMessages(input);
  const outputMessages = asChatMessages(output);
  if (inputMessages && outputMessages) {
    return (
      <>
        {[...inputMessages, ...outputMessages].map((message, i) => (
          <Section key={i} title={roleTitle(message.role)}>
            <JsonValue value={message.content} />
          </Section>
        ))}
      </>
    );
  }
  return (
    <>
      <Section title="Input">
        <JsonValue value={input} />
      </Section>
      <Section title="Output">
        <JsonValue value={output} />
      </Section>
    </>
  );
}

function KeyValues({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(5rem,35%)_minmax(0,1fr)] gap-x-3 gap-y-0.5 font-mono text-xs leading-5">
      {rows.map(([key, value]) => (
        <div key={key} className="contents">
          <dt className="break-all pl-3.5 text-text-tertiary">{key}</dt>
          <dd className="m-0 min-w-0 break-words text-text-primary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Metadata({ node, data }: { node: TraceNode; data: TraceEmbedData }) {
  const o = node.observation;
  const general: [string, ReactNode][] = o
    ? [
        ["id", o.id],
        ["type", typeLabel(o.type)],
        ["level", o.level],
        ...(o.model ? [["model", o.model] as [string, ReactNode]] : []),
        ...(data.environment
          ? [["environment", data.environment] as [string, ReactNode]]
          : []),
        ...(o.statusMessage
          ? [["status message", o.statusMessage] as [string, ReactNode]]
          : []),
      ]
    : [
        ["id", data.id],
        ...(data.environment
          ? [["environment", data.environment] as [string, ReactNode]]
          : []),
        ...(data.tags.length
          ? [["tags", data.tags.join(", ")] as [string, ReactNode]]
          : []),
      ];
  const custom = o ? o.metadata : data.metadata;
  return (
    <>
      <Section title="Metadata">
        <KeyValues rows={general} />
      </Section>
      {o?.modelParameters && !isEmptyValue(o.modelParameters) && (
        <Section title="Model parameters">
          <JsonValue value={o.modelParameters} />
        </Section>
      )}
      <Section title="Custom metadata">
        {isEmptyValue(custom) ? (
          <p className="text-xs text-text-tertiary">No custom metadata</p>
        ) : (
          <JsonValue value={custom} />
        )}
      </Section>
    </>
  );
}

function Scores({
  scores,
  emptyText,
}: {
  scores: TraceEmbedScore[];
  emptyText: string;
}) {
  if (!scores.length) {
    return <p className="text-xs text-text-tertiary">{emptyText}</p>;
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {scores.map((score) => (
        <li
          key={score.id}
          className="flex flex-col gap-1 rounded-md bg-surface-1 px-3 py-2"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-text-primary">
              {score.name}
            </span>
            <Chip>{formatScoreValue(score)}</Chip>
            {score.source && (
              <span className="text-[11px] text-text-tertiary">
                {score.source === "EVAL" ? "LLM-as-a-judge" : score.source}
              </span>
            )}
          </div>
          {score.comment && (
            <p className="m-0 text-xs leading-5 text-text-secondary">
              {score.comment}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ObservationDetail({
  node,
  data,
}: {
  node: TraceNode;
  data: TraceEmbedData;
}) {
  const [tab, setTab] = useState<Tab>("preview");
  const [raw, setRaw] = useState(false);
  const o = node.observation;
  const scores = data.scores.filter((s) =>
    o ? s.observationId === o.id : !s.observationId,
  );
  const cost = o ? (o.cost?.total ?? null) : node.subtreeCost;
  const costTitle =
    o?.cost && o.cost.input !== null && o.cost.output !== null
      ? `Input ${formatCost(o.cost.input)}, output ${formatCost(o.cost.output)}`
      : undefined;
  const tokensTitle = o?.usage
    ? `Input ${formatNumber(o.usage.input)}, output ${formatNumber(o.usage.output)}`
    : undefined;
  const tabs: { id: Tab; label: string }[] = [
    { id: "preview", label: "Preview" },
    { id: "metadata", label: "Metadata" },
    {
      id: "scores",
      label: scores.length ? `Scores (${scores.length})` : "Scores",
    },
  ];
  const panelId = `trace-embed-panel-${data.id}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-1.5 border-b border-line-structure px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <TypeIcon type={node.type} className="size-4" />
          <h3
            className="m-0 truncate font-sans text-sm font-medium text-text-primary"
            title={node.name}
          >
            {node.name}
          </h3>
          <span className="shrink-0 text-[11px] text-text-tertiary">
            {typeLabel(node.type)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip title="Start time">{formatTimestamp(node.startMs)}</Chip>
          <Chip title="Latency">
            {formatLatency(node.endMs - node.startMs)}
          </Chip>
          {cost !== null && <Chip title={costTitle}>{formatCost(cost)}</Chip>}
          {node.tokens && (
            <Chip title={tokensTitle}>{formatTokens(node.tokens)}</Chip>
          )}
          {o?.model && <Chip>{o.model}</Chip>}
          {node.level !== "DEFAULT" && <Chip>{node.level}</Chip>}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-b border-line-structure px-3">
        <div role="tablist" aria-label="Details" className="flex gap-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls={panelId}
              onClick={() => setTab(t.id)}
              className={cn(
                "-mb-px border-b-2 py-2 text-xs transition-colors",
                tab === t.id
                  ? "border-text-primary font-medium text-text-primary"
                  : "border-transparent text-text-tertiary hover:text-text-primary",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab === "preview" && (
          <SegmentedControl
            label="Value format"
            value={raw ? "json" : "formatted"}
            onChange={(v) => setRaw(v === "json")}
            options={[
              { value: "formatted", label: "Formatted" },
              { value: "json", label: "JSON" },
            ]}
          />
        )}
      </div>
      <div
        id={panelId}
        role="tabpanel"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3"
      >
        {tab === "preview" && (
          <Preview
            input={o ? o.input : data.input}
            output={o ? o.output : data.output}
            raw={raw}
          />
        )}
        {tab === "metadata" && <Metadata node={node} data={data} />}
        {tab === "scores" && (
          <Scores
            scores={scores}
            emptyText={
              o && data.scores.some((s) => !s.observationId)
                ? `No scores on this observation. Select ${data.name || "the trace"} at the top of the tree to see the trace's scores.`
                : "No scores"
            }
          />
        )}
      </div>
    </div>
  );
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex shrink-0 rounded-md bg-surface-1 p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded px-2 py-0.5 text-[11px] transition-colors",
            value === option.value
              ? "bg-card font-medium text-text-primary shadow-sm"
              : "text-text-tertiary hover:text-text-primary",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
