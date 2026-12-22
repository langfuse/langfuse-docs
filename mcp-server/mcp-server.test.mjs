// Tests for the self-hosted Docs MCP (mcp-server/). Runs with `pnpm test:mcp`
// next to scripts/mcp.test.mjs, which covers the hosted route.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporaryDirectory = await mkdtemp(join(tmpdir(), "docs-mcp-server-"));
after(() => rm(temporaryDirectory, { recursive: true, force: true }));
await symlink(
  join(root, "node_modules"),
  join(temporaryDirectory, "node_modules"),
);
await build({
  absWorkingDir: root,
  entryPoints: {
    handler: "mcp-server/handler.ts",
    "bundle-format": "mcp-server/bundle-format.ts",
    route: "app/api/mcp/route.ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  outdir: temporaryDirectory,
  outExtension: { ".js": ".mjs" },
  define: { "process.env.NEXT_PUBLIC_POSTHOG_KEY": "undefined" },
});
const load = (name) =>
  import(pathToFileURL(join(temporaryDirectory, `${name}.mjs`)).href);
const { createBundleMcpHandler } = await load("handler");
const { writeDocsBundle } = await load("bundle-format");
const { POST: hostedPost } = await load("route");

// A two-page bundle, written the way build-index.ts writes the real one.
const pages = [
  {
    path: "/docs/observability/get-started",
    markdown:
      '---\ntitle: "Get started with tracing"\n---\n\n# Get started with tracing\n\nInstall the [SDK](https://langfuse.com/docs/sdk) from [Langfuse](https://langfuse.com).\n\n## Configure credentials\n\nSet LANGFUSE_BASE_URL and LANGFUSE_SECRET_KEY.\n\n<!-- agent-instructions -->\n## For agents\n\nPart of the [Langfuse](https://langfuse.com) docs. Index: <https://langfuse.com/llms.txt>.\n',
  },
  {
    path: "/changelog/2026-01-01-release",
    markdown:
      "# Release notes\n\nLANGFUSE_BASE_URL is now supported by the CLI.\n",
  },
  {
    path: "/self-hosting/configuration",
    markdown:
      "# Configuration via environment variables\n\nSet the variables before the first start.\n",
  },
];
const llmsTxt =
  "# Langfuse\n\n- [Get started](https://langfuse.com/docs/observability/get-started.md)\n";
const bundleDir = join(temporaryDirectory, "bundle");
await writeDocsBundle({
  outDir: bundleDir,
  pages,
  llmsTxt,
  docsCommit: "abc",
  footerMarker: "<!-- agent-instructions -->",
});
const { handle } = await createBundleMcpHandler({
  bundleDir,
  publicBaseUrl: "https://langfuse.com",
});

const headers = {
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
  "mcp-protocol-version": "2025-03-26",
};
const rpc = async (post, method, params = {}) => {
  const response = await post(
    new Request("http://localhost/api/mcp", {
      method: "POST",
      headers,
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  const text = await response.text();
  assert.equal(response.status, 200, text);
  const sseData = text.split("\n").find((line) => line.startsWith("data: "));
  return JSON.parse(sseData ? sseData.slice(6) : text).result;
};
const callTool = (name, args) =>
  rpc(handle, "tools/call", { name, arguments: args });

test("offers the hosted server's docs tools unchanged, without submitFeedback", async () => {
  const hosted = await rpc(hostedPost, "tools/list");
  const selfHosted = await rpc(handle, "tools/list");
  assert.deepEqual(
    selfHosted.tools,
    hosted.tools.filter((tool) => tool.name !== "submitFeedback"),
  );
  assert.deepEqual(
    selfHosted.tools.map((tool) => tool.name),
    ["searchLangfuseDocs", "getLangfuseDocsPage", "getLangfuseOverview"],
  );
});

test("reads pages from the bundle and refuses paths outside it", async () => {
  const page = await callTool("getLangfuseDocsPage", {
    pathOrUrl: "https://langfuse.com/docs/observability/get-started/",
  });
  assert.notEqual(page.isError, true);
  assert.equal(page.content[0].text, pages[0].markdown);
  assert.deepEqual(page._meta, {
    url: "https://langfuse.com/docs/observability/get-started.md",
  });

  for (const pathOrUrl of ["/docs/missing", "/../../../etc/passwd"]) {
    const missing = await callTool("getLangfuseDocsPage", { pathOrUrl });
    assert.equal(missing.isError, true);
    assert.match(missing.content[0].text, /: 404$/);
  }
});

test("searches the bundled docs, ranking docs above changelog and skipping the agent footer", async () => {
  const result = await callTool("searchLangfuseDocs", {
    query: "LANGFUSE_BASE_URL",
  });
  assert.notEqual(result.isError, true);
  assert.deepEqual(
    result._meta.results.map((entry) => entry.url),
    [
      "https://langfuse.com/docs/observability/get-started",
      "https://langfuse.com/changelog/2026-01-01-release",
    ],
  );
  assert.match(result.content[0].text, /### Configure credentials/);

  const footer = await callTool("searchLangfuseDocs", { query: "agents" });
  assert.equal(footer.content[0].text, "No results found");
});

test("matches other forms of a word through stemming", async () => {
  const result = await callTool("searchLangfuseDocs", {
    query: "configuring",
  });
  assert.equal(
    result._meta.results[0]?.url,
    "https://langfuse.com/self-hosting/configuration",
  );
});

test("serves llms.txt and rejects bodies over 64 KiB", async () => {
  const overview = await callTool("getLangfuseOverview", {});
  assert.equal(overview.content[0].text, llmsTxt);

  const response = await handle(
    new Request("http://localhost/api/mcp", {
      method: "POST",
      headers,
      body: " ".repeat(65_537),
    }),
  );
  assert.equal(response.status, 413);
});

test("returns docs paths instead of langfuse.com links when public links are off", async () => {
  const { handle: offline } = await createBundleMcpHandler({
    bundleDir,
    publicBaseUrl: null,
  });
  const call = (name, args) =>
    rpc(offline, "tools/call", { name, arguments: args });

  const search = await call("searchLangfuseDocs", {
    query: "LANGFUSE_BASE_URL",
  });
  assert.deepEqual(
    search._meta.results.map((entry) => entry.path),
    ["/docs/observability/get-started", "/changelog/2026-01-01-release"],
  );
  assert.match(
    search.content[0].text,
    /Path: \/docs\/observability\/get-started/,
  );

  const page = await call("getLangfuseDocsPage", {
    pathOrUrl: "/docs/observability/get-started",
  });
  assert.deepEqual(page._meta, { url: "/docs/observability/get-started.md" });
  assert.match(page.content[0].text, /\[SDK\]\(\/docs\/sdk\)/);
  // The agent footer only points at the public site, so it is left out.
  assert.doesNotMatch(page.content[0].text, /agent-instructions|For agents/);

  const overview = await call("getLangfuseOverview", {});
  for (const text of [
    search.content[0].text,
    JSON.stringify(search._meta),
    page.content[0].text,
    overview.content[0].text,
  ]) {
    assert.doesNotMatch(text, /https:\/\/langfuse\.com/);
  }
});
