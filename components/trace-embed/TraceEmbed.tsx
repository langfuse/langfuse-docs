import { loadTraceEmbed } from "@/lib/trace-embed/load";
import { TraceEmbedViewer } from "./TraceEmbedViewer";

/**
 * Interactive view of a public Langfuse Cloud trace. Data is fetched at build
 * time (revalidated daily) and falls back to the committed snapshot in
 * data/trace-embeds/.
 */
export async function TraceEmbed({ url }: { url: string }) {
  const loaded = await loadTraceEmbed(url);
  if (!loaded) {
    return (
      <p>
        <a href={url} target="_blank" rel="noopener noreferrer">
          Open the trace in Langfuse
        </a>
      </p>
    );
  }
  return (
    <TraceEmbedViewer data={loaded.data} url={url} source={loaded.source} />
  );
}
