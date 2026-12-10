"use client";

import { useState } from "react";

const WELCOME_MESSAGE =
  "Hi! I'm Gal's assistant. Ask me about his studies, skills, projects or experience.";

type Message = { role: "user" | "assistant"; text: string };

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

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages] = useState<Message[]>([
    { role: "assistant", text: WELCOME_MESSAGE },
  ]);

  function close() {
    setIsOpen(false);
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <div
          role="dialog"
          aria-label="Chat with Gal's assistant"
          className="flex w-[85vw] h-[50vh] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl sm:w-[380px] sm:h-[500px] dark:border-zinc-800 dark:bg-zinc-950"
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

          <ul className="flex flex-1 flex-col gap-2 overflow-y-auto p-4">
            {messages.map((message, index) => (
              <li
                key={index}
                className={
                  message.role === "user"
                    ? "max-w-[80%] self-end rounded-2xl bg-black px-3 py-2 break-words text-white dark:bg-white dark:text-black"
                    : "max-w-[80%] self-start rounded-2xl bg-zinc-100 px-3 py-2 break-words text-black dark:bg-zinc-800 dark:text-zinc-50"
                }
              >
                {message.text}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        aria-label={isOpen ? "Close chat" : "Open chat"}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-black text-white shadow-lg hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
      >
        <ChatIcon />
      </button>
    </div>
  );
}
