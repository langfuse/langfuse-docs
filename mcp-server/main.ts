// Entry point of the self-hosted Docs MCP container.
//   POST/GET /api/mcp   the MCP endpoint, same path as https://langfuse.com/api/mcp
//   GET      /healthz   liveness and readiness, with the bundle manifest
//
// Env:
//   PORT                   listen port (default 3040)
//   HOST                   listen address (default 0.0.0.0)
//   DOCS_MCP_BUNDLE_DIR    bundle directory (default ./bundle next to the server)
//   DOCS_PUBLIC_BASE_URL   origin of page URLs in results (default https://langfuse.com)
//   DOCS_PUBLIC_LINKS      false returns docs paths instead of links to the public site
import { createServer, type IncomingMessage } from "node:http";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { createBundleMcpHandler } from "./handler";

const port = Number(process.env.PORT || 3040);
const host = process.env.HOST || "0.0.0.0";
const bundleDir =
  process.env.DOCS_MCP_BUNDLE_DIR ||
  fileURLToPath(new URL("../bundle", import.meta.url));
const publicBaseUrl =
  process.env.DOCS_PUBLIC_LINKS === "false"
    ? null
    : process.env.DOCS_PUBLIC_BASE_URL || "https://langfuse.com";

const MCP_PATH = "/api/mcp";

const toWebRequest = (req: IncomingMessage, signal: AbortSignal): Request => {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach((v) => headers.append(name, v));
    else if (value !== undefined) headers.set(name, value);
  }
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  return new Request(`http://${req.headers.host ?? "localhost"}${req.url}`, {
    method: req.method,
    headers,
    signal,
    ...(hasBody
      ? { body: Readable.toWeb(req) as ReadableStream, duplex: "half" }
      : {}),
  });
};

const { handle, manifest } = await createBundleMcpHandler({
  bundleDir,
  publicBaseUrl,
});

const server = createServer(async (req, res) => {
  const pathname = new URL(req.url ?? "/", "http://localhost").pathname;

  if (pathname === "/healthz") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok", ...manifest }));
    return;
  }
  if (pathname !== MCP_PATH) {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  const abort = new AbortController();
  res.on("close", () => abort.abort());
  const response = await handle(toWebRequest(req, abort.signal));

  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (!response.body) {
    res.end();
    return;
  }
  Readable.fromWeb(response.body as never)
    .on("error", () => res.destroy())
    .pipe(res);
});

server.listen(port, host, () => {
  console.log(
    `Langfuse Docs MCP listening on http://${host}:${port}${MCP_PATH} (docs ${manifest.docsCommit?.slice(0, 12) ?? "unknown"}, built ${manifest.builtAt}, ${manifest.pages} pages)`,
  );
});

// Stop accepting connections, let in-flight requests finish for up to 10
// seconds, then exit. As PID 1 in the container, node receives SIGTERM directly.
const shutdown = () => {
  server.close(() => process.exit(0));
  server.closeIdleConnections();
  setTimeout(() => {
    server.closeAllConnections();
    process.exit(0);
  }, 10_000).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
