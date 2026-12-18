import assert from "node:assert/strict";
import test from "node:test";
import { ROOT_CONTEXT, trace, type Context } from "@opentelemetry/api";
import {
  InMemorySpanExporter,
  NodeTracerProvider,
  SimpleSpanProcessor,
} from "@opentelemetry/sdk-trace-node";
import { AiSdkSpanProcessor } from "./aiSdkSpanProcessor.ts";

test("model and tool spans belong to their closest named AI SDK invocation", async (t) => {
  const exporter = new InMemorySpanExporter();
  const provider = new NodeTracerProvider({
    spanProcessors: [
      new AiSdkSpanProcessor(),
      new SimpleSpanProcessor(exporter),
    ],
  });
  t.after(() => provider.shutdown());
  const tracer = provider.getTracer("gen_ai");
  const start = (operation: string, parent: Context, name?: string) => {
    const span = tracer.startSpan(
      operation,
      {
        attributes: {
          "gen_ai.operation.name": operation,
          "gen_ai.agent.name": name,
        },
      },
      parent,
    );
    return trace.setSpan(parent, span);
  };

  const root = start("invoke_agent", ROOT_CONTEXT, "support");
  const step = start("agent_step", root);
  const nested = start("invoke_agent", step, "search");
  const anonymous = start("invoke_agent", step);
  const chat = start("chat", step);
  for (const context of [
    chat,
    start("execute_tool", step),
    start("execute_tool", chat),
    start("chat", nested),
    start("chat", anonymous),
    start("execute_tool", step, "explicit"),
  ]) {
    trace.getSpan(context)!.end();
  }
  await provider.forceFlush();
  assert.deepEqual(
    exporter
      .getFinishedSpans()
      .map((span) => span.attributes["gen_ai.agent.name"]),
    ["support", "support", "support", "search", undefined, "explicit"],
  );
});
