"use client";

import {
  ChevronDown,
  ChevronRight,
  Copy,
  FoldVertical,
  IndentIncrease,
  Search,
  Timer,
  UnfoldVertical,
} from "lucide-react";
import { useMemo, useState } from "react";
import { flattenTree, type TraceNode } from "./model";
import { IOPreview } from "./IOPreview";
import { Icon, TypeTile, cn } from "./ui";

function formatRelativeTime(ms: number, showMs: boolean): string {
  if (ms < 0) return "-" + formatRelativeTime(-ms, showMs);
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const milliseconds = Math.round(ms % 1000);
  const base = `${minutes}:${seconds.toString().padStart(2, "0")}`;
  return showMs ? `${base}.${milliseconds.toString().padStart(3, "0")}` : base;
}

function formatLogDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "-";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  const totalSeconds = Math.floor(ms / 1000);
  return `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60).toString().padStart(2, "0")}`;
}

const toolbarButton =
  "inline-flex h-7 w-7 items-center justify-center rounded-md text-sm whitespace-nowrap transition-colors";

/** The app's log view: every observation as one expandable row. */
export function LogView({
  root,
  traceInput,
  traceOutput,
}: {
  root: TraceNode;
  traceInput: unknown;
  traceOutput: unknown;
}) {
  const [query, setQuery] = useState("");
  const [indent, setIndent] = useState(false);
  const [showMs, setShowMs] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const items = useMemo(() => {
    const all = flattenTree(root);
    const needle = query.trim().toLowerCase();
    return needle
      ? all.filter((node) =>
          `${node.name} ${node.type}`.toLowerCase().includes(needle),
        )
      : all;
  }, [root, query]);

  const allExpanded =
    items.length > 0 && items.every((n) => expanded.has(n.id));
  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <div className="bg-background flex h-9 shrink-0 items-center gap-1.5 border-b px-2">
        <div className="relative flex flex-1 items-center">
          <Icon
            icon={Search}
            className="absolute top-1/2 left-2 -translate-y-1/2 opacity-50"
          />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search observations..."
            aria-label="Search observations"
            className="placeholder:text-muted-foreground flex h-7 w-full min-w-0 rounded-md border-0 bg-transparent py-3 pl-7 text-xs outline-hidden placeholder:font-mono"
          />
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title={indent ? "Hide indentation" : "Show indentation"}
            aria-pressed={indent}
            onClick={() => setIndent((v) => !v)}
            className={cn(
              toolbarButton,
              indent
                ? "bg-primary text-primary-foreground"
                : "hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon icon={IndentIncrease} />
          </button>
          <button
            type="button"
            title={showMs ? "Hide milliseconds" : "Show milliseconds"}
            aria-pressed={showMs}
            onClick={() => setShowMs((v) => !v)}
            className={cn(
              toolbarButton,
              showMs
                ? "bg-primary text-primary-foreground"
                : "hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon icon={Timer} />
          </button>
          <button
            type="button"
            title={allExpanded ? "Collapse all" : "Expand all"}
            aria-label={allExpanded ? "Collapse all" : "Expand all"}
            onClick={() =>
              setExpanded(
                allExpanded ? new Set() : new Set(items.map((n) => n.id)),
              )
            }
            className={cn(
              toolbarButton,
              "hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon icon={allExpanded ? FoldVertical : UnfoldVertical} />
          </button>
          <button
            type="button"
            title="Copy as JSON"
            aria-label="Copy as JSON"
            onClick={() =>
              void navigator.clipboard?.writeText(
                JSON.stringify(
                  items.map((n) => ({
                    id: n.id,
                    name: n.name,
                    type: n.type,
                    input: n.observation?.input ?? traceInput,
                    output: n.observation?.output ?? traceOutput,
                  })),
                  null,
                  2,
                ),
              )
            }
            className={cn(
              toolbarButton,
              "hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <Icon icon={Copy} />
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="text-muted-foreground text-sm">
            No observations match &quot;{query}&quot;
          </div>
        </div>
      ) : (
        <div className="flex h-full w-full flex-col overflow-hidden">
          <div className="border-border bg-muted/50 text-muted-foreground flex min-h-6 items-center gap-2 border-b px-3 py-0.5 text-xs font-bold">
            <div className="w-4" />
            <div className="flex-1 shrink-0">Observation</div>
            <div className="w-12 shrink-0 text-right">Depth</div>
            <div
              className={cn("shrink-0 text-right", showMs ? "w-20" : "w-12")}
            >
              Start
            </div>
            <div className="w-16 shrink-0 text-right">Duration</div>
          </div>
          <div className="scrollbar-visible flex-1 overflow-y-auto">
            {items.map((node) => {
              const isOpen = expanded.has(node.id);
              const name = `${node.name || node.type} (${node.id.substring(0, 8)})`;
              const childCount = node.children.length;
              return (
                <div
                  key={node.id}
                  className="border-border bg-surface border-b"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => toggle(node.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        toggle(node.id);
                      }
                    }}
                    className={cn(
                      "hover:bg-muted/50 flex min-h-6 cursor-pointer items-center gap-2 px-3 py-0.5",
                      isOpen && "border-border/50 bg-muted/30 border-b",
                    )}
                  >
                    <Icon
                      icon={isOpen ? ChevronDown : ChevronRight}
                      className="text-muted-foreground"
                    />
                    <div
                      className="flex-1 shrink-0 truncate text-sm"
                      title={name}
                    >
                      <div
                        className="flex h-5 min-w-0 items-center gap-2"
                        style={{ paddingLeft: indent ? node.depth * 12 : 0 }}
                      >
                        <TypeTile type={node.type} label={node.type} small />
                        <span className="truncate">{name}</span>
                        {childCount > 0 ? (
                          <span className="text-muted-foreground shrink-0 text-xs">
                            {childCount} {childCount === 1 ? "item" : "items"}
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="w-12 shrink-0 text-right text-sm">
                      <span className="text-muted-foreground text-xs">
                        L{node.depth}
                      </span>
                    </div>
                    <div
                      className={cn(
                        "shrink-0 text-right text-sm",
                        showMs ? "w-20" : "w-12",
                      )}
                    >
                      <span className="text-muted-foreground text-xs">
                        {formatRelativeTime(
                          node.startMs - root.startMs,
                          showMs,
                        )}
                      </span>
                    </div>
                    <div className="w-16 shrink-0 text-right text-sm">
                      <span className="text-muted-foreground text-xs">
                        {formatLogDuration(node.endMs - node.startMs)}
                      </span>
                    </div>
                  </div>
                  {isOpen ? (
                    <div className="w-full space-y-2 px-6 py-2">
                      <IOPreview
                        input={
                          node.observation ? node.observation.input : traceInput
                        }
                        output={
                          node.observation
                            ? node.observation.output
                            : traceOutput
                        }
                        mode="formatted"
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
