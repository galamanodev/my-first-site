// @vitest-environment node
import Anthropic, { APIConnectionTimeoutError } from "@anthropic-ai/sdk";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ClaudeStreamError, streamClaude, type ClaudeStream } from "./claude";

// The real SDK is never called: its client is replaced by a fake whose
// messages.stream is a mock. The SDK's real error classes are kept.
const { stream, constructed } = vi.hoisted(() => ({
  stream: vi.fn(),
  constructed: [] as unknown[],
}));

vi.mock("@anthropic-ai/sdk", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@anthropic-ai/sdk")>();
  class FakeAnthropic {
    static APIError = actual.default.APIError;
    messages = { stream };
    constructor(options: unknown) {
      constructed.push(options);
    }
  }
  return { ...actual, default: FakeAnthropic };
});

const MESSAGES = [{ role: "user" as const, text: "What did Gal study?" }];
const SYSTEM = "You are Gal's assistant.";

// Stream events, shaped like the SDK's.
const text = (value: string) => ({
  type: "content_block_delta",
  index: 0,
  delta: { type: "text_delta", text: value },
});
const thinking = () => ({
  type: "content_block_delta",
  index: 0,
  delta: { type: "thinking_delta", thinking: "" },
});
const stop = (reason: string) => ({
  type: "message_delta",
  delta: { stop_reason: reason },
});

// A fake MessageStream: yields the events, then throws `error` if given.
function claudeStreams(events: object[], error?: Error) {
  const abort = vi.fn();
  stream.mockReturnValueOnce({
    abort,
    async *[Symbol.asyncIterator]() {
      for (const event of events) yield event;
      if (error) throw error;
    },
  });
  return abort;
}

async function readAll(result: ClaudeStream) {
  if (!result.ok) throw new Error(`expected ok, got ${result.reason}`);
  const chunks: string[] = [];
  for await (const chunk of result.chunks) chunks.push(chunk);
  return chunks;
}

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  stream.mockReset();
  constructed.length = 0;
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key-not-real");
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  warn.mockRestore();
});

describe("streamClaude", () => {
  test("streams with Claude Haiku 5.5, max_tokens 1024, effort low, prompt caching and the request's signal", async () => {
    claudeStreams([text("Hi"), stop("end_turn")]);
    const signal = new AbortController().signal;
    await readAll(await streamClaude(MESSAGES, SYSTEM, signal));
    expect(stream).toHaveBeenCalledTimes(1);
    expect(stream.mock.calls[0][0]).toEqual({
      model: "claude-haiku-5-5",
      max_tokens: 1024,
      output_config: { effort: "low" },
      // Two cache marks: one on the instructions + about-me.md, kept even when
      // the conversation is trimmed and shared by every visitor, and one at
      // the end for the conversation so far.
      system: [
        { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
      ],
      messages: [{ role: "user", content: "What did Gal study?" }],
      cache_control: { type: "ephemeral" },
    });
    expect(stream.mock.calls[0][1]).toEqual({ signal });
  });

  test("uses the key from ANTHROPIC_API_KEY, gives up after 20 seconds and retries once", async () => {
    claudeStreams([text("Hi"), stop("end_turn")]);
    await readAll(await streamClaude(MESSAGES, SYSTEM));
    // The SDK default is 10 minutes and 2 retries: far longer than a visitor waits.
    expect(constructed[0]).toEqual({
      apiKey: "test-key-not-real",
      timeout: 20_000,
      maxRetries: 1,
    });
  });

  test("yields the text chunks in order, skipping thinking and leading blanks", async () => {
    claudeStreams([
      thinking(),
      text("\n"),
      text("Gal studies "),
      thinking(),
      text("computer science."),
      stop("end_turn"),
    ]);
    expect(await readAll(await streamClaude(MESSAGES, SYSTEM))).toEqual([
      "Gal studies ",
      "computer science.",
    ]);
  });

  test.each([
    [
      "an API error",
      () =>
        claudeStreams(
          [],
          Anthropic.APIError.generate(429, undefined, "slow", new Headers()),
        ),
      "429",
    ],
    [
      "a connection error",
      () =>
        claudeStreams(
          [],
          Anthropic.APIError.generate(undefined, undefined, "x", undefined),
        ),
      "connection",
    ],
    [
      "a timeout",
      () => claudeStreams([], new APIConnectionTimeoutError()),
      "connection",
    ],
    ["any other error", () => claudeStreams([], new Error("boom")), "unknown"],
    ["a refusal", () => claudeStreams([stop("refusal")]), "refusal"],
    [
      "no text at all",
      () => claudeStreams([thinking(), stop("end_turn")]),
      "empty",
    ],
    [
      "max_tokens with no text",
      () => claudeStreams([thinking(), stop("max_tokens")]),
      "max_tokens",
    ],
  ])(
    "%s before the first text returns its reason",
    async (_, setup, reason) => {
      setup();
      expect(await streamClaude(MESSAGES, SYSTEM)).toEqual({
        ok: false,
        reason,
      });
    },
  );

  test("a failure after the first text is thrown from the chunks with its reason", async () => {
    claudeStreams(
      [text("Gal studies")],
      Anthropic.APIError.generate(undefined, undefined, "x", undefined),
    );
    const result = await streamClaude(MESSAGES, SYSTEM);
    if (!result.ok) throw new Error("expected ok");
    expect(await result.chunks.next()).toEqual({
      value: "Gal studies",
      done: false,
    });
    const error = await result.chunks.next().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ClaudeStreamError);
    expect((error as ClaudeStreamError).reason).toBe("connection");
  });

  test("a refusal after some text is thrown as refusal", async () => {
    claudeStreams([text("Gal "), stop("refusal")]);
    const result = await streamClaude(MESSAGES, SYSTEM);
    if (!result.ok) throw new Error("expected ok");
    await result.chunks.next();
    const error = await result.chunks.next().catch((e: unknown) => e);
    expect((error as ClaudeStreamError).reason).toBe("refusal");
  });

  test("max_tokens after some text keeps the text and logs it", async () => {
    claudeStreams([text("Gal studies"), stop("max_tokens")]);
    expect(await readAll(await streamClaude(MESSAGES, SYSTEM))).toEqual([
      "Gal studies",
    ]);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0].join(" ")).toBe("Chat: reply hit max_tokens");
  });

  test("stopping early aborts the Claude request", async () => {
    const abort = claudeStreams([text("a"), text("b"), stop("end_turn")]);
    const result = await streamClaude(MESSAGES, SYSTEM);
    if (!result.ok) throw new Error("expected ok");
    await result.chunks.return();
    expect(abort).toHaveBeenCalledTimes(1);
  });

  test("a stream read to the end is not aborted", async () => {
    const abort = claudeStreams([text("a"), stop("end_turn")]);
    await readAll(await streamClaude(MESSAGES, SYSTEM));
    expect(abort).not.toHaveBeenCalled();
  });

  // A stream that sends these events and then goes silent, without ending.
  function claudeStalls(events: object[]) {
    const abort = vi.fn();
    stream.mockReturnValueOnce({
      abort,
      async *[Symbol.asyncIterator]() {
        for (const event of events) yield event;
        await new Promise(() => {});
      },
    });
    return abort;
  }

  test("Claude going silent for 15 seconds mid-reply is a timeout, and stops Claude", async () => {
    vi.useFakeTimers();
    try {
      const abort = claudeStalls([text("Gal ")]);
      const result = await streamClaude(MESSAGES, SYSTEM);
      if (!result.ok) throw new Error("expected ok");
      await result.chunks.next(); // "Gal "
      const failure = result.chunks.next().catch((e: unknown) => e);
      await vi.advanceTimersByTimeAsync(14_999);
      expect(abort).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      expect((await failure) as ClaudeStreamError).toMatchObject({
        reason: "timeout",
      });
      expect(abort).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  test("Claude going silent before any text returns timeout", async () => {
    vi.useFakeTimers();
    try {
      claudeStalls([thinking()]);
      const pending = streamClaude(MESSAGES, SYSTEM);
      await vi.advanceTimersByTimeAsync(15_000);
      expect(await pending).toEqual({ ok: false, reason: "timeout" });
    } finally {
      vi.useRealTimers();
    }
  });

  test("a missing ANTHROPIC_API_KEY fails without calling Claude", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await streamClaude(MESSAGES, SYSTEM)).toEqual({
      ok: false,
      reason: "no_key",
    });
    expect(stream).not.toHaveBeenCalled();
    expect(constructed).toHaveLength(0);
  });
});
