import { openai, OpenAIResponsesProviderOptions } from "@ai-sdk/openai";
import { streamText, stepCountIs } from "ai";
import { createMCPClient } from "@ai-sdk/mcp";
import {
  observe,
  propagateAttributes,
  startActiveObservation,
  updateActiveObservation,
} from "@langfuse/tracing";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp";
import { LangfuseClient } from "@langfuse/client";
import { getActiveTraceId } from "@langfuse/tracing";
import { after } from "next/server";
import { flush } from "@/src/instrumentation";
import { trace } from "@opentelemetry/api";
import { z } from "zod";
import { rateLimit } from "@/lib/rateLimit";

// Bounds on what one request may send to the model.
const MAX_MESSAGES = 200;
const MAX_MESSAGE_CHARS = 16_000;
// Older turns beyond this budget are dropped, newest kept.
const MAX_HISTORY_CHARS = 64_000;
// Upper bound per model step, including reasoning tokens. The prompt config
// can lower it with `maxOutputTokens`.
const MAX_OUTPUT_TOKENS = 16_000;

// The chat UI sends `chat_<uuid>` and a persisted nanoid such as `u-AbC123`.
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const optionalId = z
  .unknown()
  .optional()
  .transform((value) =>
    typeof value === "string" && ID_PATTERN.test(value) ? value : undefined,
  );

// Only the text parts are used; the UI also echoes back reasoning, tool and
// source parts of earlier answers, which are ignored here.
const partSchema = z
  .looseObject({ type: z.string() })
  .transform((part) =>
    part.type === "text" && typeof part.text === "string" ? part.text : "",
  );

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        // The system prompt comes from Langfuse prompt management only. A
        // client-supplied `system` message would otherwise be merged into it.
        role: z.enum(["user", "assistant"]),
        parts: z.array(partSchema).max(1_000),
      }),
    )
    .min(1)
    .max(MAX_MESSAGES),
  chatId: optionalId,
  userId: optionalId,
});

type ChatTurn = { role: "user" | "assistant"; content: string };
type ChatRequest = {
  chatHistory: ChatTurn[];
  chatId?: string;
  userId?: string;
};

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

/** Validates the request body and trims the history to the size budget. */
const parseChatRequest = (body: unknown): ChatRequest | string => {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return "Invalid chat request.";

  const turns: ChatTurn[] = parsed.data.messages.map((message) => ({
    role: message.role,
    content: message.parts.join(""),
  }));
  if (turns.some((turn) => turn.content.length > MAX_MESSAGE_CHARS)) {
    return `Messages are limited to ${MAX_MESSAGE_CHARS} characters.`;
  }

  // Keep the newest turns that fit the budget; always keep the latest one.
  const chatHistory: ChatTurn[] = [];
  let historyChars = 0;
  for (let i = turns.length - 1; i >= 0; i--) {
    historyChars += turns[i].content.length;
    if (chatHistory.length > 0 && historyChars > MAX_HISTORY_CHARS) break;
    chatHistory.unshift(turns[i]);
  }

  return {
    chatHistory,
    chatId: parsed.data.chatId,
    userId: parsed.data.userId,
  };
};

const langfuseClient = new LangfuseClient({
  baseUrl: process.env.NEXT_PUBLIC_EU_LANGFUSE_BASE_URL,
  publicKey: process.env.NEXT_PUBLIC_EU_LANGFUSE_PUBLIC_KEY,
  secretKey: process.env.EU_LANGFUSE_SECRET_KEY,
});

const tracedGetPrompt = observe(
  langfuseClient.prompt.get.bind(langfuseClient.prompt),
  { name: "get-langfuse-prompt" },
);

const handler = async ({ chatHistory, chatId, userId }: ChatRequest) => {
  const inputText = chatHistory[chatHistory.length - 1].content;

  return propagateAttributes(
    {
      traceName: "QA-Chatbot",
      tags: ["qa-chatbot"],
      sessionId: chatId,
      userId,
    },
    async () => {
      updateActiveObservation({ input: inputText }, { asType: "agent" });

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
        model: openai(String(prompt.config.model)),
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
        onFinish: async (result) => {
          await mcpClient.close();

          const latestText = Array.isArray((result as any).content)
            ? [...((result as any).content as Array<any>)]
                .reverse()
                .find((part: any) => part?.type === "text")?.text
            : (result as any).content;

          updateActiveObservation({ output: latestText }, { asType: "agent" });
          trace.getActiveSpan()?.end();
        },
      });

      after(async () => await flush());

      return result.toUIMessageStreamResponse({
        generateMessageId: () => getActiveTraceId(),
        sendSources: true,
        sendReasoning: true,
      });
    },
  );
};

const observedHandler = observe(handler, {
  name: "handle-chatbot-message",
  endOnExit: false, // end after stream has finished
  asType: "agent",
});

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

  return observedHandler(chatRequest);
};

export const maxDuration = 30;
