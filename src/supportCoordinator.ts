import type { streamText } from "ai";
import { startActiveObservation, type LangfuseAgent } from "@langfuse/tracing";

// The coordinator loads the prompt, limits tools and sets the step budget.
// The delegated AI SDK loop keeps its own name on model and tool spans.
export function startSupportCoordinator<T>(
  name: string,
  delegate: (coordinator: LangfuseAgent) => Promise<T>,
) {
  return startActiveObservation(
    name,
    async (coordinator) => {
      coordinator.otelSpan.setAttributes({
        "gen_ai.operation.name": "invoke_agent",
        "gen_ai.agent.name": "support-coordinator",
      });
      try {
        return await delegate(coordinator);
      } catch (error) {
        coordinator.update({
          level: "ERROR",
          statusMessage: "Failed to start the answer stream",
        });
        coordinator.end();
        throw error;
      }
    },
    { asType: "agent", endOnExit: false },
  );
}

export async function finishAnswerStream(
  coordinator: LangfuseAgent,
  stream: Pick<ReturnType<typeof streamText>, "consumeStream">,
) {
  // Next can begin cleanup while the SDK is still delivering its last chunk.
  // Draining the same stream waits for onFinish and the telemetry callbacks.
  await stream.consumeStream();
  if (coordinator.otelSpan.isRecording()) {
    coordinator.update({
      level: "ERROR",
      statusMessage: "Answer stream interrupted",
    });
    coordinator.end();
  }
}
