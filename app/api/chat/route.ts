import {
  MAX_BODY_BYTES,
  MAX_BODY_LENGTH,
  parseChatRequest,
  fitReplyChunk,
  type ChatErrorResponse,
} from "../../lib/chat";
import {
  ClaudeStreamError,
  streamClaude,
  type ReplyChunks,
} from "../../lib/claude";
import { isChatEnabled } from "../../lib/chatSwitch";
import { buildSystemPrompt, loadAboutMe } from "../../lib/systemPrompt";

// Response.json with the error type checked by TypeScript.
function answer(body: ChatErrorResponse, status: number) {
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

// Sends the reply to the visitor as plain text, piece by piece as Claude
// writes it. Stops at MAX_REPLY_LENGTH (and stops Claude). A failure after
// some text ends the stream with an error, so the chat window can tell it
// apart from a reply that finished.
function replyStream(chunks: ReplyChunks, visitor: AbortSignal) {
  const encoder = new TextEncoder();
  let sent = 0;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const next = await chunks.next();
        if (next.done) return controller.close();
        const { text, full } = fitReplyChunk(next.value, sent);
        sent += text.length;
        controller.enqueue(encoder.encode(text));
        if (full) {
          await chunks.return();
          controller.close();
        }
      } catch (error) {
        // A visitor who left is not a failure worth logging.
        if (!visitor.aborted) {
          const reason =
            error instanceof ClaudeStreamError ? error.reason : "unknown";
          console.error(`Chat: Claude stream failed (${reason})`);
        }
        controller.error(error);
      }
    },
    // The visitor closed the chat or left the page: stop Claude.
    async cancel() {
      await chunks.return();
    },
  });
}

// POST /api/chat
// Receives the conversation and streams Claude's answer to the last question.
// Every check that can reject the request runs first, so a bad request
// never reaches Claude (and never costs money).
export async function POST(request: Request) {
  // The chat is switched off (CHAT_ENABLED is not "true"): answer at once,
  // without reading the body or calling Claude.
  if (!isChatEnabled()) return answer({ error: "chat_disabled" }, 503);

  // Refuse an oversized body before reading it, when the size is announced
  // up front (in bytes), and again after reading it (in characters), since
  // the header can be missing.
  const announced = Number(request.headers.get("content-length"));
  if (announced > MAX_BODY_BYTES) return invalidRequest();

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
  const claude = await streamClaude(result.messages, system, request.signal);
  if (!claude.ok) {
    // A visitor who left before the first text is not a failure worth logging.
    if (request.signal.aborted) return answer({ error: "upstream_error" }, 502);
    return upstreamError(
      claude.reason === "no_key"
        ? "Chat: ANTHROPIC_API_KEY is not set"
        : `Chat: Claude request failed (${claude.reason})`,
    );
  }
  return new Response(replyStream(claude.chunks, request.signal), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
