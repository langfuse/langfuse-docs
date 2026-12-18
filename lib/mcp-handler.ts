import { AsyncLocalStorage } from "node:async_hooks";
import { trace } from "@opentelemetry/api";
import { createMcpHandler } from "mcp-handler";
import type { McpServerOptions } from "@modelcontextprotocol/server";
import {
  memorySkillFiles,
  SkillsExtension,
} from "@modelcontextprotocol/server/ext/skills";
import * as z from "zod";
import { PostHog } from "posthog-node";
import { waitUntil } from "@vercel/functions";
import { searchLangfuseDocsWithInkeep } from "@/lib/inkeep-search-backend";
import {
  buildDocsMcpFeedbackMessage,
  sendFeedbackToSlack,
} from "@/lib/feedback-slack";
import {
  docsMarkdownUrl,
  GET_LANGFUSE_DOCS_PAGE_DESCRIPTION,
  GET_LANGFUSE_DOCS_PAGE_PATH_DESCRIPTION,
  GET_LANGFUSE_OVERVIEW_DESCRIPTION,
  normalizeDocsPath,
  SEARCH_LANGFUSE_DOCS_DESCRIPTION,
  SEARCH_LANGFUSE_DOCS_QUERY_DESCRIPTION,
} from "@/lib/docs-mcp-tools";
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

const MCP_SERVER_INSTRUCTIONS = [
  "Use this server for Langfuse documentation, product concepts, SDK/API usage, instrumentation guidance, migration help, and current docs pages.",
  "For project-scoped Langfuse data or actions such as prompts, datasets, scores, comments, metrics, observations, models, or project-specific feedback, prefer the authenticated Langfuse app MCP server when it is available.",
  "When Langfuse agent skills are installed, use them for end-to-end workflows, repo-specific guidance, and agent setup patterns; use this docs server to fetch or verify current documentation.",
  "Inspect the available tools and their schemas dynamically; do not assume a fixed tool list.",
  "If the user wants to provide feedback about Langfuse docs or something is not working well, ask permission and show the exact payload; if they want a reply, include only an email address they explicitly provide in the feedback text; exclude secrets, customer/project data, trace payloads, and unrelated context, then use submitFeedback.",
].join("\n");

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

const mcpServerOptions: McpServerOptions = {
  instructions: MCP_SERVER_INSTRUCTIONS,
  // Docs tools accept at most five flat fields; reject excessive nested input.
  maxToolInputElements: 16,
  openTelemetry: true,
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

    server.registerTool(
      "submitFeedback",
      {
        description: [
          "Submit explicit user-approved feedback to the Langfuse team.",
          "Before calling, ask permission and show the exact payload.",
          "If the user wants a reply, ask them to include their email address in the feedback text; only use an address they explicitly provide and show it in the exact payload preview.",
          "Do not include secrets, credentials, customer/project data, trace payloads, or unrelated context; the only contact detail to include is an explicitly provided reply email.",
        ].join("\n"),
        inputSchema: z.object({
          targetType: z
            .enum(["skill", "mcp-tool", "cli", "docs", "public-api", "other"])
            .describe("Category of the thing the feedback is about."),
          target: z
            .string()
            .trim()
            .min(1)
            .max(200)
            .describe(
              "The specific instance within targetType: the skill name, MCP tool name, CLI command, API endpoint path, or docs page path (e.g. 'queryMetrics', '/docs/mcp'). An identifier, not a sentence.",
            ),
          feedback: z.string().trim().min(1).max(3000),
          goal: z.string().trim().min(1).max(1500).optional(),
          referenceUrl: z
            .url()
            .max(2048)
            .refine(
              (url) => ["http:", "https:"].includes(new URL(url).protocol),
              "referenceUrl must use http or https",
            )
            .optional(),
        }),
      },
      async (input) => {
        try {
          const id = crypto.randomUUID();
          await sendFeedbackToSlack(
            buildDocsMcpFeedbackMessage({ id, ...input }),
          );

          trackMcpToolUsage("submitFeedback", "success", {
            target_type: input.targetType,
          });
          const result = {
            content: [
              {
                type: "text" as const,
                text: `Feedback submitted to the Langfuse team. Reference ID: ${id}`,
              },
            ],
          };
          recordMcpToolSpan(input, result);
          return result;
        } catch (error) {
          trackMcpToolUsage("submitFeedback", "error", {
            error_message:
              error instanceof Error ? error.message : "Unknown error",
          });
          const result = {
            content: [
              {
                type: "text" as const,
                text: "Feedback submission failed. Please try again later.",
              },
            ],
            isError: true,
          };
          recordMcpToolSpan(input, result);
          return result;
        }
      },
    );

    server.registerTool(
      "searchLangfuseDocs",
      {
        description: `${SEARCH_LANGFUSE_DOCS_DESCRIPTION} The raw provider response is included in _meta.`,
        inputSchema: z.object({
          query: z.string().describe(SEARCH_LANGFUSE_DOCS_QUERY_DESCRIPTION),
        }),
        annotations: { readOnlyHint: true },
      },
      async ({ query }) => {
        try {
          const inkeepResult = await searchLangfuseDocsWithInkeep(query);
          trackMcpToolUsage("searchLangfuseDocs", "success", {
            query,
            response_length: inkeepResult.answer.length,
          });
          const result = {
            content: [{ type: "text" as const, text: inkeepResult.answer }],
            _meta: inkeepResult.metadata,
          };
          recordMcpToolSpan({ query }, result);
          return result;
        } catch (error) {
          trackMcpToolUsage("searchLangfuseDocs", "error", {
            query,
            error_message:
              error instanceof Error ? error.message : "Unknown error",
          });
          const result = {
            content: [
              {
                type: "text" as const,
                text: `Error searching documentation: ${error instanceof Error ? error.message : "Unknown error"}`,
              },
            ],
            isError: true,
          };
          recordMcpToolSpan({ query }, result);
          return result;
        }
      },
    );

    server.registerTool(
      "getLangfuseDocsPage",
      {
        description: GET_LANGFUSE_DOCS_PAGE_DESCRIPTION,
        inputSchema: z.object({
          pathOrUrl: z
            .string()
            .describe(GET_LANGFUSE_DOCS_PAGE_PATH_DESCRIPTION),
        }),
        annotations: { readOnlyHint: true },
      },
      async ({ pathOrUrl }) => {
        try {
          const pathname = normalizeDocsPath(pathOrUrl);
          const mdUrl = docsMarkdownUrl(pathname, "https://langfuse.com");

          const res = await fetch(mdUrl, {
            // Self-identify so these fetches are distinguishable from external
            // agents in the agent_content_fetch events fired by proxy.ts.
            headers: {
              Accept: "text/markdown",
              "User-Agent": "langfuse-docs-mcp-server",
            },
          });
          if (!res.ok) {
            throw new Error(`Failed to fetch ${mdUrl}: ${res.status}`);
          }
          const markdown = await res.text();

          trackMcpToolUsage("getLangfuseDocsPage", "success", {
            path: pathname,
            length: markdown.length,
          });

          const result = {
            content: [{ type: "text" as const, text: markdown }],
            _meta: { url: mdUrl },
          };
          recordMcpToolSpan({ pathOrUrl }, result);
          return result;
        } catch (error) {
          trackMcpToolUsage("getLangfuseDocsPage", "error", {
            input: pathOrUrl,
            error_message:
              error instanceof Error ? error.message : "Unknown error",
          });
          const result = {
            content: [
              {
                type: "text" as const,
                text: `Error fetching docs page markdown: ${error instanceof Error ? error.message : "Unknown error"}`,
              },
            ],
            isError: true,
          };
          recordMcpToolSpan({ pathOrUrl }, result);
          return result;
        }
      },
    );

    server.registerTool(
      "getLangfuseOverview",
      {
        description: GET_LANGFUSE_OVERVIEW_DESCRIPTION,
        inputSchema: z.object({}),
        annotations: { readOnlyHint: true },
      },
      async () => {
        try {
          const llmsTxtRes = await fetch("https://langfuse.com/llms.txt", {
            headers: { "User-Agent": "langfuse-docs-mcp-server" },
          });
          if (!llmsTxtRes.ok) {
            throw new Error(`Failed to fetch llms.txt: ${llmsTxtRes.status}`);
          }
          const llmsTxtContent = await llmsTxtRes.text();
          trackMcpToolUsage("getLangfuseOverview", "success", {
            content_length: llmsTxtContent.length,
          });
          const result = {
            content: [{ type: "text" as const, text: llmsTxtContent }],
          };
          recordMcpToolSpan({}, result);
          return result;
        } catch (error) {
          trackMcpToolUsage("getLangfuseOverview", "error", {
            error_message:
              error instanceof Error ? error.message : "Unknown error",
          });
          const result = {
            content: [
              {
                type: "text" as const,
                text: `Error fetching Langfuse overview: ${error instanceof Error ? error.message : "Unknown error"}`,
              },
            ],
            isError: true,
          };
          recordMcpToolSpan({}, result);
          return result;
        }
      },
    );
  },
  // Disable mcp-handler's own post-hoc spans so @modelcontextprotocol/server's
  // active OTel spans are the single source of truth without duplicate spans.
  { ...mcpServerOptions, telemetry: false, verboseLogs: true },
);
