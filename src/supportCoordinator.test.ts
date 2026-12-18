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
import { startSupportCoordinator } from "./supportCoordinator.ts";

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
    startSupportCoordinator("FAQ-bot", async (root) => {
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
        telemetry: { functionId: "faq-answer" },
      });
      assert.equal(await result.text, "hello");
      root.end();
    }),
  );

  const spans = exporter.getFinishedSpans();
  const runs = spans.filter(
    (span) => span.attributes["gen_ai.operation.name"] === "invoke_agent",
  );
  assert.deepEqual(
    runs.map((span) => span.attributes["gen_ai.agent.name"]),
    ["faq-answer", "support-coordinator"],
  );
  const [child, parent] = runs;
  assert.equal(parent.parentSpanContext, undefined);
  assert.equal(child.parentSpanContext?.spanId, parent.spanContext().spanId);
  assert.equal(child.spanContext().traceId, parent.spanContext().traceId);
  assert.equal(
    spans.find((span) => span.name === "chat")?.attributes["gen_ai.agent.name"],
    "faq-answer",
  );
});
