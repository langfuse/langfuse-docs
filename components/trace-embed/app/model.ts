import type {
  TraceEmbedData,
  TraceEmbedLevel,
  TraceEmbedObservation,
  TraceEmbedScore,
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
  subtreeTokens: number | null;
  depth: number;
  children: TraceNode[];
  observation: TraceEmbedObservation | null;
};

const toMs = (iso: string | null) => (iso ? new Date(iso).getTime() : NaN);

function sum(values: (number | null)[]) {
  const present = values.filter((v): v is number => v !== null);
  return present.length ? present.reduce((a, b) => a + b, 0) : null;
}

export function buildTraceTree(data: TraceEmbedData, showDebug: boolean) {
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
      subtreeTokens: null,
      depth: 0,
      children: [],
      observation: o,
    });
  }

  const starts = [...nodes.values()].map((n) => n.startMs);
  const ends = [...nodes.values()].map((n) => n.endMs);
  const traceStart = Math.min(toMs(data.timestamp), ...starts);
  const root: TraceNode = {
    id: data.id,
    kind: "trace",
    name: data.name,
    type: "SPAN",
    level: "DEFAULT",
    startMs: traceStart,
    endMs: Math.max(traceStart, ...ends),
    cost: null,
    subtreeCost: null,
    tokens: null,
    subtreeTokens: null,
    depth: 0,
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
      if (isVisible(parent)) return nodes.get(parent.id)!;
      parentId = parent.parentId;
    }
    return root;
  };

  for (const o of data.observations) {
    if (isVisible(o)) visibleParent(o).children.push(nodes.get(o.id)!);
  }

  const finalize = (node: TraceNode, depth: number) => {
    node.depth = depth;
    node.children.sort((a, b) => a.startMs - b.startMs);
    const totals = node.children.map((child) => finalize(child, depth + 1));
    node.subtreeCost = sum([node.cost, ...totals.map((t) => t.cost)]);
    node.subtreeTokens = sum([node.tokens, ...totals.map((t) => t.tokens)]);
    return { cost: node.subtreeCost, tokens: node.subtreeTokens };
  };
  finalize(root, 0);
  root.subtreeCost = sum(data.observations.map((o) => o.cost?.total ?? null));
  root.subtreeTokens = sum(
    data.observations.map((o) => o.usage?.total ?? null),
  );
  return root;
}

export function flattenTree(
  root: TraceNode,
  collapsed: Set<string> = new Set(),
) {
  const rows: TraceNode[] = [];
  const visit = (node: TraceNode) => {
    rows.push(node);
    if (collapsed.has(node.id)) return;
    node.children.forEach(visit);
  };
  visit(root);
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

/** Ancestor chain from the root to the node, both included. */
export function pathTo(root: TraceNode, id: string): TraceNode[] {
  if (root.id === id) return [root];
  for (const child of root.children) {
    const path = pathTo(child, id);
    if (path.length) return [root, ...path];
  }
  return [];
}

/* Formatting, matching the trace view of the Langfuse app. */

export function formatSeconds(ms: number) {
  return `${(Math.max(ms, 0) / 1000).toFixed(2)}s`;
}

export function formatDuration(ms: number) {
  if (!Number.isFinite(ms) || ms < 0) return "";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return formatSeconds(ms);
}

export function formatCostShort(usd: number) {
  return `$${usd.toFixed(2)}`;
}

export function formatCostExact(usd: number) {
  if (usd === 0) return "$0";
  return `$${usd.toFixed(8).replace(/\.?0+$/, "")}`;
}

export function formatNumber(value: number) {
  return value.toLocaleString("en-US");
}

export function formatCompactNumber(value: number) {
  if (value < 1000) return String(value);
  return `${Math.round(value / 1000)}k`;
}

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

function formatDate(date: Date, utc: boolean) {
  const get = (local: () => number, universal: () => number) =>
    utc ? universal() : local();
  const y = get(date.getFullYear.bind(date), date.getUTCFullYear.bind(date));
  const mo = get(date.getMonth.bind(date), date.getUTCMonth.bind(date)) + 1;
  const d = get(date.getDate.bind(date), date.getUTCDate.bind(date));
  const h = get(date.getHours.bind(date), date.getUTCHours.bind(date));
  const mi = get(date.getMinutes.bind(date), date.getUTCMinutes.bind(date));
  const s = get(date.getSeconds.bind(date), date.getUTCSeconds.bind(date));
  const ms = date.getMilliseconds();
  return `${y}-${pad(mo)}-${pad(d)} ${pad(h)}:${pad(mi)}:${pad(s)}.${pad(ms, 3)}`;
}

/** Local time, with local and UTC in the hover title, like the app. */
export function formatTimestamp(ms: number) {
  const date = new Date(ms);
  return {
    text: formatDate(date, false),
    title: `Local: ${formatDate(date, false)}\nUTC: ${formatDate(date, true)}`,
  };
}

export function formatScoreValue(score: TraceEmbedScore) {
  if (score.dataType !== "NUMERIC" && score.stringValue) {
    return score.stringValue;
  }
  return score.value === null ? "" : score.value.toFixed(2);
}

export function typeLabel(type: string) {
  return type.charAt(0) + type.slice(1).toLowerCase().replace(/_/g, " ");
}

/* Input and output parsing. */

export type ChatMessage = { role: string; content: unknown };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const isMessage = (value: unknown): value is ChatMessage =>
  isRecord(value) && typeof value.role === "string" && "content" in value;

function messagesOf(value: unknown): ChatMessage[] | null {
  if (Array.isArray(value) && value.length > 0 && value.every(isMessage)) {
    return value;
  }
  if (isMessage(value)) return [value];
  if (isRecord(value) && Array.isArray(value.messages)) {
    const messages = value.messages;
    if (messages.every(isMessage)) return messages as ChatMessage[];
  }
  return null;
}

function withoutMessages(value: unknown) {
  if (!isRecord(value) || isMessage(value)) return undefined;
  const rest = Object.fromEntries(
    Object.entries(value).filter(([key]) => key !== "messages"),
  );
  return Object.keys(rest).length ? rest : undefined;
}

function extraMessageFields(message: ChatMessage) {
  const rest = Object.fromEntries(
    Object.entries(message).filter(
      ([key, value]) =>
        key !== "role" && key !== "content" && !isEmptyValue(value),
    ),
  );
  return Object.keys(rest).length ? rest : undefined;
}

export type ChatView = {
  messages: ChatMessage[];
  additionalInput: unknown;
  additionalOutput: unknown;
};

/**
 * The app reads input and output as one conversation when either side holds
 * chat messages, and lists the remaining fields as additional input/output.
 */
export function toChatView(input: unknown, output: unknown): ChatView | null {
  const inputMessages = messagesOf(input);
  const outputMessages = messagesOf(output);
  if (!inputMessages && !outputMessages) return null;
  const messages = [...(inputMessages ?? []), ...(outputMessages ?? [])];
  if (messages.length === 0) return null;
  const outputExtras =
    outputMessages && outputMessages.length === 1 && isMessage(output)
      ? extraMessageFields(output)
      : withoutMessages(output);
  return {
    messages,
    additionalInput: inputMessages ? withoutMessages(input) : input,
    additionalOutput: outputMessages ? outputExtras : output,
  };
}

export function messageText(content: unknown): string | null {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const parts = content.map((part) =>
      isRecord(part) && typeof part.text === "string" ? part.text : null,
    );
    if (parts.every((p) => p !== null)) return parts.join("\n");
  }
  return null;
}

export function isEmptyValue(value: unknown) {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && value.length === 0) ||
    (isRecord(value) && Object.keys(value).length === 0)
  );
}

/* Trace messages: every generation's conversation with repeated history removed. */

export type TranscriptEntry = {
  key: string;
  role: string;
  text: string;
  observationId: string;
  timestampMs: number;
};

export function buildTranscript(data: TraceEmbedData): TranscriptEntry[] {
  const seen = new Set<string>();
  const entries: TranscriptEntry[] = [];
  for (const o of data.observations) {
    if (o.type !== "GENERATION") continue;
    const chat = toChatView(o.input, o.output);
    if (!chat) continue;
    chat.messages.forEach((message, index) => {
      const text = messageText(message.content);
      if (text === null) return;
      const key = `${message.role}\n${text.trim()}`;
      if (seen.has(key)) return;
      seen.add(key);
      entries.push({
        key: `${o.id}-${index}`,
        role: message.role,
        text: text.trim(),
        observationId: o.id,
        timestampMs: toMs(
          index < (messagesOf(o.input)?.length ?? 0)
            ? o.startTime
            : (o.endTime ?? o.startTime),
        ),
      });
    });
  }
  return entries;
}

/* Agent graph. */

export type GraphNode = {
  id: string;
  label: string;
  type: string;
  observationId: string | null;
};
export type GraphData = {
  nodes: GraphNode[];
  edges: { from: string; to: string }[];
};

export const START_NODE = "__start__";
export const END_NODE = "__end__";

function langgraphFields(o: TraceEmbedObservation) {
  if (!isRecord(o.metadata)) return null;
  const node = o.metadata.langgraph_node;
  const step = o.metadata.langgraph_step;
  if (typeof node !== "string" || !node.trim()) return null;
  return { node, step: typeof step === "number" ? step : null };
}

export function hasLanggraphData(data: TraceEmbedData) {
  return data.observations.some((o) => langgraphFields(o) !== null);
}

export function langgraphNodeOf(o: TraceEmbedObservation | null) {
  return o ? (langgraphFields(o)?.node ?? null) : null;
}

/**
 * Aggregated LangGraph view: one node per `langgraph_node`, with edges from
 * every node of a step to every node of the next step.
 */
export function buildAggregatedGraph(data: TraceEmbedData): GraphData {
  const steps = new Map<number, string[]>();
  const typeOf = new Map<string, string>();
  const entryOf = new Map<string, string>();
  const byId = new Map(data.observations.map((o) => [o.id, o]));
  for (const o of data.observations) {
    const fields = langgraphFields(o);
    if (!fields) continue;
    if (fields.step !== null) {
      const nodes = steps.get(fields.step) ?? [];
      if (!nodes.includes(fields.node)) nodes.push(fields.node);
      steps.set(fields.step, nodes);
    }
    // A node that made a model call shows as a generation.
    const current = typeOf.get(fields.node);
    if (!current || (current === "SPAN" && o.type !== "SPAN")) {
      typeOf.set(fields.node, o.type);
    }
    const parent = o.parentId ? byId.get(o.parentId) : null;
    const parentNode = parent ? langgraphNodeOf(parent) : null;
    if (!entryOf.has(fields.node) && parentNode !== fields.node) {
      entryOf.set(fields.node, o.id);
    }
  }
  const sorted = [...steps.entries()].sort(([a], [b]) => a - b);
  const names = [...new Set([...sorted.flatMap(([, n]) => n), END_NODE])];
  const nodes = names.map((name) => ({
    id: name,
    label: name,
    type:
      name === START_NODE || name === END_NODE
        ? "LANGGRAPH_SYSTEM"
        : (typeOf.get(name) ?? "SPAN"),
    observationId: entryOf.get(name) ?? null,
  }));
  const edges: GraphData["edges"] = [];
  sorted.forEach(([, current], i) => {
    const targets = i === sorted.length - 1 ? [END_NODE] : sorted[i + 1][1];
    for (const from of current) {
      if (from === END_NODE) continue;
      for (const to of targets) edges.push({ from, to });
    }
  });
  return { nodes, edges };
}

/**
 * Expanded ("as it ran") view: one node per observation. An observation hangs
 * off the siblings that finished before it started, otherwise off its parent.
 */
export function buildExpandedGraph(root: TraceNode): GraphData {
  const nodes: GraphNode[] = [
    {
      id: START_NODE,
      label: START_NODE,
      type: "LANGGRAPH_SYSTEM",
      observationId: null,
    },
  ];
  const edges: GraphData["edges"] = [];
  const visited: TraceNode[] = [];

  const visitGroup = (parent: TraceNode | null, members: TraceNode[]) => {
    const ordered = [...members].sort(
      (a, b) => a.startMs - b.startMs || a.endMs - b.endMs,
    );
    ordered.forEach((member, i) => {
      visited.push(member);
      nodes.push({
        id: member.id,
        label: member.name,
        type: member.type,
        observationId: member.id,
      });
      const before = ordered
        .slice(0, i)
        .filter((other) => other.endMs <= member.startMs);
      // Keep only direct predecessors: drop siblings that precede another predecessor.
      const direct = before.filter(
        (candidate) =>
          !before.some(
            (other) => other !== candidate && candidate.endMs <= other.startMs,
          ),
      );
      if (direct.length) {
        for (const pred of direct) {
          edges.push({ from: pred.id, to: member.id });
        }
      } else {
        edges.push({ from: parent ? parent.id : START_NODE, to: member.id });
      }
      if (member.children.length) visitGroup(member, member.children);
    });
  };
  visitGroup(null, root.children);

  // The run ends after the leaves that nothing else started after.
  const hasSuccessor = new Set(edges.map((edge) => edge.from));
  const sinks = visited.filter(
    (leaf) =>
      !hasSuccessor.has(leaf.id) &&
      !visited.some((other) => other !== leaf && other.startMs >= leaf.endMs),
  );
  nodes.push({
    id: END_NODE,
    label: END_NODE,
    type: "LANGGRAPH_SYSTEM",
    observationId: null,
  });
  for (const sink of sinks) edges.push({ from: sink.id, to: END_NODE });
  return { nodes, edges };
}

/** Longest-path layering, so every edge points down. */
export function layerGraph(graph: GraphData) {
  const incoming = new Map<string, string[]>();
  for (const node of graph.nodes) incoming.set(node.id, []);
  for (const edge of graph.edges) incoming.get(edge.to)?.push(edge.from);
  const layerOf = new Map<string, number>();
  const resolve = (id: string, seen: Set<string>): number => {
    const known = layerOf.get(id);
    if (known !== undefined) return known;
    if (seen.has(id)) return 0;
    seen.add(id);
    const preds = incoming.get(id) ?? [];
    const layer = preds.length
      ? Math.max(...preds.map((p) => resolve(p, seen) + 1))
      : 0;
    layerOf.set(id, layer);
    return layer;
  };
  graph.nodes.forEach((node) => resolve(node.id, new Set()));
  const layers: GraphNode[][] = [];
  for (const node of graph.nodes) {
    const layer = layerOf.get(node.id) ?? 0;
    (layers[layer] ??= []).push(node);
  }
  return layers.filter(Boolean);
}
