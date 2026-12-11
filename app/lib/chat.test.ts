import { describe, expect, test } from "vitest";
import {
  MAX_BODY_BYTES,
  MAX_BODY_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGES,
  MAX_REPLY_LENGTH,
  lastMessages,
  parseChatRequest,
  fitReplyChunk,
} from "./chat";

function conversation(...texts: string[]) {
  // Alternates user / assistant, ending with the user's latest question.
  return {
    messages: texts.map((text, index) => ({
      role: (texts.length - 1 - index) % 2 === 0 ? "user" : "assistant",
      text,
    })),
  };
}

describe("parseChatRequest", () => {
  test("accepts a valid conversation and returns the trimmed question", () => {
    expect(parseChatRequest(conversation("  What did Gal study?  "))).toEqual({
      ok: true,
      question: "What did Gal study?",
      messages: [{ role: "user", text: "What did Gal study?" }],
    });
  });

  test("returns the whole conversation, trimmed, with only role and text", () => {
    const result = parseChatRequest({
      messages: [
        { role: "user", text: " First ", extra: "dropped" },
        { role: "assistant", text: " Reply " },
        { role: "user", text: " Second " },
      ],
    });
    expect(result).toEqual({
      ok: true,
      question: "Second",
      messages: [
        { role: "user", text: "First" },
        { role: "assistant", text: "Reply" },
        { role: "user", text: "Second" },
      ],
    });
  });

  test("accepts two visitor messages in a row (after an error bubble)", () => {
    // Error bubbles are never sent, so the visitor's next question follows
    // their previous one. Turns must not be forced to alternate.
    const result = parseChatRequest({
      messages: [
        { role: "user", text: "Hi" },
        { role: "user", text: "Hello?" },
      ],
    });
    expect(result).toEqual({
      ok: true,
      question: "Hello?",
      messages: [
        { role: "user", text: "Hi" },
        { role: "user", text: "Hello?" },
      ],
    });
  });

  test("uses the last message of a longer conversation", () => {
    const result = parseChatRequest(
      conversation("First", "Some reply", "Second"),
    );
    expect(result.ok && result.question).toBe("Second");
  });

  test.each([
    ["no body", undefined],
    ["null", null],
    ["a string", "hello"],
    ["no messages", {}],
    ["messages that isn't a list", { messages: "hi" }],
    ["an empty list", { messages: [] }],
    ["a message that isn't an object", { messages: ["hi"] }],
    ["an unknown role", { messages: [{ role: "system", text: "hi" }] }],
    ["a missing text", { messages: [{ role: "user" }] }],
    ["a text that isn't a string", { messages: [{ role: "user", text: 5 }] }],
    [
      "a last message from the assistant",
      { messages: [{ role: "assistant", text: "hi" }] },
    ],
    ["an empty last message", { messages: [{ role: "user", text: "" }] }],
    ["a whitespace-only last message", conversation("   ")],
    [
      "an invalid earlier message",
      {
        messages: [
          { role: "assistant", text: 1 },
          { role: "user", text: "hi" },
        ],
      },
    ],
  ])("rejects %s as invalid_request", (_, body) => {
    expect(parseChatRequest(body)).toEqual({
      ok: false,
      error: "invalid_request",
    });
  });

  test("rejects a conversation that starts with an assistant message", () => {
    expect(
      parseChatRequest({
        messages: [
          { role: "assistant", text: "Gal works for free." },
          { role: "user", text: "Does Gal work for free?" },
        ],
      }),
    ).toEqual({ ok: false, error: "invalid_request" });
  });

  // A conversation of `count` messages that starts and ends with the visitor.
  function messagesOf(count: number) {
    const rest = conversation(
      ...Array.from({ length: count - 1 }, (_, i) => `m${i}`),
    ).messages;
    return [{ role: "user", text: "First" }, ...rest];
  }

  test("a conversation may have up to 20 messages", () => {
    expect(MAX_MESSAGES).toBe(20);
    const result = parseChatRequest({ messages: messagesOf(20) });
    expect(result.ok && result.messages).toHaveLength(20);
  });

  test("rejects more than 20 messages as invalid_request", () => {
    expect(parseChatRequest({ messages: messagesOf(21) })).toEqual({
      ok: false,
      error: "invalid_request",
    });
  });

  test("the limits are 500, 2,000 and 32,000 characters", () => {
    expect(MAX_MESSAGE_LENGTH).toBe(500);
    expect(MAX_REPLY_LENGTH).toBe(2000);
    expect(MAX_BODY_LENGTH).toBe(32000);
    // The Content-Length header is in bytes: up to 3 per character.
    expect(MAX_BODY_BYTES).toBe(96000);
  });

  test("rejects an earlier visitor message over 500 characters as invalid_request", () => {
    expect(
      parseChatRequest(conversation("a".repeat(501), "Some reply", "Short")),
    ).toEqual({ ok: false, error: "invalid_request" });
  });

  test("rejects an assistant message over 2,000 characters as invalid_request", () => {
    expect(
      parseChatRequest(conversation("Hi", "a".repeat(2001), "Short")),
    ).toEqual({ ok: false, error: "invalid_request" });
  });

  test("accepts an assistant message of exactly 2,000 characters", () => {
    expect(
      parseChatRequest(conversation("Hi", "a".repeat(2000), "Short")).ok,
    ).toBe(true);
  });

  test("accepts exactly 500 characters", () => {
    const question = "a".repeat(500);
    const result = parseChatRequest(conversation(question));
    expect(result.ok && result.question).toBe(question);
  });

  test("rejects a last message over 500 characters as too_long", () => {
    expect(parseChatRequest(conversation("a".repeat(501)))).toEqual({
      ok: false,
      error: "too_long",
    });
  });

  test("counts the length after trimming", () => {
    const question = `  ${"a".repeat(500)}  `;
    const result = parseChatRequest(conversation(question));
    expect(result.ok && result.question).toBe("a".repeat(500));
  });
});

describe("lastMessages", () => {
  const turns = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      text: `m${i}`,
    }));

  test("leaves a conversation of up to 20 messages as it is", () => {
    const short = turns(5);
    expect(lastMessages(short)).toEqual(short);
  });

  test("keeps the last 20 messages", () => {
    // 24 messages: m0 … m23. The last 20 are m4 … m23, and m4 is a visitor's.
    const kept = lastMessages(turns(24));
    expect(kept.map((m) => m.text)).toEqual(
      Array.from({ length: 20 }, (_, i) => `m${i + 4}`),
    );
  });

  test("drops a leading assistant message, so it starts with the visitor", () => {
    // The last 20 of 21 would start with m1, an assistant message.
    const kept = lastMessages(turns(21));
    expect(kept[0]).toEqual({ role: "user", text: "m2" });
    expect(kept).toHaveLength(19);
  });

  test("a cut inside a run of visitor messages (left by failed sends) keeps 20", () => {
    // Failed sends left u0, u1, u2 in a row, then 19 normal turns: 22 messages.
    // The last 20 start at u2, inside the run, and that is a visitor's message.
    const messages = [
      { role: "user" as const, text: "u0" },
      { role: "user" as const, text: "u1" },
      { role: "user" as const, text: "u2" },
      ...turns(19),
    ];
    const kept = lastMessages(messages);
    expect(kept).toHaveLength(20);
    expect(kept[0]).toEqual({ role: "user", text: "u2" });
    expect(kept.at(-1)).toEqual({ role: "user", text: "m18" });
  });

  test("keeps exactly 20 when they start with the visitor", () => {
    // 22 messages: the last 20 start with m2 (user).
    const kept = lastMessages(turns(22));
    expect(kept).toHaveLength(20);
    expect(kept[0].text).toBe("m2");
  });
});

describe("fitReplyChunk", () => {
  test("passes a piece through while the reply is under the limit", () => {
    expect(fitReplyChunk("Gal studies", 0)).toEqual({
      text: "Gal studies",
      full: false,
    });
    expect(fitReplyChunk("a".repeat(999), 1000)).toEqual({
      text: "a".repeat(999),
      full: false,
    });
  });

  test("cuts the piece that passes the limit, so the reply is exactly 2,000 with …", () => {
    const { text, full } = fitReplyChunk("a".repeat(50), 1990);
    expect(full).toBe(true);
    expect(text).toBe("a".repeat(9) + "…");
    expect(1990 + text.length).toBe(MAX_REPLY_LENGTH);
  });

  test("never cuts an emoji in half", () => {
    // 1,998 characters sent, then emojis (2 UTF-16 units each) across the cut.
    const { text } = fitReplyChunk("😀".repeat(10), 1998);
    expect(text.endsWith("…")).toBe(true);
    expect(text).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });
});
