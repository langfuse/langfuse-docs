import type {
  TraceEmbedData,
  TraceEmbedLevel,
  TraceEmbedObservation,
} from "@/lib/trace-embed/public-trace";

export type TraceNode = {
  id: string;
  kind: "trace" | "observation";
  name: string;
  type: string;
  level: TraceEmbedLevel;
  startMs: number;
  endMs: number;
  cost: number | null;
  subtreeCost: number | null;
  tokens: number | null;
  children: TraceNode[];
  observation: TraceEmbedObservation | null;
};

export type TraceRow = { node: TraceNode; depth: number };

const toMs = (iso: string | null) => (iso ? new Date(iso).getTime() : NaN);

function sumCosts(values: (number | null)[]) {
  const present = values.filter((v): v is number => v !== null);
  return present.length ? present.reduce((a, b) => a + b, 0) : null;
}

export function buildTraceTree(
  data: TraceEmbedData,
  showDebug: boolean,
): TraceNode {
  const byId = new Map(data.observations.map((o) => [o.id, o]));
  const nodes = new Map<string, TraceNode>();
  for (const o of data.observations) {
    const startMs = toMs(o.startTime);
    const endMs = toMs(o.endTime);
    nodes.set(o.id, {
      id: o.id,
      kind: "observation",
      name: o.name,
      type: o.type,
      level: o.level,
      startMs,
      endMs: Number.isNaN(endMs) ? startMs : endMs,
      cost: o.cost?.total ?? null,
      subtreeCost: null,
      tokens: o.usage?.total ?? null,
      children: [],
      observation: o,
    });
  }

  const allStarts = [...nodes.values()].map((n) => n.startMs);
  const allEnds = [...nodes.values()].map((n) => n.endMs);
  const traceStart = Math.min(toMs(data.timestamp), ...allStarts);
  const root: TraceNode = {
    id: data.id,
    kind: "trace",
    name: data.name,
    type: "TRACE",
    level: "DEFAULT",
    startMs: traceStart,
    endMs: Math.max(traceStart, ...allEnds),
    cost: null,
    subtreeCost: null,
    tokens:
      data.observations.reduce((sum, o) => sum + (o.usage?.total ?? 0), 0) ||
      null,
    children: [],
    observation: null,
  };

  const isVisible = (o: TraceEmbedObservation) =>
    showDebug || o.level !== "DEBUG";

  // Children of hidden observations move up to their nearest visible ancestor.
  const visibleParent = (o: TraceEmbedObservation): TraceNode => {
    let parentId = o.parentId;
    while (parentId) {
      const parent = byId.get(parentId);
      if (!parent) break;
      if (isVisible(parent)) return nodes.get(parent.id);
      parentId = parent.parentId;
    }
    return root;
  };

  for (const o of data.observations) {
    if (isVisible(o)) visibleParent(o).children.push(nodes.get(o.id));
  }

  const finalize = (node: TraceNode): number | null => {
    node.children.sort((a, b) => a.startMs - b.startMs);
    const childCosts = node.children.map(finalize);
    node.subtreeCost = sumCosts([node.cost, ...childCosts]);
    return node.subtreeCost;
  };
  finalize(root);
  root.subtreeCost = sumCosts(
    data.observations.map((o) => o.cost?.total ?? null),
  );
  return root;
}

export function flattenTree(root: TraceNode, collapsed: Set<string>) {
  const rows: TraceRow[] = [];
  const visit = (node: TraceNode, depth: number) => {
    rows.push({ node, depth });
    if (collapsed.has(node.id)) return;
    for (const child of node.children) visit(child, depth + 1);
  };
  visit(root, 0);
  return rows;
}

export function findNode(root: TraceNode, id: string): TraceNode | null {
  if (root.id === id) return root;
  for (const child of root.children) {
    const found = findNode(child, id);
    if (found) return found;
  }
  return null;
}

export function formatLatency(ms: number) {
  if (!Number.isFinite(ms) || ms < 0) return "";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatCost(usd: number | null) {
  if (usd === null) return "";
  if (usd === 0) return "$0";
  if (usd >= 0.01) return `$${usd.toFixed(2)}`;
  return `$${usd.toFixed(6).replace(/0+$/, "")}`;
}

export function formatNumber(value: number) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatTokens(value: number | null) {
  if (!value) return "";
  return `${formatNumber(value)} ${value === 1 ? "token" : "tokens"}`;
}

// UTC keeps server and client output identical during hydration.
export function formatTimestamp(ms: number) {
  if (!Number.isFinite(ms)) return "";
  return `${new Date(ms).toISOString().replace("T", " ").replace("Z", "")} UTC`;
}

export function formatScoreValue(score: {
  dataType: string;
  value: number | null;
  stringValue: string | null;
}) {
  if (score.dataType !== "NUMERIC" && score.stringValue) {
    return score.stringValue;
  }
  return score.value === null ? "" : score.value.toFixed(2);
}

export function typeLabel(type: string) {
  if (type === "TRACE") return "Trace";
  return type.charAt(0) + type.slice(1).toLowerCase();
}

export type ChatMessage = { role: string; content: unknown };

const isMessage = (value: unknown): value is ChatMessage =>
  !!value &&
  typeof value === "object" &&
  typeof (value as ChatMessage).role === "string" &&
  "content" in (value as object);

export function asChatMessages(value: unknown): ChatMessage[] | null {
  if (Array.isArray(value) && value.length > 0 && value.every(isMessage)) {
    return value;
  }
  if (isMessage(value)) return [value];
  return null;
}

export function isEmptyValue(value: unknown) {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    (typeof value === "object" && Object.keys(value as object).length === 0)
  );
}
