import OpenAI from "openai";
import {
  observe,
  propagateAttributes,
  updateActiveObservation,
  getActiveTraceId,
} from "@langfuse/tracing";
import { LangfuseMedia } from "@langfuse/core";
import { after } from "next/server";
import { context, trace } from "@opentelemetry/api";
import { flush } from "@/src/instrumentation";
import { rateLimit } from "@/lib/rateLimit";
import { buildDemoTraceUrl } from "@/lib/demo-trace";

let _openai: OpenAI | null = null;
const getOpenAI = () => (_openai ??= new OpenAI());

const MAX_PROMPT_CHARS = 1_000;
const PROMPT_ERROR = `A prompt of up to ${MAX_PROMPT_CHARS} characters is required.`;

const handler = async (req: Request) => {
  const { success } = rateLimit(req, { limit: 3, windowMs: 60_000 });
  if (!success) {
    return new Response(
      JSON.stringify({
        error:
          "Rate limit exceeded. Image generation is limited to 3 per minute. Please try again later.",
      }),
      { status: 429, headers: { "Content-Type": "application/json" } },
    );
  }

  const body = await req.json().catch(() => null);
  const prompt: unknown = body?.prompt;
  const userId: string | undefined =
    typeof body?.userId === "string" && body.userId.length <= 64
      ? body.userId
      : undefined;

  if (
    typeof prompt !== "string" ||
    prompt.trim().length === 0 ||
    prompt.length > MAX_PROMPT_CHARS
  ) {
    return new Response(JSON.stringify({ error: PROMPT_ERROR }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  return propagateAttributes(
    {
      traceName: "Image-Generator",
      tags: ["image-generator"],
      userId,
    },
    async () => {
      const traceId = getActiveTraceId();
      const activeSpan = trace.getActiveSpan();
      const rootObservationId = activeSpan?.spanContext().spanId;
      const runWithActiveSpan = <T>(fn: () => T) =>
        activeSpan
          ? context.with(trace.setSpan(context.active(), activeSpan), fn)
          : fn();

      runWithActiveSpan(() => {
        updateActiveObservation({ input: prompt });
      });

      try {
        const result = await getOpenAI().images.generate({
          model: "gpt-image-2.5-flare",
          prompt,
          size: "1024x1024",
          quality: "low",
        });

        const imageData = result.data?.[0]?.b64_json;
        if (!imageData) {
          throw new Error("No image data returned");
        }

        const imageMedia = new LangfuseMedia({
          contentBytes: Buffer.from(imageData, "base64"),
          contentType: "image/png",
          source: "bytes",
        });

        const usage = (result as any).usage as
          | {
              input_tokens?: number;
              output_tokens?: number;
              total_tokens?: number;
            }
          | undefined;

        runWithActiveSpan(() => {
          updateActiveObservation(
            {
              input: prompt,
              output: imageMedia,
              model: "gpt-image-2.5-flare",
              modelParameters: {
                size: "1024x1024",
                quality: "low",
              },
              ...(usage && {
                usageDetails: {
                  input_tokens: usage.input_tokens ?? 0,
                  output_tokens: usage.output_tokens ?? 0,
                  total: usage.total_tokens ?? 0,
                },
              }),
            },
            { asType: "generation" },
          );
          activeSpan?.end();
        });

        let traceUrl = buildDemoTraceUrl();
        try {
          await flush();
          traceUrl = buildDemoTraceUrl({
            traceId,
            observationId: rootObservationId,
          });
        } catch (error) {
          console.warn("Failed to build demo trace link", error);
        }

        return new Response(
          JSON.stringify({
            image: { base64: imageData, mediaType: "image/png" },
            traceId,
            traceUrl,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      } catch (err) {
        after(async () => await flush());

        return new Response(
          JSON.stringify({
            error:
              err instanceof Error ? err.message : "Failed to generate image",
          }),
          { status: 500, headers: { "Content-Type": "application/json" } },
        );
      }
    },
  );
};

export const POST = observe(handler, {
  name: "image-generator",
  asType: "generation",
  captureOutput: false,
  endOnExit: false,
});

export const maxDuration = 60;
