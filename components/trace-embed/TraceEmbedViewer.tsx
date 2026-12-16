"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { TraceEmbedData } from "@/lib/trace-embed/public-trace";
import { Chip, ObservationDetail, SegmentedControl } from "./ObservationDetail";
import { TraceTimelineView } from "./TraceTimelineView";
import { TraceTreeView } from "./TraceTreeView";
import { TypeIcon } from "./type-styles";
import {
  buildTraceTree,
  findNode,
  flattenTree,
  formatCost,
  formatLatency,
  formatScoreValue,
  formatTokens,
} from "./utils";

type View = "tree" | "timeline";

export function TraceEmbedViewer({
  data,
  url,
  source,
}: {
  data: TraceEmbedData;
  url: string;
  source: "live" | "snapshot";
}) {
  const [view, setView] = useState<View>("tree");
  const [showDebug, setShowDebug] = useState(false);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState(data.id);

  const root = useMemo(
    () => buildTraceTree(data, showDebug),
    [data, showDebug],
  );
  const rows = useMemo(() => flattenTree(root, collapsed), [root, collapsed]);
  const selected = findNode(root, selectedId) ?? root;
  const hiddenCount = data.observations.filter(
    (o) => o.level === "DEBUG",
  ).length;
  const traceScores = data.scores.filter((s) => !s.observationId);

  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const viewProps = {
    rows,
    selectedId: selected.id,
    collapsed,
    onSelect: setSelectedId,
    onToggle: toggle,
  };

  return (
    <div
      data-trace-embed={data.id}
      data-trace-source={source}
      className="not-prose @container my-8 overflow-hidden rounded-lg border border-line-structure bg-card font-sans text-text-primary"
    >
      <div className="flex flex-col gap-2 border-b border-line-structure px-3 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <TypeIcon type="TRACE" className="size-4" />
            <span className="shrink-0 text-sm font-medium">{data.name}</span>
            <span
              className="hidden truncate font-mono text-[11px] text-text-tertiary @lg:inline"
              title={data.id}
            >
              {data.id}
            </span>
          </div>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex shrink-0 items-center gap-0.5 text-xs text-text-tertiary no-underline transition-colors hover:text-text-primary"
          >
            Open in Langfuse
            <ArrowUpRight aria-hidden className="size-3" />
          </a>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip title="Latency">
            {formatLatency(root.endMs - root.startMs)}
          </Chip>
          {root.subtreeCost !== null && (
            <Chip title="Total cost">{formatCost(root.subtreeCost)}</Chip>
          )}
          {root.tokens && (
            <Chip title="Total tokens">{formatTokens(root.tokens)}</Chip>
          )}
          {traceScores.map((score) => (
            <Chip
              key={score.id}
              title={score.comment ?? undefined}
              className="bg-surface-1"
            >
              {score.name}: {formatScoreValue(score)}
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid @4xl:h-[36rem] @4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="flex h-72 min-h-0 flex-col border-b border-line-structure @4xl:h-auto @4xl:border-b-0 @4xl:border-r">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line-structure px-3 py-1.5">
            <SegmentedControl
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: "tree", label: "Tree" },
                { value: "timeline", label: "Timeline" },
              ]}
            />
            {hiddenCount > 0 && (
              <p className="m-0 text-[11px] text-text-tertiary">
                {showDebug
                  ? "Showing all observations. "
                  : `${hiddenCount} hidden observations below DEFAULT level. `}
                <button
                  type="button"
                  onClick={() => setShowDebug(!showDebug)}
                  className="text-text-secondary underline underline-offset-2 hover:text-text-primary"
                >
                  {showDebug ? "Hide DEBUG" : "Show all"}
                </button>
              </p>
            )}
          </div>
          <div className="@container min-h-0 flex-1 overflow-auto">
            {view === "tree" ? (
              <TraceTreeView {...viewProps} />
            ) : (
              <TraceTimelineView root={root} {...viewProps} />
            )}
          </div>
        </div>
        <div className="flex h-96 min-h-0 flex-col @4xl:h-auto">
          <ObservationDetail node={selected} data={data} />
        </div>
      </div>
    </div>
  );
}
