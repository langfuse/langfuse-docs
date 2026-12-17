import {
  ArrowLeft,
  Bot,
  Braces,
  ChevronDown,
  Circle,
  MessageSquare,
  Sparkles,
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
  meta: string;
  chips?: ObservationChip[];
  href?: string;
  children?: ObservationNode[];
};

const PAD = 10;
const INDENT = 22;
const ICON = 16;
const ELBOW_Y = 16;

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
        continues = true;
        break;
      }
      rails.push(continues);
    }
    return rails;
  });
}

export function ObservationIcon({ kind }: { kind: ObservationKind }) {
  if (kind === "agent") {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px]"
        style={{
          backgroundColor: "var(--callout-info)",
          color: "var(--surface-bg)",
        }}
      >
        <Bot className="h-2.5 w-2.5" strokeWidth={2.25} />
      </span>
    );
  }

  if (kind === "generation") {
    return (
      <Sparkles
        className="h-4 w-4 shrink-0"
        style={{ color: "var(--callout-info)" }}
      />
    );
  }

  if (kind === "tool") {
    return (
      <Wrench
        className="h-4 w-4 shrink-0"
        style={{ color: "var(--text-code-orange)" }}
      />
    );
  }

  if (kind === "event") {
    return (
      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
        <Circle className="h-3 w-3 text-text-tertiary" />
      </span>
    );
  }

  return (
    <ArrowLeft
      className="h-4 w-4 shrink-0"
      style={{ color: "var(--text-code-blue)" }}
    />
  );
}

export function ScoreChip({ label }: { label: string }) {
  const numeric = /^[+-]/.test(label);

  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-surface-button-grey px-1.5 py-0.5 text-[11px] leading-none text-text-secondary">
      {numeric ? null : (
        <MessageSquare className="h-3 w-3 shrink-0 text-text-tertiary" />
      )}
      <span className="whitespace-nowrap">{label}</span>
      {numeric ? null : (
        <Braces className="h-3 w-3 shrink-0 text-text-tertiary" />
      )}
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
                width: INDENT - ICON / 2 - 2,
                height: 8,
                borderBottomLeftRadius: 8,
              }}
            />
            {continues ? (
              <span
                className="absolute bottom-0 w-px bg-line-structure"
                style={{ left: x, top: ELBOW_Y }}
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
};

function flatten(
  nodes: ObservationNode[],
  depth: number,
  out: FlatObservation[],
) {
  nodes.forEach((node) => {
    const children = node.children ?? [];
    out.push({
      node,
      depth,
      rails: [],
      hasChildren: children.length > 0,
    });
    if (children.length > 0) flatten(children, depth + 1, out);
  });
}

const analogTypeLabel: Record<ObservationKind, string> = {
  agent: "Agent",
  generation: "Generation",
  span: "Span",
  tool: "Tool",
  event: "Event",
};

export function ObservationTree({
  nodes,
  className,
  variant = "product",
}: {
  nodes: ObservationNode[];
  className?: string;
  variant?: "product" | "analog";
}) {
  const rows: FlatObservation[] = [];
  flatten(nodes, 0, rows);
  const rails = railsForDepths(rows.map((row) => row.depth));
  const analog = variant === "analog";

  return (
    <div className={cn(analog ? "py-2" : "py-1", className)}>
      {rows.map((row, index) => {
        const body = analog ? (
          <span
            className="flex min-w-0 flex-1 flex-col border-l border-line-structure py-1.5 pr-3"
            style={{
              marginLeft: 14 + row.depth * 16,
              paddingLeft: 12,
            }}
          >
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="shrink-0 rounded-[2px] border border-line-structure bg-surface-1 px-1 py-px font-analog text-[11px] leading-4 text-text-tertiary">
                {row.depth === 0 ? "Trace" : analogTypeLabel[row.node.kind]}
              </span>
              <span className="truncate font-analog text-[17px] leading-5 text-text-primary">
                {row.node.name}
              </span>
            </span>
            <span className="mt-0.5 text-[12px] tabular-nums leading-4 text-text-tertiary">
              {row.node.meta}
            </span>
          </span>
        ) : (
          <>
            <TreeGuides depth={row.depth} rails={rails[index] ?? []} />
            <span
              className="flex min-w-0 flex-1 items-start gap-2 pb-1.5 pr-2.5"
              style={{
                paddingLeft: observationPadding(row.depth),
                paddingTop: ELBOW_Y - ICON / 2,
              }}
            >
              <ObservationIcon kind={row.node.kind} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium leading-4 text-text-primary">
                  {row.node.name}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] leading-4 tabular-nums text-text-tertiary">
                    {row.node.meta}
                  </span>
                  {(row.node.chips ?? []).map((chip) => (
                    <ScoreChip key={chip.label} label={chip.label} />
                  ))}
                </span>
              </span>
              {row.hasChildren ? (
                <ChevronDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-text-tertiary" />
              ) : null}
            </span>
          </>
        );

        const rowClass = analog
          ? "relative flex no-underline transition-colors hover:bg-surface-bg"
          : "relative flex no-underline transition-colors hover:bg-surface-1";

        if (row.node.href) {
          return (
            <a key={row.node.id} href={row.node.href} className={rowClass}>
              {body}
            </a>
          );
        }

        return (
          <div key={row.node.id} className={rowClass}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
