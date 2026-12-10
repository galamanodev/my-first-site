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
  type ChatMessage,
  type ChatResponse,
  type ChatRole,
} from "../lib/chat";

const WELCOME_MESSAGE =
  "Hi! I'm Gal's assistant. Ask me about his studies, skills, projects or experience.";
const GENERIC_ERROR = "Sorry, something went wrong. Please try again.";
const TOO_LONG_ERROR = `Your message is too long (max ${MAX_MESSAGE_LENGTH} characters).`;
// Each message has a stable id (used as its React key). The welcome message and
// error bubbles are part of the window, not of the conversation, so they are
// never sent to the server.
type Message = {
  id: string;
  role: ChatRole;
  text: string;
  kind?: "welcome" | "error";
};

// A new or reset conversation starts with just the welcome message.
const INITIAL_MESSAGES: Message[] = [
  { id: "welcome", role: "assistant", text: WELCOME_MESSAGE, kind: "welcome" },
];

// What /api/chat receives: the conversation so far, as { role, text } only.
function toChatMessages(messages: Message[]): ChatMessage[] {
  return messages
    .filter((message) => !message.kind)
    .map(({ role, text }) => ({ role, text }));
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

// Sends the conversation to /api/chat and turns the result into a message:
// the reply, or an error bubble when the server or the network fails.
async function askServer(
  conversation: ChatMessage[],
  signal: AbortSignal,
): Promise<Message> {
  const id = crypto.randomUUID();
  const errorBubble = (text: string): Message => ({
    id,
    role: "assistant",
    text,
    kind: "error",
  });
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: conversation }),
      signal,
    });
    const data: Partial<ChatResponse> = await response.json();
    if (response.ok && "reply" in data && typeof data.reply === "string") {
      return { id, role: "assistant", text: data.reply };
    }
    const tooLong = "error" in data && data.error === "too_long";
    return errorBubble(tooLong ? TOO_LONG_ERROR : GENERIC_ERROR);
  } catch {
    return errorBubble(GENERIC_ERROR);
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

  // Keep the newest message (or the … bubble) in view.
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
    const answer = await askServer(conversation, request.signal);
    // Closed while waiting: the conversation was reset, so drop the answer.
    if (request.signal.aborted) return;
    requestRef.current = null;
    setMessages((prev) => [...prev, answer]);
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
            className="flex-1 overflow-y-auto p-4"
          >
            <ul className="flex flex-col gap-2">
              {messages.map((message) => (
                <li
                  key={message.id}
                  data-role={message.role}
                  data-kind={message.kind}
                  className={`max-w-[80%] rounded-2xl px-3 py-2 break-words ${message.kind === "error" ? ERROR_BUBBLE_STYLE : BUBBLE_STYLES[message.role]}`}
                >
                  {message.kind === "error" ? (
                    <>
                      {/* Error bubbles look different; say so to screen readers too. */}
                      <span className="sr-only">Error: </span>
                      <span>{message.text}</span>
                    </>
                  ) : (
                    message.text
                  )}
                </li>
              ))}
              {isWaiting && (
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
