// The Docs MCP tools, registered once for every deployment of the server:
// the hosted endpoint (lib/mcp-handler.ts, langfuse.com/api/mcp) and the
// self-hosted container (mcp-server/). Tool names, schemas, descriptions,
// results and error messages live here; a deployment only supplies the
// backends that read pages, read llms.txt, search, and record usage.
import type { McpServer, McpServerOptions } from "@modelcontextprotocol/server";
import * as z from "zod";
import {
  GET_LANGFUSE_DOCS_PAGE_DESCRIPTION,
  GET_LANGFUSE_DOCS_PAGE_PATH_DESCRIPTION,
  GET_LANGFUSE_OVERVIEW_DESCRIPTION,
  normalizeDocsPath,
  SEARCH_LANGFUSE_DOCS_DESCRIPTION,
  SEARCH_LANGFUSE_DOCS_QUERY_DESCRIPTION,
} from "@/lib/docs-mcp-tools";

export type DocsMcpToolStatus = "success" | "error";

export type DocsMcpFeedback = {
  id: string;
  targetType: "skill" | "mcp-tool" | "cli" | "docs" | "public-api" | "other";
  target: string;
  feedback: string;
  goal?: string;
  referenceUrl?: string;
};

export type DocsMcpBackends = {
  /** Answers a docs question; `metadata` is returned to the client in `_meta`. */
  search: (
    query: string,
  ) => Promise<{ answer: string; metadata: Record<string, unknown> }>;
  /**
   * Returns the Markdown of one page, given a path from normalizeDocsPath.
   * `url` is the page's Markdown URL, returned to the client in `_meta`.
   */
  getPageMarkdown: (
    pathname: string,
  ) => Promise<{ markdown: string; url: string }>;
  /** Returns the contents of llms.txt. */
  getOverview: () => Promise<string>;
  /** Delivers user-approved feedback. Without it, submitFeedback is not offered. */
  submitFeedback?: (feedback: DocsMcpFeedback) => Promise<void>;
  /** Records a tool call. Must not throw. */
  trackToolUsage?: (
    toolName: string,
    status: DocsMcpToolStatus,
    properties?: Record<string, unknown>,
  ) => void;
  /** Records tool arguments and result onto an active span. Must not throw. */
  recordToolResult?: (
    toolName: string,
    args: Record<string, unknown>,
    result: { content: unknown; isError?: boolean },
  ) => void;
};

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Unknown error";

export const buildDocsMcpServerOptions = ({
  feedback,
}: {
  feedback: boolean;
}): McpServerOptions => ({
  instructions: [
    "Use this server for Langfuse documentation, product concepts, SDK/API usage, instrumentation guidance, migration help, and current docs pages.",
    "For project-scoped Langfuse data or actions such as prompts, datasets, scores, comments, metrics, observations, models, or project-specific feedback, prefer the authenticated Langfuse app MCP server when it is available.",
    "When Langfuse agent skills are installed, use them for end-to-end workflows, repo-specific guidance, and agent setup patterns; use this docs server to fetch or verify current documentation.",
    "Inspect the available tools and their schemas dynamically; do not assume a fixed tool list.",
    ...(feedback
      ? [
          "If the user wants to provide feedback about Langfuse docs or something is not working well, ask permission and show the exact payload; if they want a reply, include only an email address they explicitly provide in the feedback text; exclude secrets, customer/project data, trace payloads, and unrelated context, then use submitFeedback.",
        ]
      : []),
  ].join("\n"),
  // Docs tools accept at most five flat fields; reject excessive nested input.
  maxToolInputElements: 16,
});

export const registerDocsMcpTools = (
  server: McpServer,
  backends: DocsMcpBackends,
) => {
  const track: NonNullable<DocsMcpBackends["trackToolUsage"]> = (
    toolName,
    status,
    properties,
  ) => backends.trackToolUsage?.(toolName, status, properties);

  const finish = <T extends { content: unknown; isError?: boolean }>(
    toolName: string,
    args: Record<string, unknown>,
    result: T,
  ): T => {
    backends.recordToolResult?.(toolName, args, result);
    return result;
  };

  if (backends.submitFeedback) {
    const submitFeedback = backends.submitFeedback;
    server.registerTool(
      "submitFeedback",
      {
        title: "Submit Langfuse feedback",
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
        annotations: {
          readOnlyHint: false,
          destructiveHint: true,
          openWorldHint: true,
        },
      },
      async (input) => {
        try {
          const id = crypto.randomUUID();
          await submitFeedback({ id, ...input });

          track("submitFeedback", "success", {
            target_type: input.targetType,
          });
          return finish("submitFeedback", input, {
            content: [
              {
                type: "text" as const,
                text: `Feedback submitted to the Langfuse team. Reference ID: ${id}`,
              },
            ],
          });
        } catch (error) {
          track("submitFeedback", "error", {
            error_message: errorMessage(error),
          });
          return finish("submitFeedback", input, {
            content: [
              {
                type: "text" as const,
                text: "Feedback submission failed. Please try again later.",
              },
            ],
            isError: true,
          });
        }
      },
    );
  }

  server.registerTool(
    "searchLangfuseDocs",
    {
      title: "Search Langfuse docs",
      description: `${SEARCH_LANGFUSE_DOCS_DESCRIPTION} The raw provider response is included in _meta.`,
      inputSchema: z.object({
        query: z.string().describe(SEARCH_LANGFUSE_DOCS_QUERY_DESCRIPTION),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async ({ query }) => {
      try {
        const result = await backends.search(query);
        track("searchLangfuseDocs", "success", {
          query,
          response_length: result.answer.length,
        });
        return finish(
          "searchLangfuseDocs",
          { query },
          {
            content: [{ type: "text" as const, text: result.answer }],
            _meta: result.metadata,
          },
        );
      } catch (error) {
        track("searchLangfuseDocs", "error", {
          query,
          error_message: errorMessage(error),
        });
        return finish(
          "searchLangfuseDocs",
          { query },
          {
            content: [
              {
                type: "text" as const,
                text: `Error searching documentation: ${errorMessage(error)}`,
              },
            ],
            isError: true,
          },
        );
      }
    },
  );

  server.registerTool(
    "getLangfuseDocsPage",
    {
      title: "Get Langfuse docs page",
      description: GET_LANGFUSE_DOCS_PAGE_DESCRIPTION,
      inputSchema: z.object({
        pathOrUrl: z.string().describe(GET_LANGFUSE_DOCS_PAGE_PATH_DESCRIPTION),
      }),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async ({ pathOrUrl }) => {
      try {
        const pathname = normalizeDocsPath(pathOrUrl);
        const { markdown, url } = await backends.getPageMarkdown(pathname);

        track("getLangfuseDocsPage", "success", {
          path: pathname,
          length: markdown.length,
        });

        return finish(
          "getLangfuseDocsPage",
          { pathOrUrl },
          {
            content: [{ type: "text" as const, text: markdown }],
            _meta: { url },
          },
        );
      } catch (error) {
        track("getLangfuseDocsPage", "error", {
          input: pathOrUrl,
          error_message: errorMessage(error),
        });
        return finish(
          "getLangfuseDocsPage",
          { pathOrUrl },
          {
            content: [
              {
                type: "text" as const,
                text: `Error fetching docs page markdown: ${errorMessage(error)}`,
              },
            ],
            isError: true,
          },
        );
      }
    },
  );

  server.registerTool(
    "getLangfuseOverview",
    {
      title: "Get Langfuse overview",
      description: GET_LANGFUSE_OVERVIEW_DESCRIPTION,
      inputSchema: z.object({}),
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
    },
    async () => {
      try {
        const llmsTxtContent = await backends.getOverview();
        track("getLangfuseOverview", "success", {
          content_length: llmsTxtContent.length,
        });
        return finish(
          "getLangfuseOverview",
          {},
          {
            content: [{ type: "text" as const, text: llmsTxtContent }],
          },
        );
      } catch (error) {
        track("getLangfuseOverview", "error", {
          error_message: errorMessage(error),
        });
        return finish(
          "getLangfuseOverview",
          {},
          {
            content: [
              {
                type: "text" as const,
                text: `Error fetching Langfuse overview: ${errorMessage(error)}`,
              },
            ],
            isError: true,
          },
        );
      }
    },
  );
};
