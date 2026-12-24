#!/usr/bin/env node
// Builds everything the self-hosted Docs MCP image needs, without `next build`:
//   1. the Markdown mirror and llms.txt, with the same scripts the docs site
//      build uses, so pages match https://langfuse.com/<path>.md
//   2. the server and index builder, bundled with esbuild into mcp-server/dist
//   3. the bundle (Markdown, llms.txt, search index, manifest) in mcp-server/bundle
//
// Usage: node mcp-server/build-bundle.mjs
// Env:   DOCS_COMMIT   commit recorded in the manifest (default: git HEAD)
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const run = (args, env = {}) =>
  execFileSync(process.execPath, args, {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });

const docsCommit =
  process.env.DOCS_COMMIT ||
  (() => {
    try {
      return execFileSync("git", ["rev-parse", "HEAD"], {
        cwd: root,
        encoding: "utf-8",
      }).trim();
    } catch {
      return "";
    }
  })();

// Same order as the site's `prebuild`: workshop pages are generated content.
run(["scripts/sync-workshop.mjs"]);
run(["scripts/copy_md_sources.js"]);
run(["scripts/generate-sitemap-excludes.js"]);
run(["scripts/generate_llms_txt.js"], { LLMS_TXT_SOURCE: "pages" });

const distDir = join(root, "mcp-server", "dist");
await build({
  absWorkingDir: root,
  entryPoints: {
    server: "mcp-server/main.ts",
    "build-index": "mcp-server/build-index.ts",
  },
  outdir: distDir,
  outExtension: { ".js": ".mjs" },
  bundle: true,
  platform: "node",
  target: "node24",
  format: "esm",
  // CommonJS dependencies bundled into ESM still call require().
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);',
  },
  logLevel: "warning",
});

run([
  join(distDir, "build-index.mjs"),
  "public/md-src",
  "public/llms.txt",
  "mcp-server/bundle",
  docsCommit,
]);
