import { openai, OpenAIResponsesProviderOptions } from "@ai-sdk/openai";
import { streamText, UIMessage, stepCountIs } from "ai";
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

const MAX_QUESTION_CHARS = 4_000;
const MAX_HISTORY_CHARS = 100_000;

const idSchema = z.string().min(1).max(64);
const bodySchema = z.object({
  messages: z
    .array(
      z
        .object({
          role: z.enum(["user", "assistant"]),
          parts: z.array(z.object({ type: z.string() }).passthrough()),
        })
        .passthrough(),
    )
    .min(1)
    .max(50),
  chatId: idSchema,
  userId: idSchema,
});

const textOf = (message: UIMessage) =>
  message.parts
    .filter((part) => part.type === "text")
    .map((part) => part.text)
    .join("");

const badRequest = (error: string, status = 400) =>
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

export const handler = async (req: Request) => {
  if (!rateLimit(req, { limit: 20, windowMs: 60_000 }).success) {
    return badRequest("Rate limit exceeded. Please try again later.", 429);
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return badRequest("Invalid request.");
  const { chatId, userId } = parsed.data;
  const messages = parsed.data.messages as unknown as UIMessage[];

  const inputText = textOf(messages[messages.length - 1]);
  if (
    inputText.length > MAX_QUESTION_CHARS ||
    messages.reduce((total, message) => total + textOf(message).length, 0) >
      MAX_HISTORY_CHARS
  ) {
    return badRequest("Message is too long.");
  }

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

      const chatHistory = messages.map((msg) => ({
        role: msg.role,
        content: textOf(msg),
      }));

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
          const mcpUrl = new URL("https://langfuse.com/api/mcp", req.url);

          return createMCPClient({
            transport: new StreamableHTTPClientTransport(mcpUrl, {
              sessionId: `qa-chatbot-${crypto.randomUUID()}`,
            }),
          });
        },
      );

      // Never expose the MCP's submitFeedback tool to this public endpoint.
      const { submitFeedback: _submitFeedback, ...tools } =
        await mcpClient.tools();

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

export const POST = observe(handler, {
  name: "handle-chatbot-message",
  endOnExit: false, // end after stream has finished
  asType: "agent",
});

export const maxDuration = 30;
