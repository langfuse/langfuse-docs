// Usage: npx tsx scripts/update-trace-embed-snapshot.ts <public trace URL>
// Writes data/trace-embeds/<traceId>.json, the fallback for <TraceEmbed url="..." />.
// Register new snapshots in lib/trace-embed/load.ts.
import fs from "node:fs";
import path from "node:path";
import {
  fetchPublicTrace,
  parsePublicTraceUrl,
} from "../lib/trace-embed/public-trace";

async function main() {
  const url = process.argv[2];
  const ref = url ? parsePublicTraceUrl(url) : null;
  if (!ref) {
    console.error(
      "Pass the URL of a public Langfuse Cloud trace (/project/<projectId>/traces/<traceId>).",
    );
    process.exit(1);
  }
  const data = await fetchPublicTrace(ref);
  const outDir = path.join(process.cwd(), "data", "trace-embeds");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `${ref.traceId}.json`);
  fs.writeFileSync(outFile, `${JSON.stringify(data, null, 2)}\n`);
  console.log(
    `Wrote ${data.observations.length} observations and ${data.scores.length} scores to ${path.relative(process.cwd(), outFile)}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
