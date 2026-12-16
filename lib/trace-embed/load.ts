import emailTriageTrace from "@/data/trace-embeds/3dd76e4b-980c-40eb-ae6d-ba9db5f6a349.json";
import {
  fetchPublicTrace,
  parsePublicTraceUrl,
  type TraceEmbedData,
} from "./public-trace";

const SNAPSHOTS: Record<string, TraceEmbedData> = {
  [emailTriageTrace.id]: emailTriageTrace as TraceEmbedData,
};

const FETCH_TIMEOUT_MS = 8000;
const REVALIDATE_SECONDS = 60 * 60 * 24;

export type LoadedTraceEmbed = {
  data: TraceEmbedData;
  source: "live" | "snapshot";
};

export async function loadTraceEmbed(
  url: string,
): Promise<LoadedTraceEmbed | null> {
  const ref = parsePublicTraceUrl(url);
  if (!ref) return null;
  try {
    const data = await fetchPublicTrace(ref, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    return { data, source: "live" };
  } catch (error) {
    const snapshot = SNAPSHOTS[ref.traceId];
    console.warn(
      `[TraceEmbed] Live fetch failed for ${url}, ${snapshot ? "using snapshot" : "no snapshot"}:`,
      error instanceof Error ? error.message : error,
    );
    return snapshot ? { data: snapshot, source: "snapshot" } : null;
  }
}
