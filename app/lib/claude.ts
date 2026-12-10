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

// `reason` is for the server log only: a status code, "refusal", "empty",
// "max_tokens", "connection", "no_key" or "unknown". Never the question or the key.
export type ClaudeResult =
  { ok: true; text: string } | { ok: false; reason: string };

export async function askClaude(
  messages: ChatMessage[],
  system: string,
): Promise<ClaudeResult> {
  // Read the key explicitly, so the server never falls back to some other
  // credential that happens to be on the machine.
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return { ok: false, reason: "no_key" };

  const client = new Anthropic({
    apiKey,
    timeout: TIMEOUT_MS,
    maxRetries: MAX_RETRIES,
  });
  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      // Simple questions about a CV need little thinking: cheaper and faster.
      output_config: { effort: "low" },
      system,
      messages: messages.map(({ role, text }) => ({ role, content: text })),
    });

    if (response.stop_reason === "refusal") {
      return { ok: false, reason: "refusal" };
    }
    // The answer may also hold thinking blocks; only text blocks are the reply.
    const text = response.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("")
      .trim();
    const hitLimit = response.stop_reason === "max_tokens";
    if (!text) return { ok: false, reason: hitLimit ? "max_tokens" : "empty" };
    // A cut-off reply is still sent, but the log shows whether MAX_TOKENS
    // is too low.
    if (hitLimit) console.warn("Chat: reply hit max_tokens");
    return { ok: true, text };
  } catch (error) {
    // The SDK already retried once where it helps (a timeout is a connection
    // error); here we only name the failure.
    if (error instanceof Anthropic.APIError) {
      return { ok: false, reason: String(error.status ?? "connection") };
    }
    return { ok: false, reason: "unknown" };
  }
}
