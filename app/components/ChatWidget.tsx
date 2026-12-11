"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  MAX_MESSAGE_LENGTH,
  lastMessages,
  type ChatMessage,
  type ChatErrorResponse,
  type ChatRole,
} from "../lib/chat";
import ChatMarkdown from "./ChatMarkdown";

const WELCOME_MESSAGE =
  "Hi! I'm Gal's assistant. Ask me about his studies, skills, projects or experience.";
const GENERIC_ERROR = "Sorry, something went wrong. Please try again.";
const TOO_LONG_ERROR = `Your message is too long (max ${MAX_MESSAGE_LENGTH} characters).`;
// The Vercel Firewall answers 429 when one address sends too many questions.
const RATE_LIMIT_ERROR =
  "You're sending messages too quickly. Please wait a minute and try again.";
// Each message has a stable id (used as its React key). The welcome message and
// error bubbles are part of the window, not of the conversation, so they are
// never sent to the server. `streaming` is set on a reply while it arrives.
type Message = {
  id: string;
  role: ChatRole;
  text: string;
  kind?: "welcome" | "error";
  streaming?: boolean;
};

// A new or reset conversation starts with just the welcome message.
const INITIAL_MESSAGES: Message[] = [
  { id: "welcome", role: "assistant", text: WELCOME_MESSAGE, kind: "welcome" },
];

// What /api/chat receives: the conversation so far, as { role, text } only,
// and only its last messages (the screen keeps showing all of them).
function toChatMessages(messages: Message[]): ChatMessage[] {
  return lastMessages(
    messages
      .filter((message) => !message.kind)
      .map(({ role, text }) => ({ role, text })),
  );
}

// Visitor bubbles sit on the right in black; assistant bubbles on the left in grey.
const BUBBLE_STYLES: Record<ChatRole, string> = {
  user: "self-end bg-black text-white dark:bg-white dark:text-black",
  assistant:
    "self-start bg-zinc-100 text-black dark:bg-zinc-800 dark:text-zinc-50",
};
const ERROR_BUBBLE_STYLE =
  "self-start bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200";

function ChatIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className="h-5 w-5"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

// Sends the conversation to /api/chat and reads the reply as it streams in:
// each piece of text is passed to onText. Resolves to null when the reply
// ended normally, or to the text of the error bubble to show after it (after
// whatever text already arrived, if any).
async function askServer(
  conversation: ChatMessage[],
  signal: AbortSignal,
  onText: (text: string) => void,
): Promise<string | null> {
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: conversation }),
      signal,
    });
    // Checked before reading the body: the Firewall's answer is not JSON.
    if (response.status === 429) return RATE_LIMIT_ERROR;
    if (!response.ok || !response.body) {
      const data: Partial<ChatErrorResponse> = await response
        .json()
        .catch(() => ({}));
      return data.error === "too_long" ? TOO_LONG_ERROR : GENERIC_ERROR;
    }

    const reader = response.body.getReader();
    // { stream: true } keeps a letter whose bytes are split between two
    // pieces (Hebrew letters are 2 bytes) until its second half arrives.
    const decoder = new TextDecoder();
    let gotText = false;
    while (true) {
      const { value, done } = await reader.read();
      // Closed while streaming: stop reading the old conversation's reply.
      if (signal.aborted) {
        await reader.cancel();
        return null;
      }
      const text = done
        ? decoder.decode()
        : decoder.decode(value, { stream: true });
      if (text) {
        gotText = true;
        onText(text);
      }
      if (done) break;
    }
    return gotText ? null : GENERIC_ERROR;
  } catch {
    // The network failed, or the stream broke in the middle.
    return GENERIC_ERROR;
  }
}

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState("");
  const [isWaiting, setIsWaiting] = useState(false);
  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  // The request that is waiting for a reply, so closing the chat can cancel it.
  const requestRef = useRef<AbortController | null>(null);
  const dialogId = useId();

  const trimmedInput = input.trim();
  // A reply is streaming in. The … bubble shows only until its first piece.
  const isStreaming = messages.some((message) => message.streaming);
  const showDots = isWaiting && !isStreaming;

  // Keep the newest message (or the … bubble) in view, also as a reply grows.
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages, isWaiting]);

  // Every way of closing goes through here, so the conversation always resets.
  function close() {
    // Cancel a request that is still waiting; its reply belongs to the old conversation.
    requestRef.current?.abort();
    requestRef.current = null;
    setIsOpen(false);
    setMessages(INITIAL_MESSAGES);
    setInput("");
    setIsWaiting(false);
    // The panel is about to disappear, so give focus back to the button that opens it.
    toggleRef.current?.focus();
  }

  // Cancel a waiting request if the widget leaves the page.
  useEffect(() => () => requestRef.current?.abort(), []);

  // An "effect event": the Escape listener below always calls the latest close(),
  // without the effect having to re-run whenever close() changes.
  const closeOnEscape = useEffectEvent(close);

  // While open: focus the input, and let Escape close the chat.
  // The listener is removed when the chat closes or the widget unmounts.
  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeOnEscape();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmedInput || isWaiting) return;

    const question: Message = {
      id: crypto.randomUUID(),
      role: "user",
      text: trimmedInput,
    };
    const conversation = toChatMessages([...messages, question]);
    // Build on the latest list (prev), not the one from this render:
    // messages may change while we wait for the server.
    setMessages((prev) => [...prev, question]);
    setInput("");
    setIsWaiting(true);

    const request = new AbortController();
    requestRef.current = request;
    // The reply bubble is added with the first piece of text, then grows.
    const replyId = crypto.randomUUID();
    const error = await askServer(conversation, request.signal, (text) =>
      setMessages((prev) =>
        prev.some((message) => message.id === replyId)
          ? prev.map((message) =>
              message.id === replyId
                ? { ...message, text: message.text + text }
                : message,
            )
          : [
              ...prev,
              { id: replyId, role: "assistant", text, streaming: true },
            ],
      ),
    );
    // Closed while waiting: the conversation was reset, so drop the answer.
    if (request.signal.aborted) return;
    requestRef.current = null;
    setMessages((prev) => {
      const finished = prev.map((message) =>
        message.id === replyId ? { ...message, streaming: false } : message,
      );
      if (!error) return finished;
      return [
        ...finished,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: error,
          kind: "error",
        },
      ];
    });
    setIsWaiting(false);
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <div
          id={dialogId}
          role="dialog"
          aria-label="Chat with Gal's assistant"
          className="flex w-[85vw] h-[50dvh] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl sm:w-[380px] sm:h-[500px] dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <h2 className="font-semibold text-black dark:text-zinc-50">
              Ask about Gal
            </h2>
            <button
              type="button"
              aria-label="Close chat"
              onClick={close}
              className="rounded-full p-1 text-zinc-500 hover:bg-zinc-100 hover:text-black dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <CloseIcon />
            </button>
          </div>

          {/* role="log" makes screen readers announce new messages politely. */}
          <div
            role="log"
            aria-label="Conversation"
            // Busy while a reply streams in, so it is read once, when complete.
            aria-busy={isStreaming}
            className="flex-1 overflow-y-auto p-4"
          >
            <ul className="flex flex-col gap-2">
              {messages.map((message) => (
                <li
                  key={message.id}
                  data-role={message.role}
                  data-kind={message.kind}
                  // While a reply streams in, screen readers wait and read it
                  // once, instead of announcing every piece.
                  aria-busy={message.streaming}
                  className={`max-w-[80%] rounded-2xl px-3 py-2 break-words ${message.kind === "error" ? ERROR_BUBBLE_STYLE : BUBBLE_STYLES[message.role]}`}
                >
                  {message.kind === "error" ? (
                    <>
                      {/* Error bubbles look different; say so to screen readers too. */}
                      <span className="sr-only">Error: </span>
                      <span>{message.text}</span>
                    </>
                  ) : message.role === "assistant" && !message.kind ? (
                    // Only the bot's replies are Markdown; what the visitor
                    // wrote, and the welcome message, stay plain text.
                    <ChatMarkdown text={message.text} />
                  ) : (
                    message.text
                  )}
                </li>
              ))}
              {showDots && (
                <li
                  data-role="assistant"
                  className={`max-w-[80%] rounded-2xl px-3 py-2 ${BUBBLE_STYLES.assistant}`}
                >
                  <span aria-hidden="true">…</span>
                  <span className="sr-only">{"Gal's assistant is typing"}</span>
                </li>
              )}
            </ul>
            <div ref={listEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800"
          >
            <input
              ref={inputRef}
              type="text"
              aria-label="Message"
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Ask something about Gal…"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              className="min-w-0 flex-1 rounded-full border border-zinc-300 px-4 py-2 text-black outline-none focus:border-black dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-white"
            />
            <button
              type="submit"
              disabled={!trimmedInput || isWaiting}
              className="rounded-full bg-black px-4 py-2 font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              Send
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        ref={toggleRef}
        aria-label={isOpen ? "Close chat" : "Open chat"}
        aria-expanded={isOpen}
        aria-controls={isOpen ? dialogId : undefined}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-black text-white shadow-lg hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
      >
        <ChatIcon />
      </button>
    </div>
  );
}
