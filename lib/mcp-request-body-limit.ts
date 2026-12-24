// Bounds the bytes of a Docs MCP request before telemetry or the MCP adapter
// clones or parses the body. Shared by the hosted route (app/api/mcp/route.ts)
// and the self-hosted server (mcp-server/handler.ts).

export const MAX_MCP_REQUEST_BODY_BYTES = 64 * 1024;

export async function limitMcpRequestBody(
  request: Request,
): Promise<Request | Response> {
  const tooLarge = () =>
    Response.json({ error: "Request body exceeds 64 KiB" }, { status: 413 });

  if (
    Number(request.headers.get("content-length")) > MAX_MCP_REQUEST_BODY_BYTES
  ) {
    void request.body?.cancel().catch(() => {});
    return tooLarge();
  }
  if (!request.body) return request;

  const reader = request.body.getReader();
  const body = new Uint8Array(MAX_MCP_REQUEST_BODY_BYTES);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_MCP_REQUEST_BODY_BYTES) {
        void reader.cancel().catch(() => {});
        return tooLarge();
      }
      body.set(value, size - value.byteLength);
    }
  } finally {
    reader.releaseLock();
  }

  const headers = new Headers(request.headers);
  headers.set("content-length", String(size));
  headers.delete("transfer-encoding");
  // Next.js passes route handlers a Proxy around the request, which
  // `new Request(request)` cannot read, so rebuild it from its parts.
  return new Request(request.url, {
    method: request.method,
    headers,
    body: body.slice(0, size),
  });
}
