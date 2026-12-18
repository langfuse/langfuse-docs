import { openai, OpenAIResponsesProviderOptions } from "@ai-sdk/openai";
import { streamText, stepCountIs } from "ai";
import { createMCPClient } from "@ai-sdk/mcp";
import {
  observe,
  propagateAttributes,
  startActiveObservation,
  type LangfuseAgent,
} from "@langfuse/tracing";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp";
import { LangfuseClient } from "@langfuse/client";
import { getActiveTraceId } from "@langfuse/tracing";
import { after } from "next/server";
import { flush } from "@/src/instrumentation";
import { context, ROOT_CONTEXT } from "@opentelemetry/api";
import { startSupportCoordinator } from "@/src/supportCoordinator";
import { rateLimit } from "@/lib/rateLimit";
import { parseChatRequest, type ChatRequest } from "./chatRequest";

// Upper bound per model step, including reasoning tokens. The prompt config
// can lower it with `maxOutputTokens`.
const MAX_OUTPUT_TOKENS = 16_000;

// Overrides the managed prompt's `model` config key.
const QA_CHATBOT_MODEL = "gpt-6.1-terra";

// Read-only documentation tools. The MCP server's `submitFeedback` tool posts
// to Slack and must not be reachable from this public endpoint.
const DOCS_TOOL_NAMES = [
  "searchLangfuseDocs",
  "getLangfuseDocsPage",
  "getLangfuseOverview",
] as const;

const jsonError = (error: string, status: number) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const langfuseClient = new LangfuseClient({
  baseUrl: process.env.NEXT_PUBLIC_EU_LANGFUSE_BASE_URL,
  publicKey: process.env.NEXT_PUBLIC_EU_LANGFUSE_PUBLIC_KEY,
  secretKey: process.env.EU_LANGFUSE_SECRET_KEY,
});

const tracedGetPrompt = observe(
  langfuseClient.prompt.get.bind(langfuseClient.prompt),
  { name: "get-langfuse-prompt" },
);

const handler = async (
  { chatHistory, chatId, userId }: ChatRequest,
  coordinator: LangfuseAgent,
) => {
  const inputText = chatHistory[chatHistory.length - 1].content;

  return propagateAttributes(
    {
      traceName: "QA-Chatbot",
      tags: ["qa-chatbot"],
      sessionId: chatId,
      userId,
    },
    async () => {
      coordinator.update({ input: inputText });

      const prompt = await tracedGetPrompt("langfuse-docs-assistant-chat", {
        type: "chat",
      });

      const reasoningSummary = prompt.config.reasoningSummary as
        | "low"
        | "medium"
        | "high"
        | undefined;
      const textVerbosity = prompt.config.textVerbosity as
        | "low"
        | "medium"
        | "high"
        | undefined;
      const reasoningEffort = prompt.config.reasoningEffort as
        | "low"
        | "medium"
        | "high"
        | undefined;

      const compiledPrompt = prompt.compile({}, { chat_history: chatHistory });
      const systemPrompt = compiledPrompt
        .filter((message) => message.role === "system")
        .map((message) => message.content)
        .join("\n\n");
      const modelMessages = compiledPrompt.filter(
        (message) => message.role !== "system",
      );

      const mcpClient = await startActiveObservation(
        "create-mcp-client",
        async () => {
          const mcpUrl = new URL("https://langfuse.com/api/mcp");

          return createMCPClient({
            transport: new StreamableHTTPClientTransport(mcpUrl, {
              sessionId: `qa-chatbot-${crypto.randomUUID()}`,
            }),
          });
        },
      );

      // A disconnected stream can skip onFinish. Close the parent before
      // flushing so a recorded child never points to an unfinished root.
      after(async () => {
        if (coordinator.otelSpan.isRecording()) {
          coordinator.update({
            level: "ERROR",
            statusMessage: "Answer stream interrupted",
          });
          coordinator.end();
        }
        await Promise.allSettled([mcpClient.close(), flush()]);
      });

      const availableTools = await mcpClient.tools();
      const tools = Object.fromEntries(
        DOCS_TOOL_NAMES.flatMap((name) =>
          availableTools[name] ? [[name, availableTools[name]]] : [],
        ),
      );
      const configuredMaxOutputTokens = prompt.config.maxOutputTokens;
      const maxOutputTokens =
        typeof configuredMaxOutputTokens === "number" &&
        Number.isInteger(configuredMaxOutputTokens) &&
        configuredMaxOutputTokens > 0
          ? Math.min(configuredMaxOutputTokens, MAX_OUTPUT_TOKENS)
          : MAX_OUTPUT_TOKENS;

      const result = streamText({
        model: openai(QA_CHATBOT_MODEL),
        providerOptions: {
          openai: {
            reasoningSummary,
            textVerbosity,
            reasoningEffort,
          } satisfies OpenAIResponsesProviderOptions,
        },
        instructions: systemPrompt || undefined,
        messages: modelMessages,
        tools: tools as Parameters<typeof streamText>[0]["tools"],
        stopWhen: stepCountIs(10),
        maxOutputTokens,
        runtimeContext: {
          langfusePrompt: prompt,
        },
        telemetry: {
          functionId: "qa-chatbot",
          includeRuntimeContext: {
            langfusePrompt: true,
          },
        },
        onFinish: (result) => {
          const latestText = Array.isArray((result as any).content)
            ? [...((result as any).content as Array<any>)]
                .reverse()
                .find((part: any) => part?.type === "text")?.text
            : (result as any).content;

          coordinator.update({ output: latestText });
          coordinator.end();
        },
      });

      return result.toUIMessageStreamResponse({
        generateMessageId: () => getActiveTraceId(),
        sendSources: true,
        sendReasoning: true,
      });
    },
  );
};

// Requests are rate limited and validated before a trace is started, so
// rejected requests cost no model call and leave no open observation.
export const POST = async (req: Request) => {
  const { success } = rateLimit(req, { limit: 20, windowMs: 60_000 });
  if (!success) {
    return jsonError("Rate limit exceeded. Please try again later.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  const chatRequest = parseChatRequest(body);
  if (typeof chatRequest === "string") return jsonError(chatRequest, 400);

  return context.with(ROOT_CONTEXT, () =>
    startSupportCoordinator("handle-chatbot-message", (coordinator) =>
      handler(chatRequest, coordinator),
    ),
  );
};

export const maxDuration = 30;
