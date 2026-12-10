import {
  MAX_BODY_LENGTH,
  parseChatRequest,
  type ChatResponse,
} from "../../lib/chat";

// Response.json with the answer type checked by TypeScript.
function answer(body: ChatResponse, status = 200) {
  return Response.json(body, { status });
}

function invalidRequest() {
  return answer({ error: "invalid_request" }, 400);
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
    return answer({ error: result.error }, 400);
  }

  return answer({
    reply: `You asked: "${result.question}" — real answers about Gal are coming soon.`,
  });
}
