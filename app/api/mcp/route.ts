import { NextRequest } from "next/server";
import {
  mcpHandler,
  mcpRequestContextFromRequest,
  mcpRequestContextStorage,
  trackMcpInitializeFromRequest,
} from "@/lib/mcp-handler";
import { limitMcpRequestBody } from "@/lib/mcp-request-body-limit";

export const maxDuration = 60;

export async function GET(request: NextRequest) {
  try {
    return await mcpRequestContextStorage.run(
      mcpRequestContextFromRequest(request),
      () => mcpHandler(request),
    );
  } catch (error) {
    console.error("MCP Handler Error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Bound the bytes before telemetry or the adapter clones/parses the body.
    const boundedRequest = await limitMcpRequestBody(request);
    if (boundedRequest instanceof Response) return boundedRequest;

    trackMcpInitializeFromRequest(boundedRequest);
    return await mcpRequestContextStorage.run(
      mcpRequestContextFromRequest(boundedRequest),
      () => mcpHandler(boundedRequest),
    );
  } catch (error) {
    console.error("MCP Handler Error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
