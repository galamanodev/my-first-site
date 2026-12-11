import Anthropic from "@anthropic-ai/sdk";
import type { ChatMessage } from "./chat";

// The only file that talks to Claude. To try another model, change MODEL.
const MODEL = "claude-haiku-5-5";
// Caps the cost of one answer and keeps it short (thinking counts too).
const MAX_TOKENS = 1024;
// The SDK waits up to 10 minutes and retries twice by default. A visitor
// won't wait that long, and the server is billed while it waits.
const TIMEOUT_MS = 20_000;
const MAX_RETRIES = 1;
// TIMEOUT_MS only covers the wait for Claude to start answering. Once the
// answer streams, Claude may go silent: give up after this long without a piece.
const IDLE_TIMEOUT_MS = 15_000;

// The reply, piece by piece. Calling return() stops Claude early.
export type ReplyChunks = AsyncIterable<string> & {
  next(): Promise<IteratorResult<string, void>>;
  return(): Promise<IteratorResult<string, void>>;
};

// `reason` is for the server log only: a status code, "refusal", "empty",
// "max_tokens", "connection", "timeout", "no_key" or "unknown". Never the question or the key.
export type ClaudeStream =
  { ok: true; chunks: ReplyChunks } | { ok: false; reason: string };

// Thrown from `chunks` when Claude fails after some text was already sent.
export class ClaudeStreamError extends Error {
  constructor(readonly reason: string) {
    super(`Claude stream failed (${reason})`);
  }
}

// Names a failure for the log. The SDK already retried once where it helps
// (a timeout is a connection error).
function reasonFor(error: unknown): string {
  if (error instanceof ClaudeStreamError) return error.reason;
  if (error instanceof Anthropic.APIError) {
    return String(error.status ?? "connection");
  }
  return "unknown";
}

type MessageStream = ReturnType<Anthropic["messages"]["stream"]>;

// The next stream event, or a "timeout" failure when none arrives in time.
async function nextEvent<T>(
  events: AsyncIterator<T>,
): Promise<IteratorResult<T>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const silence = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new ClaudeStreamError("timeout")),
      IDLE_TIMEOUT_MS,
    );
  });
  try {
    return await Promise.race([events.next(), silence]);
  } finally {
    clearTimeout(timer);
  }
}

// The text of Claude's answer, piece by piece as it is written. Thinking and
// leading blank pieces are skipped. Stopping early (the visitor left, or the
// reply is long enough), a failure or a silent Claude aborts the request, so
// no more tokens are paid for.
async function* textOf(stream: MessageStream) {
  let sawText = false;
  let stopReason: string | null = null;
  let finished = false;
  const events: AsyncIterator<Anthropic.MessageStreamEvent> =
    stream[Symbol.asyncIterator]();
  try {
    while (true) {
      const next = await nextEvent(events);
      if (next.done) break;
      const event = next.value;
      if (event.type === "message_delta") {
        stopReason = event.delta.stop_reason;
      } else if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta" &&
        (sawText || event.delta.text.trim())
      ) {
        sawText = true;
        yield event.delta.text;
      }
    }
    finished = true;
  } catch (error) {
    throw new ClaudeStreamError(reasonFor(error));
  } finally {
    if (!finished) stream.abort();
  }

  if (stopReason === "refusal") throw new ClaudeStreamError("refusal");
  const hitLimit = stopReason === "max_tokens";
  if (!sawText) throw new ClaudeStreamError(hitLimit ? "max_tokens" : "empty");
  // A cut-off reply is still sent, but the log shows whether MAX_TOKENS
  // is too low.
  if (hitLimit) console.warn("Chat: reply hit max_tokens");
}

// Starts Claude's answer and waits for its first piece of text, so a failure
// before any text can still be answered as a plain error (502).
export async function streamClaude(
  messages: ChatMessage[],
  system: string,
  signal?: AbortSignal,
): Promise<ClaudeStream> {
  // Read the key explicitly, so the server never falls back to some other
  // credential that happens to be on the machine.
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return { ok: false, reason: "no_key" };

  const client = new Anthropic({
    apiKey,
    timeout: TIMEOUT_MS,
    maxRetries: MAX_RETRIES,
  });
  const chunks = textOf(
    client.messages.stream(
      {
        model: MODEL,
        max_tokens: MAX_TOKENS,
        // Simple questions about a CV need little thinking: cheaper and faster.
        output_config: { effort: "low" },
        // Cache mark on the instructions + about-me.md: they stay cached even
        // after a long conversation is trimmed, and every visitor shares them.
        system: [
          { type: "text", text: system, cache_control: { type: "ephemeral" } },
        ],
        messages: messages.map(({ role, text }) => ({ role, content: text })),
        // Second cache mark, at the end: the conversation so far is kept for
        // 5 minutes, so the next question in the same chat reads it (with the
        // instructions) for a tenth of the price.
        cache_control: { type: "ephemeral" },
      },
      { signal },
    ),
  );

  let first: IteratorResult<string>;
  try {
    first = await chunks.next();
  } catch (error) {
    return { ok: false, reason: reasonFor(error) };
  }
  // textOf throws when there is no text, so `first` always holds some.
  let firstText = first.done ? null : first.value;
  const reply: ReplyChunks = {
    async next() {
      if (firstText === null) return chunks.next();
      const value = firstText;
      firstText = null;
      return { value, done: false };
    },
    // Also works before the first piece is read: stops Claude right away.
    return() {
      firstText = null;
      return chunks.return();
    },
    [Symbol.asyncIterator]() {
      return reply;
    },
  };
  return { ok: true, chunks: reply };
}
