import { MAX_BODY_LENGTH, parseChatRequest } from "../../lib/chat";

function invalidRequest() {
  return Response.json({ error: "invalid_request" }, { status: 400 });
}

// POST /api/chat
// Receives the conversation and answers the last question.
// For now (PR 3) the answer is a mock that echoes the question;
// PR 4 replaces it with a real answer from Claude.
export async function POST(request: Request) {
  // Refuse an oversized body before reading it, when the size is announced
  // up front, and again after reading it, since the header can be missing.
  const announced = Number(request.headers.get("content-length"));
  if (announced > MAX_BODY_LENGTH) return invalidRequest();

  const raw = await request.text();
  if (raw.length > MAX_BODY_LENGTH) return invalidRequest();

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return invalidRequest();
  }

  const result = parseChatRequest(body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }

  return Response.json({
    reply: `You asked: "${result.question}" — real answers about Gal are coming soon.`,
  });
}
