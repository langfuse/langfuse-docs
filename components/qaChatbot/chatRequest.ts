import { z } from "zod";

// Bounds on what one request may send to the model. The chat UI resends the
// whole conversation on every turn, so only the newest turn is rejected for
// being too long. Older turns that no longer fit are dropped instead, which
// keeps a long conversation usable.
export const MAX_MESSAGES = 200;
export const MAX_MESSAGE_CHARS = 16_000;
export const MAX_HISTORY_CHARS = 64_000;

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

const messageSchema = z.object({
  // The system prompt comes from Langfuse prompt management only. A
  // client-supplied `system` message would otherwise be merged into it.
  role: z.enum(["user", "assistant"]),
  parts: z.array(partSchema).max(1_000),
});

const bodySchema = z.object({
  // Each message is validated after the list is cut to the newest ones.
  messages: z.array(z.unknown()).min(1),
  chatId: optionalId,
  userId: optionalId,
});

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type ChatRequest = {
  chatHistory: ChatTurn[];
  chatId?: string;
  userId?: string;
};

/**
 * Validates the request body and trims the history to the size budget.
 * Returns an error message for a request that must be rejected.
 */
export const parseChatRequest = (body: unknown): ChatRequest | string => {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return "Invalid chat request.";

  const messages = z
    .array(messageSchema)
    .safeParse(parsed.data.messages.slice(-MAX_MESSAGES));
  if (!messages.success) return "Invalid chat request.";

  const turns: ChatTurn[] = messages.data.map((message) => ({
    role: message.role,
    content: message.parts.join(""),
  }));

  const latest = turns[turns.length - 1];
  if (latest.content.length > MAX_MESSAGE_CHARS) {
    return `Messages are limited to ${MAX_MESSAGE_CHARS} characters.`;
  }

  // Keep the newest turns that fit the budget; always keep the latest one.
  const chatHistory: ChatTurn[] = [latest];
  let historyChars = latest.content.length;
  for (let i = turns.length - 2; i >= 0; i--) {
    historyChars += turns[i].content.length;
    if (historyChars > MAX_HISTORY_CHARS) break;
    chatHistory.unshift(turns[i]);
  }
  // A shortened history must still open with a user turn.
  while (chatHistory.length > 1 && chatHistory[0].role === "assistant") {
    chatHistory.shift();
  }

  return {
    chatHistory,
    chatId: parsed.data.chatId,
    userId: parsed.data.userId,
  };
};
