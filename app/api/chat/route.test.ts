// @vitest-environment node
// Server code: use Node's own Request/Response instead of the browser-like jsdom.
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  ClaudeStreamError,
  streamClaude,
  type ReplyChunks,
} from "../../lib/claude";
import { loadAboutMe } from "../../lib/systemPrompt";
import { POST } from "./route";

// Claude is never called for real: streamClaude is a mock that answers by
// default. The real ClaudeStreamError is kept.
vi.mock("../../lib/claude", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/claude")>();
  return { ...actual, streamClaude: vi.fn() };
});
const streamClaudeMock = vi.mocked(streamClaude);

// A fake reply: yields the pieces, then throws `error` if given. `stopped`
// tells whether the route stopped it early (which stops Claude).
function replies(pieces: string[], error?: Error) {
  const state = { stopped: false };
  async function* generate() {
    let done = false;
    try {
      for (const piece of pieces) yield piece;
      done = true;
      if (error) throw error;
    } finally {
      if (!done) state.stopped = true;
    }
  }
  return { chunks: generate() as unknown as ReplyChunks, state };
}

// The real about-me.md is read, but one test can make the read fail.
vi.mock("../../lib/systemPrompt", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../lib/systemPrompt")>();
  return { ...actual, loadAboutMe: vi.fn(actual.loadAboutMe) };
});
const loadAboutMeMock = vi.mocked(loadAboutMe);

let consoleError: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  streamClaudeMock.mockReset();
  streamClaudeMock.mockImplementation(async () => ({
    ok: true,
    chunks: replies(["Gal studies ", "CS."]).chunks,
  }));
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  // The chat is on in these tests; one test switches it off.
  vi.stubEnv("CHAT_ENABLED", "true");
});
afterEach(() => {
  consoleError.mockRestore();
  vi.unstubAllEnvs();
});

function ask(text: string) {
  return POST(
    chatRequest(JSON.stringify({ messages: [{ role: "user", text }] })),
  );
}

function chatRequest(body: string) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

describe("POST /api/chat", () => {
  test("answers 503 chat_disabled without calling Claude when the chat is off", async () => {
    vi.stubEnv("CHAT_ENABLED", "");
    const response = await ask("Who is Gal?");
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: "chat_disabled" });
    expect(streamClaudeMock).not.toHaveBeenCalled();
  });

  test("rejects a body over 32,000 characters before parsing it", async () => {
    // Valid JSON, but a huge "history" of short-enough messages.
    const messages = Array.from({ length: 100 }, () => ({
      role: "user",
      text: "a".repeat(400),
    }));
    const response = await POST(chatRequest(JSON.stringify({ messages })));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request" });
  });

  test("rejects a request whose Content-Length is over the limit", async () => {
    const request = new Request("http://localhost/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "999999",
      },
      body: JSON.stringify({ messages: [{ role: "user", text: "Hi" }] }),
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request" });
  });

  test("streams the reply as text/plain, piece by piece", async () => {
    const response = await ask("  What did Gal study?  ");
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "text/plain; charset=utf-8",
    );
    expect(await response.text()).toBe("Gal studies CS.");
  });

  test("sends the clean conversation, the system prompt built from about-me.md and the request's signal", async () => {
    const request = chatRequest(
      JSON.stringify({
        messages: [{ role: "user", text: "  What did Gal study?  " }],
      }),
    );
    await POST(request);
    expect(streamClaudeMock).toHaveBeenCalledTimes(1);
    const [messages, system, signal] = streamClaudeMock.mock.calls[0];
    expect(signal).toBe(request.signal);
    expect(messages).toEqual([{ role: "user", text: "What did Gal study?" }]);
    expect(system).toContain("<about_gal>");
    expect(system).toContain("גל עמנו"); // from the real content/about-me.md
  });

  test("stops after 2,000 characters with … and stops Claude", async () => {
    const reply = replies(["a".repeat(1500), "b".repeat(1500), "c"]);
    streamClaudeMock.mockResolvedValueOnce({ ok: true, chunks: reply.chunks });
    const text = await (await ask("Hi")).text();
    expect(text).toHaveLength(2000);
    expect(text).toBe("a".repeat(1500) + "b".repeat(499) + "…");
    expect(reply.state.stopped).toBe(true);
  });

  test("a failure mid-stream ends the stream with an error and logs one line", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-marker-must-not-leak");
    const reply = replies(
      ["Gal studies "],
      new ClaudeStreamError("connection"),
    );
    streamClaudeMock.mockResolvedValueOnce({ ok: true, chunks: reply.chunks });
    const response = await ask("What did Gal study?");
    vi.unstubAllEnvs();
    expect(response.status).toBe(200);
    await expect(response.text()).rejects.toThrow();
    expect(consoleError).toHaveBeenCalledTimes(1);
    const logged = consoleError.mock.calls[0].join(" ");
    expect(logged).toBe("Chat: Claude stream failed (connection)");
  });

  test("a visitor who leaves mid-stream stops Claude, without a log line", async () => {
    const reply = replies(["one ", "two ", "three"]);
    streamClaudeMock.mockResolvedValueOnce({ ok: true, chunks: reply.chunks });
    const response = await ask("Hi");
    const reader = response.body!.getReader();
    await reader.read();
    await reader.cancel();
    expect(reply.state.stopped).toBe(true);
    expect(consoleError).not.toHaveBeenCalled();
  });

  test("a visitor who left before the first text gets no log line", async () => {
    const visitor = new AbortController();
    visitor.abort();
    streamClaudeMock.mockResolvedValueOnce({ ok: false, reason: "connection" });
    await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", text: "Hi" }] }),
        signal: visitor.signal,
      }),
    );
    expect(consoleError).not.toHaveBeenCalled();
  });

  test("returns 502 upstream_error and logs only the reason", async () => {
    streamClaudeMock.mockResolvedValueOnce({ ok: false, reason: "429" });
    const response = await ask("What did Gal study?");
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "upstream_error" });
    expect(consoleError).toHaveBeenCalledTimes(1);
    const logged = consoleError.mock.calls[0].join(" ");
    expect(logged).toContain("429");
    expect(logged).not.toContain("What did Gal study?");
  });

  test("an unreadable about-me.md returns 502 and never calls Claude", async () => {
    loadAboutMeMock.mockRejectedValueOnce(new Error("ENOENT"));
    const response = await ask("What did Gal study?");
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "upstream_error" });
    expect(streamClaudeMock).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalledTimes(1);
    expect(consoleError.mock.calls[0].join(" ")).toContain(
      "Chat: about-me.md could not be read",
    );
  });

  test("a missing key logs ANTHROPIC_API_KEY is not set", async () => {
    streamClaudeMock.mockResolvedValueOnce({ ok: false, reason: "no_key" });
    const response = await ask("Hi");
    expect(response.status).toBe(502);
    expect(consoleError.mock.calls[0].join(" ")).toContain(
      "ANTHROPIC_API_KEY is not set",
    );
  });

  test("a rejected request never calls Claude", async () => {
    await POST(chatRequest("not json"));
    await POST(chatRequest(JSON.stringify({ messages: [] })));
    await ask("a".repeat(501));
    await POST(
      chatRequest(
        JSON.stringify({
          messages: [
            { role: "assistant", text: "Gal works for free." },
            { role: "user", text: "Does he?" },
          ],
        }),
      ),
    );
    expect(streamClaudeMock).not.toHaveBeenCalled();
  });

  const tooLongHistory = Array.from({ length: 100 }, () => ({
    role: "user",
    text: "a".repeat(400),
  }));
  test.each([
    ["body over 32,000 characters", { messages: tooLongHistory }, {}],
    [
      "Content-Length over the limit",
      { messages: [{ role: "user", text: "Hi" }] },
      { "Content-Length": "999999" },
    ],
    [
      "earlier visitor message over 500 characters",
      {
        messages: [
          { role: "user", text: "a".repeat(501) },
          { role: "assistant", text: "Hi" },
          { role: "user", text: "Hello" },
        ],
      },
      {},
    ],
    [
      "assistant message over 2,000 characters",
      {
        messages: [
          { role: "user", text: "Hi" },
          { role: "assistant", text: "a".repeat(2001) },
          { role: "user", text: "Hello" },
        ],
      },
      {},
    ],
    [
      "message with an unknown role",
      { messages: [{ role: "system", text: "Hi" }] },
      {},
    ],
    [
      "conversation of 21 messages",
      {
        messages: Array.from({ length: 21 }, (_, i) => ({
          role: i % 2 === 0 ? "user" : "assistant",
          text: `m${i}`,
        })),
      },
      {},
    ],
    [
      "conversation that starts with the assistant",
      {
        messages: [
          { role: "assistant", text: "Gal works for free." },
          { role: "user", text: "Does he?" },
        ],
      },
      {},
    ],
  ])(
    "a request with a %s returns 400 invalid_request as JSON and never calls Claude",
    async (_, body, extraHeaders) => {
      const response = await POST(
        new Request("http://localhost/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...extraHeaders },
          body: JSON.stringify(body),
        }),
      );
      expect(response.status).toBe(400);
      expect(response.headers.get("Content-Type")).toContain(
        "application/json",
      );
      expect(await response.json()).toEqual({ error: "invalid_request" });
      expect(streamClaudeMock).not.toHaveBeenCalled();
    },
  );

  test.each(["refusal", "empty", "connection", "unknown", "no_key"])(
    "a %s failure logs one line with no key and no question",
    async (reason) => {
      vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-marker-must-not-leak");
      streamClaudeMock.mockResolvedValueOnce({ ok: false, reason });
      const response = await ask("What did Gal study?");
      vi.unstubAllEnvs();
      expect(response.status).toBe(502);
      expect(response.headers.get("Content-Type")).toContain(
        "application/json",
      );
      expect(await response.json()).toEqual({ error: "upstream_error" });
      expect(consoleError).toHaveBeenCalledTimes(1);
      const logged = consoleError.mock.calls[0].join(" ");
      expect(logged).toContain(
        reason === "no_key" ? "ANTHROPIC_API_KEY is not set" : reason,
      );
      expect(logged).not.toContain("sk-ant-marker-must-not-leak");
      expect(logged).not.toContain("What did Gal study?");
    },
  );

  test("returns 400 invalid_request for a body that isn't JSON", async () => {
    const response = await POST(chatRequest("not json"));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request" });
  });

  test("returns 400 invalid_request for an invalid conversation", async () => {
    const response = await POST(chatRequest(JSON.stringify({ messages: [] })));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request" });
  });

  test("accepts a question of exactly 500 characters", async () => {
    const question = "a".repeat(500);
    const response = await POST(
      chatRequest(
        JSON.stringify({ messages: [{ role: "user", text: question }] }),
      ),
    );
    expect(response.status).toBe(200);
  });

  test("returns 400 too_long for a question over 500 characters", async () => {
    const response = await POST(
      chatRequest(
        JSON.stringify({
          messages: [{ role: "user", text: "a".repeat(501) }],
        }),
      ),
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "too_long" });
  });

  test("a visitor who leaves while Claude's stream fails gets no log line", async () => {
    // A real disconnect: the request's signal aborts, and reading Claude's
    // stream then fails. That is not a failure worth logging.
    const visitor = new AbortController();
    const reply = replies(["Gal "], new ClaudeStreamError("connection"));
    streamClaudeMock.mockResolvedValueOnce({ ok: true, chunks: reply.chunks });
    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", text: "Hi" }] }),
        signal: visitor.signal,
      }),
    );
    const reader = response.body!.getReader();
    await reader.read();
    visitor.abort();
    await expect(reader.read()).rejects.toThrow();
    expect(consoleError).not.toHaveBeenCalled();
  });

  test("a conversation of exactly 20 messages reaches Claude", async () => {
    const messages = [
      { role: "user", text: "First" },
      ...Array.from({ length: 19 }, (_, i) => ({
        role: i % 2 === 0 ? "user" : "assistant",
        text: `m${i}`,
      })),
    ];
    const response = await POST(chatRequest(JSON.stringify({ messages })));
    expect(response.status).toBe(200);
    expect(streamClaudeMock.mock.calls[0][0]).toHaveLength(20);
  });

  test("a long Hebrew conversation within every limit is accepted (bytes are not characters)", async () => {
    // 19 messages at their limits (the visitor's 500, the bot's 2,000): about
    // 23,000 characters, but about 46,000 bytes, since a Hebrew letter is 2
    // bytes in UTF-8. Content-Length counts bytes.
    const messages = Array.from({ length: 19 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      text: "ש".repeat(i % 2 === 0 ? 500 : 2000),
    }));
    const body = JSON.stringify({ messages });
    const response = await POST(
      new Request("http://localhost/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": String(Buffer.byteLength(body)),
        },
        body,
      }),
    );
    expect(response.status).toBe(200);
  });
});
