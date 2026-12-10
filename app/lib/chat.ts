// Shared by the server (/api/chat) and the chat window's input field,
// so the limit can never differ between them.
export const MAX_MESSAGE_LENGTH = 500;

export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; text: string };
export type ChatError = "invalid_request" | "too_long";

export type ParseResult =
  { ok: true; question: string } | { ok: false; error: ChatError };

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const { role, text } = value as Record<string, unknown>;
  return (role === "user" || role === "assistant") && typeof text === "string";
}

/**
 * Checks a request body sent to /api/chat. It must be
 * `{ messages: [{ role, text }, ...] }`, ending with a non-empty question
 * from the user of at most MAX_MESSAGE_LENGTH characters (after trimming).
 * The server never trusts the browser, so every field is checked.
 */
export function parseChatRequest(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "invalid_request" };
  }
  const { messages } = body as Record<string, unknown>;
  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    !messages.every(isChatMessage)
  ) {
    return { ok: false, error: "invalid_request" };
  }

  const last = messages[messages.length - 1];
  const question = last.text.trim();
  if (last.role !== "user" || question === "") {
    return { ok: false, error: "invalid_request" };
  }
  if (question.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, error: "too_long" };
  }
  return { ok: true, question };
}
