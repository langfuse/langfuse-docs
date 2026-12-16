"use client";

import {
  ArrowUpRight,
  ChevronDown,
  EllipsisVertical,
  MessageCircleMore,
  MessageSquare,
  Plus,
  SquarePen,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { TraceEmbedData } from "@/lib/trace-embed/public-trace";
import {
  formatCostExact,
  formatCostShort,
  formatNumber,
  formatScoreValue,
  formatSeconds,
  formatTimestamp,
  typeLabel,
  type TraceNode,
} from "./model";
import {
  IOPreview,
  RawSection,
  ValueSection,
  type ViewMode,
} from "./IOPreview";
import { LogView } from "./LogView";
import { ScoresTable } from "./ScoresTable";
import {
  ActionButton,
  Chip,
  Icon,
  InsetTabs,
  Metric,
  MetricRow,
  Switch,
  TypeTile,
  UnderlineTabs,
  cn,
} from "./ui";

export type DetailTab = "preview" | "metadata" | "scores" | "log";

const TABS: { value: DetailTab; label: string }[] = [
  { value: "preview", label: "Preview" },
  { value: "metadata", label: "Metadata" },
  { value: "scores", label: "Scores" },
  { value: "log", label: "Log view" },
];

export function EntityTitle({
  type,
  title,
  actions,
}: {
  type: string;
  title: string;
  actions: ReactNode;
}) {
  return (
    <div className="flex min-h-10 shrink-0 flex-row flex-nowrap items-center justify-between gap-2 overflow-hidden pt-3 pr-4 pb-1.5 pl-4">
      <div className="flex min-w-0 items-center gap-2">
        <TypeTile type={type} label={typeLabel(type)} />
        <h2
          className="text-primary min-w-0 truncate pt-px pb-0.75 text-lg leading-6 font-bold"
          title={title}
        >
          {title}
        </h2>
      </div>
      <div className="flex shrink-0 flex-row items-center gap-1">{actions}</div>
    </div>
  );
}

export function ScoreChip({
  name,
  value,
  comment,
}: {
  name: string;
  value: string;
  comment?: string | null;
}) {
  return (
    <Chip
      title={comment ? `${name}: ${value}\n\n${comment}` : `${name}: ${value}`}
    >
      <span className="text-muted-foreground flex min-w-0 flex-1 font-mono">
        <span className="truncate py-0.5">{name}</span>
        <span className="py-0.5">:</span>
      </span>
      <span className="text-foreground flex min-w-0 items-center gap-1 font-mono text-nowrap">
        <span className="truncate py-0.5">{value}</span>
        {comment ? (
          <Icon icon={MessageCircleMore} size="sm" className="mb-0.25" />
        ) : null}
      </span>
    </Chip>
  );
}

function tokenTitle(node: TraceNode) {
  const usage = node.observation?.usage;
  if (!usage) return `${formatNumber(node.subtreeTokens ?? 0)} tokens`;
  return `Input: ${formatNumber(usage.input)}\nOutput: ${formatNumber(usage.output)}\nTotal: ${formatNumber(usage.total)}`;
}

/** The metrics of the selected trace or observation, as in the app's header. */
export function detailMetrics(
  node: TraceNode,
  scores: TraceEmbedData["scores"],
) {
  const o = node.observation;
  const timestamp = formatTimestamp(node.startMs);
  const items: { key: string; node: ReactNode }[] = [
    {
      key: "timestamp",
      node: <Metric title={timestamp.title}>{timestamp.text}</Metric>,
    },
  ];
  if (o) {
    items.push({
      key: "latency",
      node: (
        <Metric title={formatSeconds(node.endMs - node.startMs)}>
          {formatSeconds(node.endMs - node.startMs)}
        </Metric>
      ),
    });
    if (o.completionStartTime) {
      const ttft = new Date(o.completionStartTime).getTime() - node.startMs;
      items.push({
        key: "ttft",
        node: (
          <Metric title="Time to first token">
            ttft: {formatSeconds(ttft)}
          </Metric>
        ),
      });
    }
  }
  const cost = o ? node.cost : node.subtreeCost;
  if (cost !== null) {
    items.push({
      key: "cost",
      node: (
        <Metric dotted title={`exact ${formatCostExact(cost)}`}>
          {formatCostShort(cost)}
        </Metric>
      ),
    });
  }
  const tokens = o ? node.tokens : node.subtreeTokens;
  if (tokens !== null) {
    items.push({
      key: "tokens",
      node: (
        <Metric dotted title={tokenTitle(node)}>
          {formatNumber(tokens)} tokens
        </Metric>
      ),
    });
  }
  if (o?.model) {
    items.push({
      key: "model",
      node: (
        <Metric
          title={o.model}
          trailing={<Icon icon={ArrowUpRight} size="sm" className="-ml-0.5" />}
        >
          {o.model}
        </Metric>
      ),
    });
  }
  for (const score of scores) {
    items.push({
      key: `score-${score.id}`,
      node: <ScoreChip name={score.name} value={formatScoreValue(score)} />,
    });
  }
  return items;
}

function metadataSections(data: TraceEmbedData, node: TraceNode) {
  const o = node.observation;
  const compact = (entries: [string, unknown][]) =>
    Object.fromEntries(
      entries.filter(([, v]) => v !== null && v !== undefined && v !== ""),
    );
  const base = o
    ? compact([
        ["model", o.model],
        ["environment", o.environment],
        ["version", o.version],
        ["statusMessage", o.statusMessage],
      ])
    : compact([
        ["environment", data.environment],
        ["userId", data.userId],
        ["sessionId", data.sessionId],
        ["release", data.release],
        ["version", data.version],
        ["tags", data.tags.length ? data.tags : null],
      ]);
  const custom = o ? o.metadata : data.metadata;
  return [
    { title: "Metadata", value: base },
    ...(o?.modelParameters && Object.keys(o.modelParameters).length
      ? [{ title: "Model Parameters", value: o.modelParameters }]
      : []),
    { title: "Custom Metadata", value: custom },
  ].filter(
    (section) =>
      section.value &&
      typeof section.value === "object" &&
      Object.keys(section.value as object).length > 0,
  );
}

export function ObservationDetail({
  data,
  node,
  root,
  compact = false,
}: {
  data: TraceEmbedData;
  node: TraceNode;
  root: TraceNode;
  compact?: boolean;
}) {
  const [tab, setTab] = useState<DetailTab>("preview");
  const [mode, setMode] = useState<ViewMode>("formatted");
  const [optimized, setOptimized] = useState(false);
  const isTrace = node.kind === "trace";
  const scores = data.scores.filter((s) =>
    isTrace ? s.observationId === null : s.observationId === node.id,
  );
  const input = node.observation ? node.observation.input : data.input;
  const output = node.observation ? node.observation.output : data.output;

  const actions = compact ? (
    <ActionButton icon={EllipsisVertical} label="More actions" />
  ) : (
    <>
      <ActionButton icon={Plus} label="Add to" showLabel />
      <ActionButton icon={SquarePen} label="Annotate" showLabel />
      <ActionButton icon={MessageSquare} label="Comment" showLabel />
      <ActionButton icon={EllipsisVertical} label="More actions" />
    </>
  );

  const showModeToggle = tab === "preview" || tab === "metadata";

  return (
    <div className="@container/detail bg-surface-sunken flex h-full flex-col overflow-hidden [--surface-context:hsl(var(--surface-sunken))]">
      <header className="shrink-0 border-b" aria-label="Entity details">
        <EntityTitle type={node.type} title={node.name} actions={actions} />
        <MetricRow items={detailMetrics(node, isTrace ? [] : scores)} />
      </header>
      <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden">
        <div className="flex h-9 shrink-0 items-center border-b">
          <div
            className={cn(
              "flex h-full min-w-0 flex-1",
              compact && "items-center pl-4",
            )}
          >
            {compact ? (
              <label className="border-input relative flex h-8 w-full items-center rounded-md border text-sm">
                <span className="sr-only">Detail views</span>
                <select
                  value={tab}
                  onChange={(event) => setTab(event.target.value as DetailTab)}
                  className="h-full w-full min-w-0 appearance-none truncate rounded-md bg-transparent py-1 pr-6 pl-3 text-left outline-hidden"
                >
                  {TABS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <Icon
                  icon={ChevronDown}
                  className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 opacity-50"
                />
              </label>
            ) : (
              <UnderlineTabs
                label="Detail views"
                value={tab}
                onChange={setTab}
                options={TABS}
              />
            )}
          </div>
          {showModeToggle ? (
            <div className="flex shrink-0 items-center">
              {mode === "raw" && !compact ? (
                <label className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <Switch
                    checked={optimized}
                    onChange={setOptimized}
                    label="Optimized"
                  />
                  Optimized
                </label>
              ) : null}
              <div className="h-fit shrink-0 py-0.5 pr-4 pl-2">
                <InsetTabs
                  label="View mode"
                  size="sm"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: "formatted", label: "Formatted" },
                    { value: "raw", label: "Raw" },
                  ]}
                />
              </div>
            </div>
          ) : null}
        </div>
        {tab === "scores" ? (
          <ScoresTable scores={scores} />
        ) : tab === "log" ? (
          <LogView
            root={root}
            traceInput={data.input}
            traceOutput={data.output}
          />
        ) : (
          <div className="scrollbar-visible flex min-h-0 w-full flex-1 flex-col overflow-auto px-4 pb-4 [&_.io-message-header]:bg-surface [&_.io-message-header]:sticky [&_.io-message-header]:top-0 [&_.io-message-header]:z-10">
            <div className="space-y-2 pt-3">
              {tab === "preview" ? (
                <IOPreview input={input} output={output} mode={mode} />
              ) : (
                metadataSections(data, node).map((section) =>
                  mode === "raw" ? (
                    <RawSection
                      key={section.title}
                      title={section.title}
                      value={section.value}
                    />
                  ) : (
                    <ValueSection
                      key={section.title}
                      title={section.title}
                      value={section.value}
                    />
                  ),
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
