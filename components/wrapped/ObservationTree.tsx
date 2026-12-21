"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  Braces,
  ChevronDown,
  ChevronRight,
  Circle,
  Fan,
  MessageCircle,
  MoveHorizontal,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type ObservationKind =
  | "agent"
  | "span"
  | "generation"
  | "tool"
  | "event";

export type ObservationChip = {
  label: string;
};

export type ObservationNode = {
  id: string;
  name: string;
  kind: ObservationKind;
  meta?: string;
  secondaryMeta?: string;
  chips?: ObservationChip[];
  selected?: boolean;
  href?: string;
  children?: ObservationNode[];
};

const PAD = 12;
const INDENT = 24;
const ICON = 16;
const ELBOW_Y = 17;

export function observationPadding(depth: number) {
  return PAD + depth * INDENT;
}

export function railsForDepths(depths: number[]): boolean[][] {
  return depths.map((depth, index) => {
    const rails: boolean[] = [];
    for (let level = 0; level < depth; level++) {
      let continues = false;
      for (let next = index + 1; next < depths.length; next++) {
        if (depths[next] <= level) break;
        if (depths[next] === level + 1) {
          continues = true;
          break;
        }
      }
      rails.push(continues);
    }
    return rails;
  });
}

export function ObservationIcon({ kind }: { kind: ObservationKind }) {
  if (kind === "agent") {
    return (
      <Bot
        className="mt-[1px] h-4 w-4 shrink-0"
        strokeWidth={1.75}
        style={{ color: "var(--text-links)" }}
      />
    );
  }

  if (kind === "generation") {
    return (
      <Fan
        className="mt-[1px] h-4 w-4 shrink-0"
        strokeWidth={1.75}
        style={{ color: "var(--text-code-pink)" }}
      />
    );
  }

  if (kind === "tool") {
    return (
      <Wrench
        className="mt-[1px] h-4 w-4 shrink-0"
        strokeWidth={1.75}
        style={{ color: "var(--text-code-orange)" }}
      />
    );
  }

  if (kind === "event") {
    return (
      <span className="mt-[1px] inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <Circle className="h-3 w-3 text-text-tertiary" strokeWidth={1.75} />
      </span>
    );
  }

  return (
    <MoveHorizontal
      className="mt-[1px] h-4 w-4 shrink-0"
      strokeWidth={1.75}
      style={{ color: "var(--text-code-blue)" }}
    />
  );
}

export function ScoreChip({ label }: { label: string }) {
  const isCount = /^\+\d+$/.test(label);
  const colonIdx = label.indexOf(":");

  if (isCount) {
    return (
      <span className="inline-flex items-center rounded-[4px] bg-surface-button-grey px-1.5 py-0.5 font-mono text-[11px] leading-4 text-text-secondary whitespace-nowrap">
        {label}
      </span>
    );
  }

  const key = colonIdx > 0 ? label.slice(0, colonIdx + 1) : null;
  const val = colonIdx > 0 ? label.slice(colonIdx + 1).trim() : label;

  return (
    <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-surface-button-grey px-1.5 py-0.5 font-mono text-[11px] leading-4 text-text-secondary">
      <span className="whitespace-nowrap">
        {key ? <span className="text-text-tertiary">{key} </span> : null}
        <span className="text-text-primary">{val}</span>
      </span>
      <MessageCircle
        className="h-3 w-3 shrink-0 text-text-tertiary"
        strokeWidth={1.75}
      />
      <Braces
        className="h-3 w-3 shrink-0 text-text-tertiary"
        strokeWidth={1.75}
      />
    </span>
  );
}

export function TreeGuides({
  depth,
  rails,
}: {
  depth: number;
  rails: boolean[];
}) {
  if (depth === 0) return null;

  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {rails.map((continues, level) => {
        const x = observationPadding(level) + ICON / 2;
        const isParent = level === depth - 1;

        if (!isParent) {
          if (!continues) return null;
          return (
            <span
              key={level}
              className="absolute bottom-0 top-0 w-px bg-line-structure"
              style={{ left: x }}
            />
          );
        }

        return (
          <span key={level}>
            <span
              className="absolute w-px bg-line-structure"
              style={{ left: x, top: 0, height: ELBOW_Y - 8 }}
            />
            <span
              className="absolute border-b border-l border-line-structure"
              style={{
                left: x,
                top: ELBOW_Y - 8,
                width: INDENT - ICON / 2 - 4,
                height: 8,
                borderBottomLeftRadius: 6,
              }}
            />
            {continues ? (
              <span
                className="absolute bottom-0 w-px bg-line-structure"
                style={{ left: x, top: ELBOW_Y - 4 }}
              />
            ) : null}
          </span>
        );
      })}
    </span>
  );
}

type FlatObservation = {
  node: ObservationNode;
  depth: number;
  rails: boolean[];
  hasChildren: boolean;
  isCollapsed: boolean;
};

function flatten(
  nodes: ObservationNode[],
  depth: number,
  collapsed: Set<string>,
  out: FlatObservation[],
) {
  nodes.forEach((node) => {
    const children = node.children ?? [];
    const isCollapsed = collapsed.has(node.id);
    out.push({
      node,
      depth,
      rails: [],
      hasChildren: children.length > 0,
      isCollapsed,
    });
    if (children.length > 0 && !isCollapsed) {
      flatten(children, depth + 1, collapsed, out);
    }
  });
}

function findAncestorIds(
  nodes: ObservationNode[],
  targetId: string,
  ancestors: string[] = [],
): string[] | null {
  for (const node of nodes) {
    if (node.id === targetId) return ancestors;
    if (node.children && node.children.length > 0) {
      const found = findAncestorIds(node.children, targetId, [
        ...ancestors,
        node.id,
      ]);
      if (found) return found;
    }
  }
  return null;
}

export function ObservationTree({
  nodes,
  className,
  onSelectHref,
  activeId,
  activeProgress,
  activeCountdown,
  onSelectNode,
}: {
  nodes: ObservationNode[];
  className?: string;
  onSelectHref?: (href: string) => void;
  activeId?: string;
  activeProgress?: number;
  activeCountdown?: string;
  onSelectNode?: (id: string) => void;
}) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!activeId) return;
    const ancestorIds = findAncestorIds(nodes, activeId);
    if (!ancestorIds || ancestorIds.length === 0) return;
    setCollapsed((prev) => {
      if (!ancestorIds.some((id) => prev.has(id))) return prev;
      const next = new Set(prev);
      for (const id of ancestorIds) {
        next.delete(id);
      }
      return next;
    });
  }, [activeId, nodes]);

  const toggle = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const rows: FlatObservation[] = [];
  flatten(nodes, 0, collapsed, rows);
  const rails = railsForDepths(rows.map((row) => row.depth));

  return (
    <div className={cn("pb-1 text-left", className)}>
      {rows.map((row, index) => {
        const isActive = activeId
          ? row.node.id === activeId
          : Boolean(row.node.selected);
        const showProgress =
          isActive && typeof activeProgress === "number" && activeProgress > 0;
        const hasMetaRow =
          Boolean(row.node.meta) ||
          Boolean(row.node.secondaryMeta) ||
          Boolean(isActive && activeCountdown) ||
          Boolean(row.node.chips && row.node.chips.length > 0);
        const content = (
          <>
            <ObservationIcon kind={row.node.kind} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-normal leading-[18px] text-text-primary">
                {row.node.name}
              </span>
              {hasMetaRow ? (
                <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  {row.node.meta ? (
                    <span className="font-mono text-[12px] leading-4 tabular-nums text-text-tertiary">
                      {row.node.meta}
                    </span>
                  ) : null}
                  {row.node.secondaryMeta ? (
                    <span className="font-mono text-[12px] leading-4 tabular-nums text-text-tertiary">
                      {row.node.secondaryMeta}
                    </span>
                  ) : null}
                  {isActive && activeCountdown ? (
                    <span className="font-mono text-[11px] leading-4 tabular-nums text-text-links">
                      {activeCountdown}
                    </span>
                  ) : null}
                  {(row.node.chips ?? []).map((chip) => (
                    <ScoreChip key={chip.label} label={chip.label} />
                  ))}
                </span>
              ) : null}
            </span>
          </>
        );

        const contentClass = cn(
          "flex min-w-0 flex-1 items-start gap-2 pb-2 no-underline text-left",
          row.hasChildren ? "pr-1" : "pr-3",
        );

        const contentStyle = {
          paddingLeft: observationPadding(row.depth),
          paddingTop: ELBOW_Y - ICON / 2,
        };

        return (
          <div
            key={row.node.id}
            aria-current={isActive ? "step" : undefined}
            className={cn(
              "relative mx-1.5 flex items-start overflow-hidden rounded-[4px] transition-colors hover:bg-surface-1",
              isActive && "bg-surface-1 ring-1 ring-inset ring-line-structure",
            )}
          >
            <TreeGuides depth={row.depth} rails={rails[index] ?? []} />
            {onSelectNode ? (
              <button
                type="button"
                onClick={() => onSelectNode(row.node.id)}
                className={cn(
                  contentClass,
                  "cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-line-cta rounded-[4px]",
                )}
                style={contentStyle}
              >
                {content}
              </button>
            ) : row.node.href ? (
              <a
                href={row.node.href}
                onClick={(e) => {
                  if (onSelectHref && row.node.href) {
                    e.preventDefault();
                    onSelectHref(row.node.href);
                  }
                }}
                className={cn(
                  contentClass,
                  "focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-line-cta rounded-[4px]",
                )}
                style={contentStyle}
              >
                {content}
              </a>
            ) : (
              <div className={contentClass} style={contentStyle}>
                {content}
              </div>
            )}
            {row.hasChildren ? (
              <button
                type="button"
                onClick={(e) => toggle(row.node.id, e)}
                aria-label={
                  row.isCollapsed
                    ? `Expand ${row.node.name}`
                    : `Collapse ${row.node.name}`
                }
                style={{ marginTop: ELBOW_Y - ICON / 2 - 1 }}
                className="mr-2 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-text-tertiary hover:bg-surface-button-grey hover:text-text-primary focus:outline-none focus-visible:ring-1 focus-visible:ring-line-cta cursor-pointer"
              >
                {row.isCollapsed ? (
                  <ChevronRight className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            ) : null}
            {showProgress ? (
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-line-structure/40"
              >
                <span
                  className="block h-full bg-text-links"
                  style={{
                    width: `${Math.min(100, Math.max(0, activeProgress * 100))}%`,
                  }}
                />
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
