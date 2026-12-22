// Shared by the server (/api/chat) and the chat window's input field,
// so the limit can never differ between them.
export const MAX_MESSAGE_LENGTH = 500;
// Limits for the rest of the request, so nobody can send a huge "history"
// (from PR 4 every character of it is sent to Claude and paid for).
export const MAX_REPLY_LENGTH = 2000;
export const MAX_BODY_LENGTH = 32000;
// The Content-Length header counts bytes, not characters: a Hebrew letter is
// 2 bytes in UTF-8 and nothing is more than 3. So the header is checked
// against 3 bytes per character, and the characters themselves after reading.
export const MAX_BODY_BYTES = 3 * MAX_BODY_LENGTH;
// Every message sent is paid for again with each question, so only the last
// MAX_MESSAGES are sent (lastMessages) and the server refuses more.
export const MAX_MESSAGES = 20;

export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; text: string };
export type ChatError = "invalid_request" | "too_long";

// What /api/chat answers when there is no reply to stream: an error code for
// a bad request (400), or "upstream_error" when Claude could not answer (502).
// A reply is streamed as plain text (200) instead.
export type ChatErrorResponse = {
  error: ChatError | "upstream_error" | "chat_disabled";
};

export type ParseResult =
  | { ok: true; question: string; messages: ChatMessage[] }
  | { ok: false; error: ChatError };

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const { role, text } = value as Record<string, unknown>;
  return (role === "user" || role === "assistant") && typeof text === "string";
}

function fitsLimit(message: ChatMessage): boolean {
  const limit = message.role === "user" ? MAX_MESSAGE_LENGTH : MAX_REPLY_LENGTH;
  return message.text.length <= limit;
}

/**
 * Checks a request body sent to /api/chat. It must be
 * `{ messages: [{ role, text }, ...] }`, ending with a non-empty question
 * from the user of at most MAX_MESSAGE_LENGTH characters (after trimming).
 * Earlier messages must fit MAX_MESSAGE_LENGTH (user) or MAX_REPLY_LENGTH
 * (assistant).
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
    messages.length > MAX_MESSAGES ||
    !messages.every(isChatMessage)
  ) {
    return { ok: false, error: "invalid_request" };
  }

  // Work on a clean copy from here on: trimmed, and only role and text, so the
  // next step (Claude, from PR 4) never sees anything else the browser sent.
  const clean = messages.map(({ role, text }) => ({ role, text: text.trim() }));
  // Claude requires the conversation to start with the visitor. The window
  // never sends the welcome message, so only a forged request starts otherwise.
  if (clean[0].role !== "user") {
    return { ok: false, error: "invalid_request" };
  }
  const last = clean[clean.length - 1];
  const question = last.text;
  if (last.role !== "user" || question === "") {
    return { ok: false, error: "invalid_request" };
  }
  if (question.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, error: "too_long" };
  }
  // Earlier messages must fit too. Only the last one gets "too_long", because
  // that is the question the visitor just typed.
  if (!clean.slice(0, -1).every(fitsLimit)) {
    return { ok: false, error: "invalid_request" };
  }
  return { ok: true, question, messages: clean };
}

// The part of the conversation the chat window sends: the last MAX_MESSAGES,
// starting with a visitor message (the server requires that), so a long
// conversation goes on and only forgets its beginning.
export function lastMessages(messages: ChatMessage[]): ChatMessage[] {
  const last = messages.slice(-MAX_MESSAGES);
  return last[0]?.role === "assistant" ? last.slice(1) : last;
}

// Fits the next streamed piece of a reply within MAX_REPLY_LENGTH, given how
// many characters were already sent. The piece that would pass the limit is
// cut and ends with "…" (full: true), so the whole reply is at most
// MAX_REPLY_LENGTH and the next request (which sends it back as history) is
// never rejected. Rarely needed: the bot is told to be brief.
export function fitReplyChunk(
  chunk: string,
  sent: number,
): { text: string; full: boolean } {
  const room = MAX_REPLY_LENGTH - 1 - sent;
  if (chunk.length <= room) return { text: chunk, full: false };
  // An emoji is two UTF-16 units: if the cut falls inside one, drop its
  // first half too, so no broken character shows before the "…".
  const cut = chunk.slice(0, room).replace(/[\uD800-\uDBFF]$/, "");
  return { text: `${cut}…`, full: true };
}
