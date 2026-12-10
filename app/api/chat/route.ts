import { parseChatRequest } from "../../lib/chat";

// POST /api/chat
// Receives the conversation and answers the last question.
// For now (PR 3) the answer is a mock that echoes the question;
// PR 4 replaces it with a real answer from Claude.
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_request" }, { status: 400 });
  }

  const result = parseChatRequest(body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }

  return Response.json({
    reply: `You asked: "${result.question}" — real answers about Gal are coming soon.`,
  });
}
