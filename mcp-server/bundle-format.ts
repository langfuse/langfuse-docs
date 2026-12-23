// On-disk format of the self-hosted Docs MCP bundle, written at image build
// time (build-index.ts) and read at startup (bundle-backends.ts):
//   pages.json.gz         { "<page path>": "<markdown>" }, paths without `.md`
//   search-index.json.gz  serialized full-text index (search-index.ts)
//   llms.txt              the docs index served by getLangfuseOverview
//   manifest.json         docs commit, build time and counts
// Pages and index are gzipped: they shrink from ~31 MB to ~8 MB.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";
import {
  buildSearchIndex,
  type DocsPage,
  SEARCH_INDEX_VERSION,
} from "./search-index";

const gzipAsync = promisify(gzip);
const gunzipAsync = promisify(gunzip);

export type DocsBundleManifest = {
  docsCommit: string | null;
  builtAt: string;
  pages: number;
  searchChunks: number;
  searchIndexVersion: number;
};

export const writeDocsBundle = async ({
  outDir,
  pages,
  llmsTxt,
  docsCommit,
  footerMarker,
}: {
  outDir: string;
  pages: DocsPage[];
  llmsTxt: string;
  docsCommit?: string;
  /** Cuts the agent footer that copy_md_sources.js appends out of the index. */
  footerMarker?: string;
}): Promise<{ manifest: DocsBundleManifest; indexBytes: number }> => {
  const { json, chunkCount } = buildSearchIndex(pages, footerMarker);
  const pagesJson = JSON.stringify(
    Object.fromEntries(pages.map((page) => [page.path, page.markdown])),
  );
  const manifest: DocsBundleManifest = {
    docsCommit: docsCommit || null,
    builtAt: new Date().toISOString(),
    pages: pages.length,
    searchChunks: chunkCount,
    searchIndexVersion: SEARCH_INDEX_VERSION,
  };

  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  await Promise.all([
    writeFile(join(outDir, "pages.json.gz"), await gzipAsync(pagesJson)),
    writeFile(join(outDir, "search-index.json.gz"), await gzipAsync(json)),
    writeFile(join(outDir, "llms.txt"), llmsTxt),
    writeFile(
      join(outDir, "manifest.json"),
      `${JSON.stringify(manifest, null, 2)}\n`,
    ),
  ]);
  return { manifest, indexBytes: json.length };
};

export const readDocsBundle = async (bundleDir: string) => {
  const [pagesGz, indexGz, llmsTxt, manifestJson] = await Promise.all([
    readFile(join(bundleDir, "pages.json.gz")),
    readFile(join(bundleDir, "search-index.json.gz")),
    readFile(join(bundleDir, "llms.txt"), "utf-8"),
    readFile(join(bundleDir, "manifest.json"), "utf-8"),
  ]);
  const pages = new Map<string, string>(
    Object.entries(JSON.parse((await gunzipAsync(pagesGz)).toString("utf-8"))),
  );
  return {
    pages,
    searchIndexJson: (await gunzipAsync(indexGz)).toString("utf-8"),
    llmsTxt,
    manifest: JSON.parse(manifestJson) as DocsBundleManifest,
  };
};
