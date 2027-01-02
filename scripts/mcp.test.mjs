import assert from "node:assert/strict";
import { after, test } from "node:test";
import { mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SpanStatusCode, trace } from "@opentelemetry/api";
import {
  InMemorySpanExporter,
  NodeTracerProvider,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-node";
import { build } from "esbuild";

// test:mcp uses --test-force-exit because mcp-handler owns a cleanup interval.
const root = fileURLToPath(new URL("../", import.meta.url));
const temporaryDirectory = await mkdtemp(join(tmpdir(), "docs-mcp-test-"));
after(() => rm(temporaryDirectory, { recursive: true, force: true }));
await symlink(
  join(root, "node_modules"),
  join(temporaryDirectory, "node_modules"),
);
const outdir = join(temporaryDirectory, "dist");
await build({
  absWorkingDir: root,
  entryPoints: {
    route: "app/api/mcp/route.ts",
    instrumentation: "src/instrumentation.ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  outdir,
  outExtension: { ".js": ".mjs" },
  define: { "process.env.NEXT_PUBLIC_POSTHOG_KEY": "undefined" },
});
const { POST } = await import(pathToFileURL(join(outdir, "route.mjs")).href);
const { shouldExportDemoSpan, shouldExportDocsMcpSpan } = await import(
  pathToFileURL(join(outdir, "instrumentation.mjs")).href
);

const headers = {
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
  "mcp-protocol-version": "2025-03-26",
};
const message = (method, params = {}) => ({
  jsonrpc: "2.0",
  id: 1,
  method,
  params,
});
const request = (body, options = {}) =>
  new Request("http://localhost/api/mcp", {
    method: "POST",
    headers,
    body,
    ...options,
  });
const rpcResponse = async (response) => {
  const text = await response.text();
  assert.equal(response.status, 200, text);
  const sseData = text.split("\n").find((line) => line.startsWith("data: "));
  return JSON.parse(sseData ? sseData.slice(6) : text);
};

test("serves 2026-07-28 requests without an initialize handshake", async () => {
  const modernRequest = (method) =>
    request(
      JSON.stringify(
        message(method, {
          _meta: {
            "io.modelcontextprotocol/protocolVersion": "2026-07-28",
            "io.modelcontextprotocol/clientCapabilities": {},
          },
        }),
      ),
      {
        headers: {
          ...headers,
          "mcp-protocol-version": "2026-07-28",
          "mcp-method": method,
        },
      },
    );

  const discover = await rpcResponse(
    await POST(modernRequest("server/discover")),
  );
  assert.deepEqual(discover.result.supportedVersions, ["2026-07-28"]);

  const list = await rpcResponse(await POST(modernRequest("tools/list")));
  assert.equal(list.result.resultType, "complete");
  assert.equal(list.result.tools.length, 4);
  for (const { name, title, annotations } of list.result.tools) {
    assert.ok(title, `${name} has a title`);
    assert.equal(annotations.readOnlyHint, name !== "submitFeedback", name);
    assert.equal(annotations.destructiveHint, name === "submitFeedback", name);
    assert.equal(annotations.openWorldHint, name === "submitFeedback", name);
  }
});

test("rejects bodies over 64 KiB before parsing, including streamed and misdeclared bodies", async () => {
  // Pin the public byte ceiling, including multibyte input and its exact boundary.
  const oversized = new TextEncoder().encode(
    JSON.stringify(message("tools/list", { padding: "💥".repeat(17_000) })),
  );
  for (const length of [undefined, "1", String(oversized.byteLength)]) {
    let reads = 0;
    let cancelled = false;
    const chunks = [
      oversized.subarray(0, 32_768),
      oversized.subarray(32_768),
      new Uint8Array([32]),
    ];
    const body = new ReadableStream(
      {
        pull(controller) {
          if (reads < chunks.length) controller.enqueue(chunks[reads++]);
          else controller.close();
        },
        cancel() {
          cancelled = true;
        },
      },
      { highWaterMark: 0 },
    );
    const response = await POST(
      request(body, {
        duplex: "half",
        headers: {
          ...headers,
          ...(length === undefined ? {} : { "content-length": length }),
        },
      }),
    );
    assert.equal(response.status, 413, `Content-Length: ${length}`);
    assert.ok(cancelled, "stop reading the rejected request");
    assert.ok(
      reads < chunks.length,
      "reject before buffering the entire stream",
    );
  }

  const boundary = JSON.stringify(message("tools/list")).padEnd(65_536, " ");
  const result = await rpcResponse(await POST(request(boundary)));
  assert.equal(result.result.tools.length, 4);
});

test("accepts requests that Next.js hands to route handlers as a Proxy", async () => {
  // Next.js wraps the incoming request in a Proxy that forwards reads to the
  // real request. Private fields such as Request#state are not reachable
  // through it, so the route must not pass the request object to `new Request`.
  const target = request(JSON.stringify(message("tools/list")));
  const proxied = new Proxy(target, {
    get(object, property) {
      const value = Reflect.get(object, property, object);
      return typeof value === "function" ? value.bind(object) : value;
    },
  });
  const result = await rpcResponse(await POST(proxied));
  assert.equal(result.result.tools.length, 4);
});

test("limits tool arguments to 16 elements before invoking a tool, while valid calls work", async (t) => {
  let fetches = 0;
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://langfuse.com/llms.txt");
    fetches++;
    return new Response("# Langfuse docs");
  });

  for (const args of [
    Object.fromEntries(
      Array.from({ length: 17 }, (_, index) => [`key${index}`, "value"]),
    ),
    { nested: Array.from({ length: 16 }, () => "value") },
  ]) {
    const result = await rpcResponse(
      await POST(
        request(
          JSON.stringify(
            message("tools/call", {
              name: "getLangfuseOverview",
              arguments: args,
            }),
          ),
        ),
      ),
    );
    assert.equal(result.result.isError, true);
    assert.match(result.result.content[0].text, /maximum of 16 elements/);
    assert.equal(fetches, 0);
  }

  const result = await rpcResponse(
    await POST(
      request(
        JSON.stringify(
          message("tools/call", {
            name: "getLangfuseOverview",
            arguments: {},
          }),
        ),
      ),
    ),
  );
  assert.notEqual(result.result.isError, true);
  assert.equal(result.result.content[0].text, "# Langfuse docs");
  assert.equal(fetches, 1);
});

test("serves the Langfuse skills through the MCP Skills extension", async () => {
  const modernRequest = (method, params = {}) =>
    request(
      JSON.stringify(
        message(method, {
          ...params,
          _meta: {
            "io.modelcontextprotocol/protocolVersion": "2026-07-28",
            "io.modelcontextprotocol/clientCapabilities": {},
          },
        }),
      ),
      {
        headers: {
          ...headers,
          "mcp-protocol-version": "2026-07-28",
          "mcp-method": method,
          ...(params.uri ? { "mcp-name": params.uri } : {}),
        },
      },
    );

  const discover = await rpcResponse(
    await POST(modernRequest("server/discover")),
  );
  assert.ok(discover.result.capabilities.resources);
  assert.ok(
    discover.result.capabilities.extensions["io.modelcontextprotocol/skills"],
  );

  const list = await rpcResponse(await POST(modernRequest("skills/list")));
  const uri = "skill://langfuse/langfuse/SKILL.md";
  const skill = list.result.skills.find((entry) => entry.uri === uri);
  assert.equal(skill.frontmatter.name, "langfuse");
  assert.ok(skill.resources.some((file) => file.uri === uri));

  const read = await rpcResponse(
    await POST(modernRequest("resources/read", { uri })),
  );
  assert.match(read.result.contents[0].text, /^---\nname: langfuse\n/);
});

test("emits OpenTelemetry tool spans with I/O and filters them from demo projects", async (t) => {
  const exporter = new InMemorySpanExporter();
  const provider = new NodeTracerProvider({
    spanProcessors: [new SimpleSpanProcessor(exporter)],
  });
  trace.disable();
  provider.register();
  t.after(async () => {
    await provider.shutdown();
    trace.disable();
  });

  t.mock.method(globalThis, "fetch", async (url) => {
    if (url === "https://langfuse.com/llms.txt") {
      return new Response("# Langfuse overview");
    }
    return new Response("Not Found", { status: 404 });
  });

  const listResult = await rpcResponse(
    await POST(request(JSON.stringify(message("tools/list")))),
  );
  assert.equal(listResult.result.tools.length, 4);

  const okResult = await rpcResponse(
    await POST(
      request(
        JSON.stringify(
          message("tools/call", {
            name: "getLangfuseOverview",
            arguments: {},
          }),
        ),
        {
          headers: {
            ...headers,
            "user-agent": "claude-code/1.0",
          },
        },
      ),
    ),
  );
  assert.notEqual(okResult.result.isError, true);

  const errorResult = await rpcResponse(
    await POST(
      request(
        JSON.stringify(
          message("tools/call", {
            name: "getLangfuseDocsPage",
            arguments: { pathOrUrl: "/docs/missing-page" },
          }),
        ),
      ),
    ),
  );
  assert.equal(errorResult.result.isError, true);

  await provider.forceFlush();
  const spans = exporter.getFinishedSpans();

  // mcp-handler's own post-hoc spans must stay disabled to avoid duplicates.
  assert.equal(
    spans.filter((span) => span.instrumentationScope.name === "mcp-handler")
      .length,
    0,
  );

  const listSpan = spans.find(
    (span) => span.attributes["mcp.method.name"] === "tools/list",
  );
  assert.ok(listSpan, "expected tools/list span");
  assert.equal(shouldExportDemoSpan({ otelSpan: listSpan }), false);
  assert.equal(shouldExportDocsMcpSpan({ otelSpan: listSpan }), false);

  const okSpan = spans.find(
    (span) => span.attributes["gen_ai.tool.name"] === "getLangfuseOverview",
  );
  assert.ok(okSpan, "expected getLangfuseOverview tool span");
  assert.equal(
    okSpan.instrumentationScope.name,
    "@modelcontextprotocol/server",
  );
  assert.equal(okSpan.attributes["gen_ai.operation.name"], "execute_tool");
  assert.equal(okSpan.attributes["langfuse.environment"], "docs-mcp");
  assert.equal(okSpan.attributes["mcp.client.user_agent"], "claude-code/1.0");
  assert.deepEqual(
    JSON.parse(okSpan.attributes["gen_ai.tool.call.arguments"]),
    {},
  );
  assert.deepEqual(JSON.parse(okSpan.attributes["gen_ai.tool.call.result"]), {
    content: [{ type: "text", text: "# Langfuse overview" }],
  });
  assert.equal(shouldExportDemoSpan({ otelSpan: okSpan }), false);
  assert.equal(shouldExportDocsMcpSpan({ otelSpan: okSpan }), true);

  const errorSpan = spans.find(
    (span) => span.attributes["gen_ai.tool.name"] === "getLangfuseDocsPage",
  );
  assert.ok(errorSpan, "expected getLangfuseDocsPage tool span");
  assert.equal(errorSpan.status.code, SpanStatusCode.ERROR);
  assert.equal(errorSpan.attributes["error.type"], "tool_error");
  assert.deepEqual(
    JSON.parse(errorSpan.attributes["gen_ai.tool.call.arguments"]),
    { pathOrUrl: "/docs/missing-page" },
  );
  const parsedErrorResult = JSON.parse(
    errorSpan.attributes["gen_ai.tool.call.result"],
  );
  assert.equal(parsedErrorResult.isError, true);
  assert.match(parsedErrorResult.content[0].text, /404/);
  assert.equal(shouldExportDemoSpan({ otelSpan: errorSpan }), false);
  assert.equal(shouldExportDocsMcpSpan({ otelSpan: errorSpan }), true);
});
