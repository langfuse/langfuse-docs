export type TraceEmbedLevel = "DEBUG" | "DEFAULT" | "WARNING" | "ERROR";

export type TraceEmbedObservation = {
  id: string;
  parentId: string | null;
  type: string;
  name: string;
  level: TraceEmbedLevel;
  statusMessage: string | null;
  startTime: string;
  endTime: string | null;
  completionStartTime: string | null;
  environment: string | null;
  version: string | null;
  model: string | null;
  modelParameters: Record<string, unknown> | null;
  usage: { input: number; output: number; total: number } | null;
  cost: { input: number | null; output: number | null; total: number } | null;
  input: unknown;
  output: unknown;
  metadata: unknown;
};

export type TraceEmbedScore = {
  id: string;
  name: string;
  dataType: string;
  value: number | null;
  stringValue: string | null;
  source: string;
  comment: string | null;
  observationId: string | null;
  timestamp: string;
};

export type TraceEmbedData = {
  projectId: string;
  id: string;
  name: string;
  timestamp: string;
  environment: string | null;
  tags: string[];
  userId: string | null;
  sessionId: string | null;
  release: string | null;
  version: string | null;
  input: unknown;
  output: unknown;
  metadata: unknown;
  scores: TraceEmbedScore[];
  observations: TraceEmbedObservation[];
};

export type PublicTraceRef = {
  baseUrl: string;
  projectId: string;
  traceId: string;
};

// Only Langfuse Cloud regions: the URL comes from MDX and is fetched at build time.
const ALLOWED_HOST = /^(?:[a-z]+\.)?cloud\.langfuse\.com$/;
const TRACE_PATH = /^\/project\/([^/]+)\/traces\/([^/?#]+)/;

export function parsePublicTraceUrl(url: string): PublicTraceRef | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || !ALLOWED_HOST.test(parsed.hostname)) {
    return null;
  }
  const match = parsed.pathname.match(TRACE_PATH);
  if (!match) return null;
  return {
    baseUrl: parsed.origin,
    projectId: decodeURIComponent(match[1]),
    traceId: decodeURIComponent(match[2]),
  };
}

// Langfuse stores inputs and outputs as JSON strings, sometimes encoded twice.
export function parseJsonish(value: unknown, depth = 0): unknown {
  if (typeof value !== "string" || depth > 3) return value;
  const trimmed = value.trim();
  if (!/^[[{"]/.test(trimmed)) return value;
  try {
    return parseJsonish(JSON.parse(trimmed), depth + 1);
  } catch {
    return value;
  }
}

const LEVELS: TraceEmbedLevel[] = ["DEBUG", "DEFAULT", "WARNING", "ERROR"];

function toNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function toString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function normalizeObservation(raw: Record<string, unknown>) {
  const totalUsage = toNumber(raw.totalUsage) ?? 0;
  const totalCost = toNumber(raw.totalCost);
  const level = LEVELS.includes(raw.level as TraceEmbedLevel)
    ? (raw.level as TraceEmbedLevel)
    : "DEFAULT";
  const observation: TraceEmbedObservation = {
    id: String(raw.id),
    parentId: toString(raw.parentObservationId),
    type: toString(raw.type) ?? "SPAN",
    name: toString(raw.name) ?? "",
    level,
    statusMessage: toString(raw.statusMessage),
    startTime: String(raw.startTime),
    endTime: toString(raw.endTime),
    completionStartTime: toString(raw.completionStartTime),
    environment: toString(raw.environment),
    version: toString(raw.version),
    model: toString(raw.model),
    modelParameters:
      raw.modelParameters && typeof raw.modelParameters === "object"
        ? (raw.modelParameters as Record<string, unknown>)
        : null,
    usage:
      totalUsage > 0
        ? {
            input: toNumber(raw.inputUsage) ?? 0,
            output: toNumber(raw.outputUsage) ?? 0,
            total: totalUsage,
          }
        : null,
    cost:
      totalCost !== null
        ? {
            input: toNumber(raw.inputCost),
            output: toNumber(raw.outputCost),
            total: totalCost,
          }
        : null,
    input: parseJsonish(raw.input),
    output: parseJsonish(raw.output),
    metadata: parseJsonish(raw.metadata),
  };
  return observation;
}

function trpcUrl(baseUrl: string, procedure: string, inputs: unknown[]) {
  const input = Object.fromEntries(
    inputs.map((value, i) => [String(i), value]),
  );
  const procedures = inputs.map(() => procedure).join(",");
  return `${baseUrl}/api/trpc/${procedures}?batch=1&input=${encodeURIComponent(
    JSON.stringify(input),
  )}`;
}

async function trpcBatch(
  url: string,
  init: RequestInit,
): Promise<Record<string, unknown>[]> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`Langfuse responded with ${response.status} for ${url}`);
  }
  const body = (await response.json()) as {
    result?: { data?: { json?: Record<string, unknown> } };
  }[];
  return body.map((entry) => {
    const json = entry?.result?.data?.json;
    if (!json) throw new Error(`Unexpected tRPC response from ${url}`);
    return json;
  });
}

const OBSERVATION_BATCH_SIZE = 20;

/**
 * Fetches a public trace through the tRPC procedures the Langfuse web app uses
 * for its public trace page. These procedures are not a public API, so callers
 * must keep a snapshot to fall back on.
 */
export async function fetchPublicTrace(
  ref: PublicTraceRef,
  init: RequestInit = {},
): Promise<TraceEmbedData> {
  const [trace] = await trpcBatch(
    trpcUrl(ref.baseUrl, "traces.byIdWithObservationsAndScores", [
      { json: { traceId: ref.traceId, projectId: ref.projectId } },
    ]),
    init,
  );
  if (trace.id !== ref.traceId || !Array.isArray(trace.observations)) {
    throw new Error(`Trace ${ref.traceId} is missing or not public`);
  }

  const summaries = trace.observations as Record<string, unknown>[];
  const details: Record<string, unknown>[] = [];
  for (let i = 0; i < summaries.length; i += OBSERVATION_BATCH_SIZE) {
    const batch = summaries.slice(i, i + OBSERVATION_BATCH_SIZE).map((o) => ({
      json: {
        observationId: o.id,
        traceId: ref.traceId,
        projectId: ref.projectId,
        startTime: o.startTime,
      },
      meta: { values: { startTime: ["Date"] } },
    }));
    details.push(
      ...(await trpcBatch(
        trpcUrl(ref.baseUrl, "observations.byId", batch),
        init,
      )),
    );
  }

  const observations = details
    .map(normalizeObservation)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const scores = ((trace.scores as Record<string, unknown>[]) ?? []).map(
    (score): TraceEmbedScore => ({
      id: String(score.id),
      name: toString(score.name) ?? "",
      dataType: toString(score.dataType) ?? "NUMERIC",
      value: toNumber(score.value),
      stringValue: toString(score.stringValue),
      source: toString(score.source) ?? "",
      comment: toString(score.comment),
      observationId: toString(score.observationId),
      timestamp: String(score.timestamp),
    }),
  );

  return {
    projectId: ref.projectId,
    id: ref.traceId,
    name: toString(trace.name) ?? "",
    timestamp: String(trace.timestamp),
    environment: toString(trace.environment),
    tags: Array.isArray(trace.tags) ? (trace.tags as string[]) : [],
    userId: toString(trace.userId),
    sessionId: toString(trace.sessionId),
    release: toString(trace.release),
    version: toString(trace.version),
    input: parseJsonish(trace.input),
    output: parseJsonish(trace.output),
    metadata: parseJsonish(trace.metadata),
    scores,
    observations,
  };
}
