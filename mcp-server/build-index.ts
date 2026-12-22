// Writes the self-hosted Docs MCP bundle (bundle-format.ts) from the docs
// build outputs: the Markdown mirror (public/md-src) and public/llms.txt.
// Run through mcp-server/build-bundle.mjs, which produces the inputs first.
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { AGENT_FOOTER_MARKER } from "@/lib/agent-instructions-footer";
import { writeDocsBundle } from "./bundle-format";
import type { DocsPage } from "./search-index";

const [mdSrcDir, llmsTxtPath, outDir, docsCommit] = process.argv.slice(2);
if (!mdSrcDir || !llmsTxtPath || !outDir) {
  console.error(
    "Usage: build-index <md-src dir> <llms.txt> <out dir> [docs commit]",
  );
  process.exit(1);
}

const entries = await readdir(mdSrcDir, {
  withFileTypes: true,
  recursive: true,
});
const files = entries
  .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
  .map((entry) => join(entry.parentPath, entry.name))
  .sort();

const pages: DocsPage[] = await Promise.all(
  files.map(async (file) => ({
    path: `/${relative(mdSrcDir, file).split(sep).join("/").replace(/\.md$/, "")}`,
    markdown: await readFile(file, "utf-8"),
  })),
);

const { manifest, indexBytes } = await writeDocsBundle({
  outDir,
  pages,
  llmsTxt: await readFile(llmsTxtPath, "utf-8"),
  docsCommit,
  footerMarker: AGENT_FOOTER_MARKER,
});

console.log(
  `Docs MCP bundle: ${manifest.pages} pages, ${manifest.searchChunks} search sections, index ${(indexBytes / 1024 / 1024).toFixed(1)} MiB uncompressed -> ${outDir}`,
);
