import assert from "node:assert/strict";
import test from "node:test";
import { LangfuseVercelAiSdkIntegration } from "@langfuse/vercel-ai-sdk";
import { context, ROOT_CONTEXT } from "@opentelemetry/api";
import {
  InMemorySpanExporter,
  NodeTracerProvider,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-node";
import { registerTelemetry, simulateReadableStream, streamText } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { AiSdkSpanProcessor } from "./aiSdkSpanProcessor.ts";
import {
  finishAnswerStream,
  startSupportCoordinator,
} from "./supportCoordinator.ts";

test("the support coordinator delegates to the named AI SDK agent in the same trace", async (t) => {
  const exporter = new InMemorySpanExporter();
  const provider = new NodeTracerProvider({
    spanProcessors: [
      new AiSdkSpanProcessor(),
      new SimpleSpanProcessor(exporter),
    ],
  });
  provider.register();
  t.after(() => provider.shutdown());
  registerTelemetry(new LangfuseVercelAiSdkIntegration());

  await context.with(ROOT_CONTEXT, () =>
    startSupportCoordinator("handle-chatbot-message", async (root) => {
      const result = streamText({
        model: new MockLanguageModelV4({
          doStream: async () => ({
            stream: simulateReadableStream({
              chunks: [
                { type: "text-start", id: "1" },
                { type: "text-delta", id: "1", delta: "hello" },
                { type: "text-end", id: "1" },
                {
                  type: "finish",
                  finishReason: { unified: "stop", raw: "stop" },
                  usage: {
                    inputTokens: {
                      total: 1,
                      noCache: 1,
                      cacheRead: 0,
                      cacheWrite: 0,
                    },
                    outputTokens: { total: 1, text: 1, reasoning: 0 },
                  },
                },
              ],
            }),
          }),
        }),
        prompt: "Hello",
        telemetry: { functionId: "qa-chatbot" },
        onFinish: ({ text }) => {
          root.update({ output: text });
          root.end();
        },
      });
      const response = result.toUIMessageStreamResponse();
      // Cleanup can start before the response has been read.
      await finishAnswerStream(root, result);
      assert.match(await response.text(), /hello/);
    }),
  );

  const spans = exporter.getFinishedSpans();
  const runs = spans.filter(
    (span) => span.attributes["gen_ai.operation.name"] === "invoke_agent",
  );
  assert.equal(runs.length, 2);
  const child = runs.find(
    (span) => span.attributes["gen_ai.agent.name"] === "qa-chatbot",
  );
  const parent = runs.find(
    (span) => span.attributes["gen_ai.agent.name"] === "support-coordinator",
  );
  assert.ok(child && parent);
  assert.notEqual(parent.attributes["langfuse.observation.level"], "ERROR");
  assert.equal(parent.attributes["langfuse.observation.output"], "hello");
  assert.equal(parent.parentSpanContext, undefined);
  assert.equal(child.parentSpanContext?.spanId, parent.spanContext().spanId);
  assert.equal(child.spanContext().traceId, parent.spanContext().traceId);
  assert.equal(
    spans.find((span) => span.name === "chat")?.attributes["gen_ai.agent.name"],
    "qa-chatbot",
  );
});
