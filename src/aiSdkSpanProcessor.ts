import { trace, type Context, type Span as ApiSpan } from "@opentelemetry/api";
import type { Span, SpanProcessor } from "@opentelemetry/sdk-trace-node";

/**
 * The AI SDK's OpenTelemetry integration names spans after the OTel GenAI
 * semantic conventions: `invoke_agent gpt-5`, `chat gpt-5`, `step 1`, ...
 * Model names and step counters in observation names break Langfuse filters,
 * dashboards, and evaluators as soon as a model is swapped, so rename them to
 * stable, low-cardinality names before the Langfuse processors export them.
 * The model stays available as a separate attribute on the generation.
 */
const AI_SDK_TRACER_SCOPES = new Set(["gen_ai", "ai"]);

export class AiSdkSpanProcessor implements SpanProcessor {
  // The SDK supplies explicit parent contexts. A trace can contain concurrent
  // invocations, and a provider-executed tool can be a child of a chat span.
  private readonly agentNames = new WeakMap<ApiSpan, string>();

  onStart(span: Span, parentContext: Context): void {
    // Only touch spans created by the AI SDK's own tracer. Other GenAI
    // instrumentation uses the same gen_ai.* attributes and must stay as is.
    if (!AI_SDK_TRACER_SCOPES.has(span.instrumentationScope.name)) return;

    const { attributes } = span;
    const operation = attributes["gen_ai.operation.name"];
    if (typeof operation !== "string") return;

    const model = attributes["gen_ai.request.model"];
    const functionId = attributes["gen_ai.agent.name"];

    if (operation === "invoke_agent") {
      if (typeof functionId === "string" && functionId.length > 0) {
        this.agentNames.set(span, functionId);
      }
    } else if (
      operation === "agent_step" ||
      operation === "chat" ||
      operation === "execute_tool"
    ) {
      const parent = trace.getSpan(parentContext);
      const inherited = parent && this.agentNames.get(parent);
      if (inherited && (functionId === undefined || functionId === inherited)) {
        this.agentNames.set(span, inherited);
        if (functionId === undefined) {
          span.setAttribute("gen_ai.agent.name", inherited);
        }
      }
    }

    switch (operation) {
      case "invoke_agent":
        // Outer streamText / generateText span: use the functionId passed via
        // `telemetry: { functionId }`, which describes the step in the app.
        span.updateName(
          typeof functionId === "string" && functionId.length > 0
            ? functionId
            : "invoke-agent",
        );
        break;
      case "chat":
      case "embeddings":
      case "rerank":
        // `chat <model>` -> `chat`
        if (
          typeof model === "string" &&
          span.name === `${operation} ${model}`
        ) {
          span.updateName(operation);
        }
        break;
      case "agent_step":
        // `step 3` -> `step`; the order is visible from the timeline.
        if (/^step \d+$/.test(span.name)) span.updateName("step");
        break;
      default:
        break;
    }
  }

  onEnd(): void {}

  forceFlush(): Promise<void> {
    return Promise.resolve();
  }

  shutdown(): Promise<void> {
    return Promise.resolve();
  }
}
