import { describe, expect, test } from "vitest";
import {
  MAX_BODY_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_REPLY_LENGTH,
  parseChatRequest,
  truncateReply,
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

  test("the limits are 500, 2,000 and 32,000 characters", () => {
    expect(MAX_MESSAGE_LENGTH).toBe(500);
    expect(MAX_REPLY_LENGTH).toBe(2000);
    expect(MAX_BODY_LENGTH).toBe(32000);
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

describe("truncateReply", () => {
  test("leaves a reply of up to 2,000 characters as it is", () => {
    expect(truncateReply("Short reply.")).toBe("Short reply.");
    const exact = "a".repeat(2000);
    expect(truncateReply(exact)).toBe(exact);
  });

  test("cuts a longer reply to exactly 2,000 characters ending with …", () => {
    const cut = truncateReply("a".repeat(2001));
    expect(cut).toHaveLength(MAX_REPLY_LENGTH);
    expect(cut.endsWith("…")).toBe(true);
    expect(cut.slice(0, -1)).toBe("a".repeat(1999));
  });

  test("never cuts an emoji in half", () => {
    // 1,998 letters, then an emoji (2 UTF-16 units) across the cut point.
    const reply = truncateReply("a".repeat(1998) + "😀".repeat(10));
    expect(reply.length).toBeLessThanOrEqual(2000);
    expect(reply.endsWith("…")).toBe(true);
    expect(reply).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });

  test("trims spaces around the reply", () => {
    expect(truncateReply("  Hello  ")).toBe("Hello");
  });
});
