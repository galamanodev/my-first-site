import Anthropic from "@anthropic-ai/sdk";
import type { ChatMessage } from "./chat";

// The only file that talks to Claude. To try another model, change MODEL.
const MODEL = "claude-haiku-5-5";
// Caps the cost of one answer and keeps it short (thinking counts too).
const MAX_TOKENS = 1024;

// `reason` is for the server log only: a status code, "refusal", "empty",
// "connection", "no_key" or "unknown". Never the question or the key.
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

  const client = new Anthropic({ apiKey });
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
    if (!text) return { ok: false, reason: "empty" };
    return { ok: true, text };
  } catch (error) {
    // The SDK already retried where it helps; here we only name the failure.
    if (error instanceof Anthropic.APIError) {
      return { ok: false, reason: String(error.status ?? "connection") };
    }
    return { ok: false, reason: "unknown" };
  }
}
