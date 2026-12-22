#!/usr/bin/env node
// Smoke test for a running Docs MCP server, e.g. the built image before it is
// published. No dependencies, so it also runs inside the container:
//   node mcp-server/smoke-test.mjs http://localhost:3040
//   docker exec -i <container> node --input-type=module - < mcp-server/smoke-test.mjs
import assert from "node:assert/strict";

const baseUrl = process.argv[2] || "http://127.0.0.1:3040";

const rpc = async (method, params = {}) => {
  const response = await fetch(`${baseUrl}/api/mcp`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2025-03-26",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const text = await response.text();
  assert.equal(response.status, 200, text);
  const sseData = text.split("\n").find((line) => line.startsWith("data: "));
  return JSON.parse(sseData ? sseData.slice(6) : text).result;
};
const callTool = (name, args) => rpc("tools/call", { name, arguments: args });

const health = await (await fetch(`${baseUrl}/healthz`)).json();
assert.equal(health.status, "ok");
console.log(`healthz: ${health.pages} pages, docs ${health.docsCommit}`);

const { tools } = await rpc("tools/list");
assert.deepEqual(
  tools.map((tool) => tool.name),
  ["searchLangfuseDocs", "getLangfuseDocsPage", "getLangfuseOverview"],
);
console.log(`tools/list: ${tools.map((tool) => tool.name).join(", ")}`);

const overview = await callTool("getLangfuseOverview", {});
assert.match(overview.content[0].text, /^# Langfuse/);
console.log(`getLangfuseOverview: ${overview.content[0].text.length} chars`);

const page = await callTool("getLangfuseDocsPage", {
  pathOrUrl: "/docs/observability/get-started",
});
assert.notEqual(page.isError, true, page.content[0].text);
console.log(`getLangfuseDocsPage: ${page.content[0].text.length} chars`);

for (const [query, expectedPath] of [
  ["How do I trace a LangGraph agent?", "/integrations/frameworks/langgraph"],
  ["self-host Langfuse with docker compose", "/self-hosting"],
  ["LANGFUSE_BASE_URL", "/"],
]) {
  const result = await callTool("searchLangfuseDocs", { query });
  assert.notEqual(result.isError, true, result.content[0].text);
  const urls = result._meta.results.map((entry) => new URL(entry.url).pathname);
  assert.ok(
    urls.some((path) => path.startsWith(expectedPath)),
    `${query}: expected a result under ${expectedPath}, got ${urls.join(", ")}`,
  );
  console.log(`searchLangfuseDocs "${query}": ${urls.join(", ")}`);
}

console.log("Smoke test passed");
