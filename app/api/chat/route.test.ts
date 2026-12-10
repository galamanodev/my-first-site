// @vitest-environment node
// Server code: use Node's own Request/Response instead of the browser-like jsdom.
import { describe, expect, test } from "vitest";
import { POST } from "./route";

function chatRequest(body: string) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

describe("POST /api/chat", () => {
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

  test("returns 200 with a reply that echoes the question", async () => {
    const response = await POST(
      chatRequest(
        JSON.stringify({
          messages: [{ role: "user", text: "  What did Gal study?  " }],
        }),
      ),
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      reply:
        'You asked: "What did Gal study?" — real answers about Gal are coming soon.',
    });
  });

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
});
