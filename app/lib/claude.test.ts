// @vitest-environment node
import Anthropic, { APIConnectionTimeoutError } from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { askClaude } from "./claude";

// The real SDK is never called: its client is replaced by a fake whose
// messages.create is a mock. The SDK's real error classes are kept.
const { create, constructed } = vi.hoisted(() => ({
  create: vi.fn(),
  constructed: [] as unknown[],
}));

vi.mock("@anthropic-ai/sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@anthropic-ai/sdk")>();
  class FakeAnthropic {
    static APIError = actual.default.APIError;
    messages = { create };
    constructor(options: unknown) {
      constructed.push(options);
    }
  }
  return { ...actual, default: FakeAnthropic };
});

const MESSAGES = [{ role: "user" as const, text: "What did Gal study?" }];
const SYSTEM = "You are Gal's assistant.";

function claudeReplies(content: object[], stopReason = "end_turn") {
  create.mockResolvedValueOnce({ content, stop_reason: stopReason });
}

beforeEach(() => {
  create.mockReset();
  constructed.length = 0;
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key-not-real");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("askClaude", () => {
  test("calls Claude Haiku 5.5 with max_tokens 1024, effort low, the system prompt and the messages", async () => {
    claudeReplies([{ type: "text", text: "Gal studies CS." }]);
    await askClaude(MESSAGES, SYSTEM);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0]).toEqual({
      model: "claude-haiku-5-5",
      max_tokens: 1024,
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [{ role: "user", content: "What did Gal study?" }],
    });
  });

  test("uses the key from ANTHROPIC_API_KEY", async () => {
    claudeReplies([{ type: "text", text: "Hi" }]);
    await askClaude(MESSAGES, SYSTEM);
    expect(constructed[0]).toMatchObject({ apiKey: "test-key-not-real" });
  });

  test("gives up after 20 seconds and retries once", async () => {
    claudeReplies([{ type: "text", text: "Hi" }]);
    await askClaude(MESSAGES, SYSTEM);
    // The SDK default is 10 minutes and 2 retries: far longer than a visitor waits.
    expect(constructed[0]).toEqual({
      apiKey: "test-key-not-real",
      timeout: 20_000,
      maxRetries: 1,
    });
  });

  test("a timeout returns connection as the reason", async () => {
    create.mockRejectedValueOnce(new APIConnectionTimeoutError());
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "connection",
    });
  });

  test("returns the text, joining text blocks and skipping thinking", async () => {
    claudeReplies([
      { type: "thinking", thinking: "" },
      { type: "text", text: "Gal studies " },
      { type: "text", text: "computer science." },
    ]);
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: true,
      text: "Gal studies computer science.",
    });
  });

  test("a reply cut by max_tokens still returns its text, and logs it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    claudeReplies([{ type: "text", text: "Gal studies" }], "max_tokens");
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: true,
      text: "Gal studies",
    });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0].join(" ")).toBe("Chat: reply hit max_tokens");
    warn.mockRestore();
  });

  test("max_tokens with no text names max_tokens as the reason", async () => {
    claudeReplies([{ type: "thinking", thinking: "" }], "max_tokens");
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "max_tokens",
    });
  });

  test("an API error returns its status as the reason", async () => {
    create.mockRejectedValueOnce(
      Anthropic.APIError.generate(429, undefined, "slow down", new Headers()),
    );
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "429",
    });
  });

  test("a connection error returns connection as the reason", async () => {
    create.mockRejectedValueOnce(
      Anthropic.APIError.generate(undefined, undefined, "offline", undefined),
    );
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "connection",
    });
  });

  test("any other error is a failure", async () => {
    create.mockRejectedValueOnce(new Error("boom"));
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "unknown",
    });
  });

  test("a refusal is a failure", async () => {
    claudeReplies([{ type: "text", text: "I can't help." }], "refusal");
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "refusal",
    });
  });

  test("a reply with no text is a failure", async () => {
    claudeReplies([{ type: "thinking", thinking: "" }]);
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "empty",
    });
  });

  test("a missing ANTHROPIC_API_KEY fails without calling Claude", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await askClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "no_key",
    });
    expect(create).not.toHaveBeenCalled();
    expect(constructed).toHaveLength(0);
  });
});
