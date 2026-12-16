"use client";

import { ChevronRight } from "lucide-react";
import {
  formatCostExact,
  formatNumber,
  formatSeconds,
  type TraceNode,
} from "./model";
import { cn, TypeIcon } from "./ui";

const EMPHASIS_SHARE = 0.75;

type Row = { node: TraceNode; ancestorsHaveNext: boolean[]; isLast: boolean };

function visibleRows(root: TraceNode, collapsed: Set<string>) {
  const rows: Row[] = [];
  const visit = (
    node: TraceNode,
    ancestorsHaveNext: boolean[],
    isLast: boolean,
  ) => {
    rows.push({ node, ancestorsHaveNext, isLast });
    if (collapsed.has(node.id)) return;
    node.children.forEach((child, index) =>
      visit(
        child,
        node === root ? [] : [...ancestorsHaveNext, !isLast],
        index === node.children.length - 1,
      ),
    );
  };
  visit(root, [], true);
  return rows;
}

export function TraceTree({
  root,
  selectedId,
  onSelect,
  collapsed,
  onToggle,
  query,
}: {
  root: TraceNode;
  selectedId: string;
  onSelect: (id: string) => void;
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  query: string;
}) {
  const traceDuration = root.endMs - root.startMs;
  const traceCost = root.subtreeCost ?? 0;
  const needle = query.trim().toLowerCase();
  const rows = visibleRows(root, needle ? new Set() : collapsed).filter(
    (row) => !needle || row.node.name.toLowerCase().includes(needle),
  );

  return (
    <div className="scrollbar-visible h-full overflow-y-auto">
      <div role="tree" aria-label="Trace tree" className="pt-2 pb-2">
        {rows.map(({ node, ancestorsHaveNext, isLast }) => {
          const selected = node.id === selectedId;
          const depth = node.depth;
          const hasChildren = node.children.length > 0;
          const expanded = hasChildren && !collapsed.has(node.id);
          const durationMs = node.endMs - node.startMs;
          const isWholeTrace =
            node.kind === "trace" ||
            (root.children.length === 1 && root.children[0] === node);
          const emphasizeDuration =
            node.kind !== "trace" &&
            traceDuration > 0 &&
            durationMs / traceDuration >= EMPHASIS_SHARE;
          const cost = node.cost ?? 0;
          const emphasizeCost =
            !isWholeTrace &&
            traceCost > 0 &&
            cost / traceCost >= EMPHASIS_SHARE;
          const tokens = cost ? 0 : (node.tokens ?? 0);
          return (
            <div
              key={node.id}
              role="treeitem"
              aria-selected={selected}
              aria-expanded={hasChildren ? expanded : undefined}
              aria-level={depth + 1}
              onClick={() => onSelect(node.id)}
              className={cn(
                "group relative flex w-full cursor-pointer px-0 py-0",
                selected
                  ? "bg-muted text-foreground"
                  : "hover:bg-accent dark:text-muted-foreground",
              )}
            >
              <div className="flex w-full min-w-0 pl-2">
                {depth > 0 ? (
                  <>
                    <div className="flex shrink-0">
                      {ancestorsHaveNext.map((hasNext, index) => (
                        <div key={index} className="relative w-5">
                          {hasNext ? (
                            <div className="bg-border-contrast absolute top-0 bottom-0 left-3 w-px" />
                          ) : null}
                        </div>
                      ))}
                    </div>
                    <div className="relative w-5 shrink-0">
                      {!isLast ? (
                        <div className="bg-border-contrast absolute top-0 bottom-0 left-3 w-px" />
                      ) : null}
                      <div className="border-border-contrast absolute top-0 left-3 z-20 h-3.5 w-3 rounded-bl-md border-b border-l mask-r-from-40%" />
                    </div>
                  </>
                ) : null}
                <div className="relative flex w-6 shrink-0 flex-col py-1.5">
                  <div className="relative z-10 flex h-4 items-center justify-center">
                    <TypeIcon type={node.type} />
                  </div>
                  {expanded && !needle ? (
                    <div className="bg-border-contrast absolute top-5.5 bottom-0 left-1/2 w-px mask-t-from-[calc(100%-var(--spacing)*2)]" />
                  ) : null}
                </div>
                <div className="flex min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(node.id);
                    }}
                    className="peer relative flex min-w-0 flex-1 items-start gap-2 rounded-md py-1 pr-2 pl-1 text-left"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex min-w-0 items-center gap-2 overflow-hidden">
                        <span
                          className="min-w-0 shrink truncate text-sm"
                          title={node.name}
                        >
                          {node.name}
                        </span>
                        {node.kind !== "trace" && node.level !== "DEFAULT" ? (
                          <div className="flex items-center gap-x-2">
                            <span className="bg-foreground/5 text-foreground-secondary dark:bg-foreground/10 inline-flex h-5.25 shrink-0 items-center rounded-sm border border-transparent px-2 font-mono text-xs leading-none font-normal">
                              {node.level.charAt(0) +
                                node.level.slice(1).toLowerCase()}
                            </span>
                          </div>
                        ) : null}
                      </div>
                      {durationMs > 0 || cost || tokens ? (
                        <div className="flex min-w-0 flex-wrap items-center gap-x-3 font-mono">
                          {durationMs > 0 ? (
                            <span
                              title={
                                node.kind === "trace"
                                  ? "Total trace duration"
                                  : "Own span duration"
                              }
                              className={cn(
                                "text-xs",
                                emphasizeDuration
                                  ? "text-foreground"
                                  : "text-muted-foreground",
                              )}
                            >
                              {formatSeconds(durationMs)}
                            </span>
                          ) : null}
                          {node.kind !== "trace" && tokens ? (
                            <span
                              title="Total tokens"
                              className="text-muted-foreground text-xs"
                            >
                              {formatNumber(tokens)} tokens
                            </span>
                          ) : null}
                          {node.kind !== "trace" && cost ? (
                            <span
                              className={cn(
                                "text-xs",
                                emphasizeCost
                                  ? "text-foreground"
                                  : "text-muted-foreground",
                              )}
                            >
                              {formatCostExact(cost)}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </button>
                </div>
                <div className="flex w-7 shrink-0 items-start justify-end py-0.5 pr-1">
                  {hasChildren && !needle ? (
                    <button
                      type="button"
                      aria-label={
                        expanded ? "Collapse branch" : "Expand branch"
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggle(node.id);
                      }}
                      className="text-muted-foreground hover:text-foreground hover:bg-primary/10 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-sm whitespace-nowrap transition-colors"
                    >
                      <span
                        className={cn(
                          "inline-block h-4 w-4 transform transition-transform duration-200 ease-in-out",
                          expanded && "rotate-90",
                        )}
                      >
                        <ChevronRight
                          aria-hidden="true"
                          width={16}
                          height={16}
                          strokeWidth={2}
                        />
                      </span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
