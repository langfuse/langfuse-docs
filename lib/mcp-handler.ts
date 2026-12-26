import { AsyncLocalStorage } from "node:async_hooks";
import { trace } from "@opentelemetry/api";
import { createMcpHandler } from "mcp-handler";
import {
  memorySkillFiles,
  SkillsExtension,
} from "@modelcontextprotocol/server/ext/skills";
import { PostHog } from "posthog-node";
import { waitUntil } from "@vercel/functions";
import { searchLangfuseDocsWithInkeep } from "@/lib/inkeep-search-backend";
import {
  buildDocsMcpFeedbackMessage,
  sendFeedbackToSlack,
} from "@/lib/feedback-slack";
import { docsMarkdownUrl } from "@/lib/docs-mcp-tools";
import {
  buildDocsMcpServerOptions,
  type DocsMcpBackends,
  registerDocsMcpTools,
} from "@/lib/docs-mcp-server";
import langfuseSkillFiles from "@/data/generated/langfuse-skills.json";

const posthog = process.env.NEXT_PUBLIC_POSTHOG_KEY
  ? new PostHog(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.posthog.com",
      flushAt: 1,
      flushInterval: 0,
    })
  : undefined;

export type McpRequestContext = {
  userAgent?: string;
  ip?: string;
};

// Populated per-request in app/api/mcp/route.ts so tool-call events can be
// segmented by MCP client (Claude Code, Cursor, ...) instead of a fixed id.
export const mcpRequestContextStorage =
  new AsyncLocalStorage<McpRequestContext>();

export const mcpRequestContextFromRequest = (
  request: Request,
): McpRequestContext => ({
  userAgent: request.headers.get("user-agent") ?? undefined,
  ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim(),
});

// The MCP initialize handshake carries clientInfo ({ name, version }) — the
// most reliable identifier of which agent/IDE is talking to the docs server.
export const trackMcpInitializeFromRequest = (request: Request) => {
  if (!posthog || request.method !== "POST") return;
  const clone = request.clone();
  const { userAgent, ip } = mcpRequestContextFromRequest(request);
  waitUntil(
    (async () => {
      try {
        const body = await clone.json();
        const messages = Array.isArray(body) ? body : [body];
        const init = messages.find(
          (message) => message && message.method === "initialize",
        );
        if (!init) return;
        const clientInfo = init.params?.clientInfo;
        posthog.capture({
          distinctId: userAgent || "docs-mcp-server",
          event: "docs_mcp:initialize",
          properties: {
            $process_person_profile: false,
            $raw_user_agent: userAgent,
            $ip: ip,
            client_name: clientInfo?.name,
            client_version: clientInfo?.version,
          },
        });
        await posthog.flush();
      } catch {
        // Body may not be JSON (e.g. SSE re-connects); ignore.
      }
    })(),
  );
};

const trackMcpToolUsage = async (
  toolName: string,
  status: "success" | "error",
  properties: Record<string, unknown> = {},
) => {
  const context = mcpRequestContextStorage.getStore();
  return waitUntil(
    (async () => {
      try {
        posthog?.capture({
          distinctId: context?.userAgent || "docs-mcp-server",
          event: "docs_mcp:execute_tool",
          properties: {
            tool_name: toolName,
            status,
            $process_person_profile: false,
            $raw_user_agent: context?.userAgent,
            $ip: context?.ip,
            ...properties,
          },
        });
        await posthog?.flush();
      } catch (error) {
        console.error("Error tracking PostHog event:", error);
      }
    })(),
  );
};

const recordMcpToolSpan = (
  args: Record<string, unknown>,
  result: { content: unknown; isError?: boolean },
) => {
  const span = trace.getActiveSpan();
  if (!span) return;
  span.setAttribute("langfuse.environment", "docs-mcp");
  span.setAttribute("gen_ai.tool.call.arguments", JSON.stringify(args));
  span.setAttribute(
    "gen_ai.tool.call.result",
    JSON.stringify({
      content: result.content,
      ...(result.isError ? { isError: true } : {}),
    }),
  );
  const userAgent = mcpRequestContextStorage.getStore()?.userAgent;
  if (userAgent) {
    span.setAttribute("mcp.client.user_agent", userAgent);
  }
};

// langfuse.com reads its pages and llms.txt from the docs site itself, searches
// with Inkeep, and sends feedback to the Langfuse team. The self-hosted server
// (mcp-server/) registers the same tools with bundled content instead.
const cloudBackends: DocsMcpBackends = {
  search: searchLangfuseDocsWithInkeep,
  getPageMarkdown: async (pathname) => {
    const url = docsMarkdownUrl(pathname, "https://langfuse.com");
    const res = await fetch(url, {
      // Self-identify so these fetches are distinguishable from external
      // agents in the agent_content_fetch events fired by proxy.ts.
      headers: {
        Accept: "text/markdown",
        "User-Agent": "langfuse-docs-mcp-server",
      },
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${url}: ${res.status}`);
    }
    return { markdown: await res.text(), url };
  },
  getOverview: async () => {
    const res = await fetch("https://langfuse.com/llms.txt", {
      headers: { "User-Agent": "langfuse-docs-mcp-server" },
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch llms.txt: ${res.status}`);
    }
    return res.text();
  },
  submitFeedback: (feedback) =>
    sendFeedbackToSlack(buildDocsMcpFeedbackMessage(feedback)),
  trackToolUsage: (toolName, status, properties) => {
    void trackMcpToolUsage(toolName, status, properties);
  },
  recordToolResult: (_toolName, args, result) => {
    recordMcpToolSpan(args, result);
  },
};

// The Langfuse Agent Skills (github.com/langfuse/skills, synced at build time
// by scripts/sync-langfuse-skills.mjs), served through the MCP Skills
// extension at `skill://langfuse/<skill>/<path>` (skills/list, skills/get,
// resources/read). Same URIs as the Langfuse app MCP server.
const langfuseSkills = SkillsExtension.load(
  memorySkillFiles(langfuseSkillFiles),
  {
    prefix: "langfuse",
    cacheHint: { ttlMs: 60 * 60 * 1000, cacheScope: "public" },
  },
);

export const mcpHandler = createMcpHandler(
  async (server) => {
    (await langfuseSkills).attach(server);
    registerDocsMcpTools(server, cloudBackends);
  },
  // Disable mcp-handler's own post-hoc spans so @modelcontextprotocol/server's
  // active OTel spans are the single source of truth without duplicate spans.
  {
    ...buildDocsMcpServerOptions({ feedback: true }),
    openTelemetry: true,
    telemetry: false,
    verboseLogs: true,
  },
);
