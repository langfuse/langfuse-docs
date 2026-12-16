"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { TypeIcon } from "./type-styles";
import { formatCost, formatLatency, type TraceRow } from "./utils";

const INDENT_PX = 16;

export function TraceTreeView({
  rows,
  selectedId,
  collapsed,
  onSelect,
  onToggle,
}: {
  rows: TraceRow[];
  selectedId: string;
  collapsed: Set<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
}) {
  return (
    <ul aria-label="Observations" className="m-0 list-none p-0 py-1">
      {rows.map(({ node, depth }) => {
        const selected = node.id === selectedId;
        const isCollapsed = collapsed.has(node.id);
        const latency = formatLatency(node.endMs - node.startMs);
        return (
          <li
            key={node.id}
            className={cn(
              "relative m-0 flex items-stretch p-0",
              selected ? "bg-surface-2" : "hover:bg-surface-1",
            )}
          >
            {Array.from({ length: depth }, (_, i) => (
              <span
                key={i}
                aria-hidden
                className="absolute inset-y-0 w-px bg-line-structure"
                style={{ left: 15 + i * INDENT_PX }}
              />
            ))}
            <button
              type="button"
              onClick={() => onSelect(node.id)}
              aria-current={selected || undefined}
              className="flex min-w-0 flex-1 flex-col gap-0.5 py-1.5 pr-1 text-left"
              style={{ paddingLeft: 8 + depth * INDENT_PX }}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <TypeIcon type={node.type} />
                <span
                  className="truncate text-xs text-text-primary"
                  title={node.name}
                >
                  {node.name}
                </span>
                {node.level !== "DEFAULT" && (
                  <span className="shrink-0 font-mono text-[10px] text-text-tertiary">
                    {node.level}
                  </span>
                )}
              </span>
              <span className="flex flex-wrap gap-x-2 pl-5 font-mono text-[11px] leading-4 text-text-tertiary">
                <span>{latency}</span>
                {node.cost !== null && <span>{formatCost(node.cost)}</span>}
              </span>
            </button>
            {node.children.length > 0 && (
              <button
                type="button"
                onClick={() => onToggle(node.id)}
                aria-expanded={!isCollapsed}
                aria-label={`${isCollapsed ? "Expand" : "Collapse"} ${node.name}`}
                className="flex w-8 shrink-0 items-start justify-center pt-2 text-text-tertiary hover:text-text-primary"
              >
                <ChevronDown
                  aria-hidden
                  className={cn(
                    "size-3.5 transition-transform",
                    isCollapsed && "-rotate-90",
                  )}
                />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
