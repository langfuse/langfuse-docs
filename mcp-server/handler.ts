// The self-hosted Docs MCP request handler: the same tools and transport as
// https://langfuse.com/api/mcp (lib/mcp-handler.ts, app/api/mcp/route.ts),
// with backends that read the bundled docs instead of calling out.
import { createMcpHandler } from "mcp-handler";
import {
  buildDocsMcpServerOptions,
  registerDocsMcpTools,
} from "@/lib/docs-mcp-server";
import { limitMcpRequestBody } from "@/lib/mcp-request-body-limit";
import { loadBundleBackends } from "./bundle-backends";

export const createBundleMcpHandler = async (options: {
  bundleDir: string;
  publicBaseUrl: string | null;
}) => {
  const { backends, manifest } = await loadBundleBackends(options);
  const mcpHandler = createMcpHandler(
    (server) => registerDocsMcpTools(server, backends),
    buildDocsMcpServerOptions({ feedback: false }),
  );

  const handle = async (request: Request): Promise<Response> => {
    try {
      if (request.method === "POST") {
        const bounded = await limitMcpRequestBody(request);
        if (bounded instanceof Response) return bounded;
        return await mcpHandler(bounded);
      }
      return await mcpHandler(request);
    } catch (error) {
      console.error("MCP Handler Error:", error);
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  };

  return { handle, manifest };
};
