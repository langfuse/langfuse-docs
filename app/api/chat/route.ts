import { ProvideLinksToolSchema } from "@/lib/ai/inkeep-qa-schema";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { convertToModelMessages, streamText, zodSchema } from "ai";
import type { UIMessage } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";

export const maxDuration = 60;

// Type assertions below work around pnpm resolving duplicate copies of
// @ai-sdk/provider and zod, which makes structurally identical types
// appear incompatible to TypeScript.

const ChatBodySchema = z.object({
  messages: z.array(z.any()).max(80),
});

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 40;
type Bucket = { count: number; windowStart: number };
const rateBuckets = new Map<string, Bucket>();

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function allowRequest(ip: string): boolean {
  const now = Date.now();
  const b = rateBuckets.get(ip);
  if (!b || now - b.windowStart > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { count: 1, windowStart: now });
    return true;
  }
  if (b.count >= RATE_MAX_REQUESTS) return false;
  b.count += 1;
  return true;
}

// Pinned because inkeep-qa-sonnet-5-5 answers Langfuse questions far more
// accurately than the inkeep-qa-expert alias. Inkeep retires pinned models;
// when it retired inkeep-qa-sonnet-4 the chat silently returned no answer
// (see #3114). Requests now fall back to inkeep-qa-expert in that case (see
// inkeepFetch); move this to the current Sonnet model when that is logged.
const INKEEP_QA_MODEL = "inkeep-qa-sonnet-5-5";

// Keep this wording in sync with the version that was evaluated; small edits
// changed how often the model hedges instead of answering.
const ANSWER_RULES = `Rules for answering:
- Answer the question directly and completely. Do not ask a question back and do not offer a "general answer".
- If the sources describe what is supported and the thing asked about is not among it, say plainly that Langfuse does not support it, then give the closest supported alternative. Do not write "I can't confirm".
- Include what the user needs to act on the answer: required plan or add-on, required SDK or server version, permission or role, limits and numbers, exact names of settings, environment variables, endpoints and methods, and whether the answer differs between Langfuse Cloud and self-hosted.
- If the question uses a removed or deprecated API, name its current replacement with the import or call.
- When you do arithmetic, compute each step and check the total.`;

// Inkeep's managed alias, which always routes to a supported model.
const INKEEP_FALLBACK_MODEL = "inkeep-qa-expert";

// Inkeep answers a retired model with 400 "Invalid model". Retry that request
// with the managed alias so the chat keeps answering, and log it so the pinned
// model gets updated.
const inkeepFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.status !== 400 || typeof init?.body !== "string") {
    return response;
  }
  const errorText = await response.clone().text();
  if (!errorText.includes("Invalid model")) return response;

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(init.body);
  } catch {
    return response;
  }
  if (body.model === INKEEP_FALLBACK_MODEL) return response;

  console.error(
    `[ask-ai] Inkeep rejected model "${String(body.model)}". Falling back to "${INKEEP_FALLBACK_MODEL}"; update INKEEP_QA_MODEL.`,
  );
  return fetch(input, {
    ...init,
    body: JSON.stringify({ ...body, model: INKEEP_FALLBACK_MODEL }),
  });
};

const inkeep = createOpenAICompatible({
  name: "inkeep",
  apiKey: process.env.INKEEP_BACKEND_API_KEY,
  baseURL: "https://api.inkeep.com/v1",
  fetch: inkeepFetch,
});

export async function POST(req: Request) {
  if (!process.env.INKEEP_BACKEND_API_KEY) {
    return NextResponse.json(
      { error: "Chat is not configured." },
      { status: 503 },
    );
  }

  const ip = clientIp(req);
  if (!allowRequest(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Try again in a minute." },
      { status: 429 },
    );
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = ChatBodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const messages = parsed.data.messages as UIMessage[];

  let modelMessages: Awaited<ReturnType<typeof convertToModelMessages>>;
  try {
    modelMessages = await (convertToModelMessages as Function)(messages, {
      ignoreIncompleteToolCalls: true,
      convertDataPart(part: { type: string; data: unknown }) {
        if (part.type === "data-client")
          return {
            type: "text" as const,
            text: `[Client Context: ${JSON.stringify(part.data)}]`,
          };
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Could not read message history." },
      { status: 400 },
    );
  }

  try {
    const result = streamText({
      model: inkeep(INKEEP_QA_MODEL) as unknown as Parameters<
        typeof streamText
      >[0]["model"],
      system: ANSWER_RULES,
      tools: {
        provideLinks: {
          inputSchema: zodSchema(ProvideLinksToolSchema as any),
        },
      },
      messages: modelMessages,
      toolChoice: "auto",
      // AI SDK 7 emits telemetry by default once an integration is registered;
      // keep the Inkeep proxy untraced as before.
      telemetry: { isEnabled: false },
    });

    return result.toUIMessageStreamResponse();
  } catch {
    return NextResponse.json(
      { error: "Failed to start the assistant." },
      { status: 502 },
    );
  }
}
