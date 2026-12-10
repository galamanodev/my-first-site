import {
  MAX_BODY_LENGTH,
  parseChatRequest,
  truncateReply,
  type ChatResponse,
} from "../../lib/chat";
import { askClaude } from "../../lib/claude";
import { buildSystemPrompt, loadAboutMe } from "../../lib/systemPrompt";

// Response.json with the answer type checked by TypeScript.
function answer(body: ChatResponse, status = 200) {
  return Response.json(body, { status });
}

function invalidRequest() {
  return answer({ error: "invalid_request" }, 400);
}

// Logs only the kind of failure: never the question or the key.
function upstreamError(logLine: string) {
  console.error(logLine);
  return answer({ error: "upstream_error" }, 502);
}

// POST /api/chat
// Receives the conversation and answers the last question with Claude.
// Every check that can reject the request runs first, so a bad request
// never reaches Claude (and never costs money).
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

  let aboutMe: string;
  try {
    aboutMe = await loadAboutMe();
  } catch {
    return upstreamError("Chat: about-me.md could not be read");
  }

  const system = buildSystemPrompt(aboutMe);
  const claude = await askClaude(result.messages, system);
  if (!claude.ok) {
    return upstreamError(
      claude.reason === "no_key"
        ? "Chat: ANTHROPIC_API_KEY is not set"
        : `Chat: Claude request failed (${claude.reason})`,
    );
  }
  return answer({ reply: truncateReply(claude.text) });
}
