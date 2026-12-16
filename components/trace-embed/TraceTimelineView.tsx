"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { TypeIcon, typeStyle } from "./type-styles";
import {
  formatCost,
  formatLatency,
  type TraceNode,
  type TraceRow,
} from "./utils";

const INDENT_PX = 12;
// Approximate width of one 10px Geist Mono character, used to place bar labels.
const LABEL_CHAR_PX = 6.1;
const LABEL_PADDING_PX = 10;

function niceTicks(totalMs: number) {
  const rough = totalMs / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ??
    10 * magnitude;
  const ticks: number[] = [];
  for (let t = 0; t <= totalMs; t += step) ticks.push(t);
  return ticks;
}

type Placement = "inside" | "right" | "left";

function placeLabel(
  label: string,
  leftPx: number,
  barPx: number,
  trackPx: number,
): { placement: Placement; maxPx: number } {
  const labelPx = label.length * LABEL_CHAR_PX + LABEL_PADDING_PX;
  const rightPx = trackPx - leftPx - barPx;
  const options: [Placement, number][] = [
    ["inside", barPx],
    ["right", rightPx],
    ["left", leftPx],
  ];
  const fitting = options.find(([, room]) => room >= labelPx);
  const [placement, room] =
    fitting ?? options.reduce((best, o) => (o[1] > best[1] ? o : best));
  return { placement, maxPx: Math.max(room - 4, 0) };
}

export function TraceTimelineView({
  root,
  rows,
  selectedId,
  collapsed,
  onSelect,
  onToggle,
}: {
  root: TraceNode;
  rows: TraceRow[];
  selectedId: string;
  collapsed: Set<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
}) {
  const axisRef = useRef<HTMLDivElement>(null);
  const [trackPx, setTrackPx] = useState(400);

  useEffect(() => {
    const el = axisRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setTrackPx(entry.contentRect.width),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const totalMs = Math.max(root.endMs - root.startMs, 1);
  const ticks = niceTicks(totalMs);
  const pct = (ms: number) => (ms / totalMs) * 100;
  const gridlines = ticks.map((t) => (
    <span
      key={t}
      aria-hidden
      className="absolute inset-y-0 w-px bg-line-structure/60"
      style={{ left: `${pct(t)}%` }}
    />
  ));

  return (
    <div className="min-w-0 pb-1">
      <div className="sticky top-0 z-10 flex h-6 border-b border-line-structure bg-card">
        <div className="hidden w-[38%] max-w-56 shrink-0 @md:block" />
        <div ref={axisRef} className="relative mx-3 min-w-0 flex-1 @md:ml-0">
          {ticks
            .filter((t) => pct(t) <= 90)
            .map((t) => (
              <span
                key={t}
                title={formatLatency(t)}
                className="absolute bottom-0 top-0 flex items-center truncate border-l border-line-structure/60 pl-1 font-mono text-[10px] text-text-tertiary"
                style={{ left: `${pct(t)}%`, maxWidth: `${100 - pct(t)}%` }}
              >
                {formatLatency(t)}
              </span>
            ))}
        </div>
      </div>
      <ul aria-label="Timeline" className="m-0 list-none p-0">
        {rows.map(({ node, depth }) => {
          const selected = node.id === selectedId;
          const isCollapsed = collapsed.has(node.id);
          const durationMs = node.endMs - node.startMs;
          const label = [
            formatLatency(durationMs),
            formatCost(node.subtreeCost),
          ]
            .filter(Boolean)
            .join(" ");
          const left = pct(node.startMs - root.startMs);
          const width = pct(durationMs);
          const { placement, maxPx } = placeLabel(
            label,
            (left / 100) * trackPx,
            Math.max((width / 100) * trackPx, 2),
            trackPx,
          );
          const outsideStyle: CSSProperties =
            placement === "right"
              ? { left: `calc(${left + width}% + 4px)`, maxWidth: maxPx }
              : { right: `calc(${100 - left}% + 4px)`, maxWidth: maxPx };

          return (
            <li
              key={node.id}
              className={cn(
                "m-0 flex flex-col p-0 @md:h-7 @md:flex-row @md:items-stretch",
                selected ? "bg-surface-2" : "hover:bg-surface-1",
              )}
            >
              <div
                className="flex h-6 min-w-0 shrink-0 items-center gap-0.5 pr-2 @md:h-auto @md:w-[38%] @md:max-w-56"
                style={{ paddingLeft: 4 + depth * INDENT_PX }}
              >
                {node.children.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => onToggle(node.id)}
                    aria-expanded={!isCollapsed}
                    aria-label={`${isCollapsed ? "Expand" : "Collapse"} ${node.name}`}
                    className="flex size-4 shrink-0 items-center justify-center text-text-tertiary hover:text-text-primary"
                  >
                    <ChevronRight
                      aria-hidden
                      className={cn(
                        "size-3 transition-transform",
                        !isCollapsed && "rotate-90",
                      )}
                    />
                  </button>
                ) : (
                  <span className="w-4 shrink-0" />
                )}
                <button
                  type="button"
                  onClick={() => onSelect(node.id)}
                  aria-current={selected || undefined}
                  className="flex min-w-0 items-center gap-1.5 text-left"
                >
                  <TypeIcon type={node.type} />
                  <span
                    className="truncate text-xs text-text-primary"
                    title={node.name}
                  >
                    {node.name}
                  </span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => onSelect(node.id)}
                title={`${node.name}: ${label}`}
                aria-label={`${node.name}: ${label}`}
                className="relative mx-3 h-6 min-w-0 @md:ml-0 @md:h-auto @md:flex-1"
              >
                {gridlines}
                <span
                  className={cn(
                    "absolute top-1/2 flex h-4 -translate-y-1/2 items-center overflow-hidden rounded-sm border",
                    typeStyle(node.type).bar,
                    selected && "ring-1 ring-text-primary/50",
                  )}
                  style={{ left: `${left}%`, width: `${width}%`, minWidth: 2 }}
                >
                  {placement === "inside" && (
                    <span
                      className="truncate px-1 font-mono text-[10px] text-text-primary"
                      style={{ maxWidth: maxPx + 4 }}
                    >
                      {label}
                    </span>
                  )}
                </span>
                {placement !== "inside" && (
                  <span
                    className={cn(
                      "absolute top-1/2 -translate-y-1/2 truncate font-mono text-[10px] text-text-tertiary",
                      placement === "left" && "text-right",
                    )}
                    style={outsideStyle}
                  >
                    {label}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
