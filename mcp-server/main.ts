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
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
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

const sendJson = (res: ServerResponse, status: number, body: object) => {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

const badRequest = (res: ServerResponse) =>
  sendJson(res, 400, { error: "Bad request" });

const serve = async (req: IncomingMessage, res: ServerResponse) => {
  let pathname: string;
  try {
    pathname = new URL(req.url ?? "/", "http://localhost").pathname;
  } catch {
    badRequest(res); // an unparseable request target, such as `//`
    return;
  }

  if (pathname === "/healthz") {
    sendJson(res, 200, { status: "ok", ...manifest });
    return;
  }
  if (pathname !== MCP_PATH) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  const abort = new AbortController();
  let request: Request;
  try {
    request = toWebRequest(req, abort.signal);
  } catch {
    badRequest(res); // a malformed Host header, or a method such as TRACE
    return;
  }
  res.on("close", () => abort.abort());
  const response = await handle(request);

  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (!response.body) {
    res.end();
    return;
  }
  Readable.fromWeb(response.body as never)
    .on("error", () => res.destroy())
    .pipe(res);
};

// A request must never reject this callback: Node exits on an unhandled
// rejection, which would take down the container and every in-flight call.
const server = createServer((req, res) => {
  serve(req, res).catch((error) => {
    console.error("Docs MCP request failed:", error);
    sendJson(res, 500, { error: "Internal server error" });
  });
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
