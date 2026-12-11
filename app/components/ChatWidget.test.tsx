import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ChatWidget from "./ChatWidget";

// jsdom does not implement scrollIntoView, so we provide a spy for it.
const scrollIntoView = vi.fn();

// The chat window talks to /api/chat with fetch. In these tests fetch is a
// mock: by default it streams back an echo of the question, as plain text.
const fetchMock = vi.fn();

type SentMessage = { role: string; text: string };

function replyTo(question: string) {
  return `You asked: "${question}" — real answers about Gal are coming soon.`;
}

function sentMessages(call: number): SentMessage[] {
  const init = fetchMock.mock.calls[call][1] as RequestInit;
  return JSON.parse(init.body as string).messages;
}

const encoder = new TextEncoder();

// A 200 answer whose body streams these pieces, then ends.
function streamedAnswer(pieces: (string | Uint8Array)[]) {
  return {
    ok: true,
    status: 200,
    body: new ReadableStream<Uint8Array>({
      start(controller) {
        for (const piece of pieces) {
          controller.enqueue(
            typeof piece === "string" ? encoder.encode(piece) : piece,
          );
        }
        controller.close();
      },
    }),
  };
}

function echoServer(_url: string, init: RequestInit) {
  const messages: SentMessage[] = JSON.parse(init.body as string).messages;
  const reply = replyTo(messages[messages.length - 1].text);
  // Two pieces, like a real stream.
  const half = Math.floor(reply.length / 2);
  return Promise.resolve(
    streamedAnswer([reply.slice(0, half), reply.slice(half)]),
  );
}

// The next answer streams only when the test says so: push() sends a piece,
// end() finishes the reply, fail() breaks the stream (like a lost connection).
// cancelled() tells whether the window stopped reading it.
function holdNextStream() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  let cancelled = false;
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
    cancel() {
      cancelled = true;
    },
  });
  fetchMock.mockResolvedValueOnce({ ok: true, status: 200, body });
  // Let the window read what was sent, then render it.
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  return {
    cancelled: () => cancelled,
    push: (text: string) =>
      act(async () => {
        controller.enqueue(encoder.encode(text));
        await settle();
      }),
    end: () =>
      act(async () => {
        controller.close();
        await settle();
      }),
    fail: () =>
      act(async () => {
        controller.error(new TypeError("network error"));
        await settle();
      }),
  };
}

// Makes the next request hang until the returned function is called,
// so a test can look at the window while it waits for the reply.
function holdNextReply() {
  let release = () => {};
  fetchMock.mockImplementationOnce(
    (url: string, init: RequestInit) =>
      new Promise((resolve) => {
        release = () => resolve(echoServer(url, init));
      }),
  );
  return async () => {
    await act(async () => release());
  };
}

beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
  fetchMock.mockReset();
  fetchMock.mockImplementation(echoServer);
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const WELCOME =
  "Hi! I'm Gal's assistant. Ask me about his studies, skills, projects or experience.";

function openChat() {
  fireEvent.click(screen.getByRole("button", { name: "Open chat" }));
}

function type(value: string) {
  fireEvent.change(messageInput(), { target: { value } });
}

function sendButton() {
  return screen.getByRole("button", { name: "Send" }) as HTMLButtonElement;
}

// Sends without waiting for the reply.
function startSending(value: string) {
  type(value);
  fireEvent.click(sendButton());
}

// Sends and waits until the reply is on screen.
async function send(value: string) {
  startSending(value);
  await screen.findByText(replyTo(value.trim()));
}

function messageTexts() {
  return screen.getAllByRole("listitem").map((item) => item.textContent);
}

function messageInput() {
  return screen.getByRole("textbox", { name: "Message" }) as HTMLInputElement;
}

// While open there are two "Close chat" buttons: the X inside the panel
// and the floating button outside it.
function closeButtons() {
  const dialog = screen.getByRole("dialog");
  const buttons = screen.getAllByRole("button", { name: "Close chat" });
  return {
    inside: buttons.filter((button) => dialog.contains(button)),
    outside: buttons.filter((button) => !dialog.contains(button)),
  };
}

function pressEscape() {
  fireEvent.keyDown(document, { key: "Escape" });
}

const closeWays: [string, () => void][] = [
  ["the X button", () => fireEvent.click(closeButtons().inside[0])],
  ["the floating button", () => fireEvent.click(closeButtons().outside[0])],
  ["Escape", pressEscape],
];

describe("ChatWidget", () => {
  test("starts closed with an Open chat button", () => {
    render(<ChatWidget />);
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("opens a dialog with the welcome message", () => {
    render(<ChatWidget />);
    openChat();
    const dialog = screen.getByRole("dialog", {
      name: "Chat with Gal's assistant",
    });
    expect(dialog).toBeDefined();
    expect(messageTexts()).toEqual([WELCOME]);
  });

  test("the floating button becomes Close chat while open", () => {
    render(<ChatWidget />);
    openChat();
    expect(screen.queryByRole("button", { name: "Open chat" })).toBeNull();
    const { inside, outside } = closeButtons();
    expect(inside).toHaveLength(1);
    expect(outside).toHaveLength(1);
  });

  test("the floating button says whether the chat is open, and which panel it controls", () => {
    render(<ChatWidget />);
    const toggle = screen.getByRole("button", { name: "Open chat" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    openChat();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.getAttribute("aria-controls")).toBe(
      screen.getByRole("dialog").id,
    );
  });

  test.each(closeWays)("closes with %s", (_, close) => {
    render(<ChatWidget />);
    openChat();
    close();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
  });

  test("sends the message to POST /api/chat and shows the server's reply", async () => {
    render(<ChatWidget />);
    openChat();
    await send("What did Gal study?");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/chat");
    expect(init.method).toBe("POST");
    expect(messageTexts()).toEqual([
      WELCOME,
      "What did Gal study?",
      replyTo("What did Gal study?"),
    ]);
  });

  test("sends the whole conversation, without the welcome message", async () => {
    render(<ChatWidget />);
    openChat();
    await send("First");
    await send("Second");
    expect(sentMessages(0)).toEqual([{ role: "user", text: "First" }]);
    expect(sentMessages(1)).toEqual([
      { role: "user", text: "First" },
      { role: "assistant", text: replyTo("First") },
      { role: "user", text: "Second" },
    ]);
  });

  test("submitting the form (Enter) sends the message", async () => {
    render(<ChatWidget />);
    openChat();
    type("Hello");
    // Pressing Enter in a form's text field submits the form.
    fireEvent.submit(messageInput());
    await screen.findByText(replyTo("Hello"));
    expect(messageTexts()).toEqual([WELCOME, "Hello", replyTo("Hello")]);
  });

  test("the input is cleared after sending", async () => {
    render(<ChatWidget />);
    openChat();
    await send("Hello");
    expect(messageInput().value).toBe("");
  });

  test("each message gets its own reply, in order", async () => {
    render(<ChatWidget />);
    openChat();
    await send("First");
    await send("Second");
    expect(messageTexts()).toEqual([
      WELCOME,
      "First",
      replyTo("First"),
      "Second",
      replyTo("Second"),
    ]);
  });

  test("the same message twice stays two separate messages", async () => {
    render(<ChatWidget />);
    openChat();
    await send("Hi");
    startSending("Hi");
    // Wait for the second reply: the … bubble disappears when it arrives.
    await vi.waitFor(() => expect(screen.queryByText("…")).toBeNull());
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hi",
      replyTo("Hi"),
      "Hi",
      replyTo("Hi"),
    ]);
  });

  test("empty or whitespace-only messages are not sent and Send is disabled", () => {
    render(<ChatWidget />);
    openChat();
    expect(sendButton().disabled).toBe(true);
    type("   ");
    expect(sendButton().disabled).toBe(true);
    fireEvent.submit(messageInput());
    expect(messageTexts()).toEqual([WELCOME]);
    expect(fetchMock).not.toHaveBeenCalled();
    type("Hi");
    expect(sendButton().disabled).toBe(false);
  });

  test("surrounding spaces are trimmed", async () => {
    render(<ChatWidget />);
    openChat();
    await send("   Hello there   ");
    expect(messageTexts()[1]).toBe("Hello there");
    expect(sentMessages(0)).toEqual([{ role: "user", text: "Hello there" }]);
  });

  test("the input is limited to 500 characters", () => {
    render(<ChatWidget />);
    openChat();
    expect(messageInput().maxLength).toBe(500);
  });

  test("a 500-character message is shown in full", async () => {
    render(<ChatWidget />);
    openChat();
    const long = "a".repeat(500);
    await send(long);
    expect(messageTexts()).toEqual([WELCOME, long, replyTo(long)]);
  });

  test("while waiting, shows only … with a label for screen readers", async () => {
    render(<ChatWidget />);
    openChat();
    const release = holdNextReply();
    startSending("Hello");
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      "…Gal's assistant is typing",
    ]);
    expect(screen.getByText("…").getAttribute("aria-hidden")).toBe("true");
    expect(
      screen
        .getByText("Gal's assistant is typing")
        .classList.contains("sr-only"),
    ).toBe(true);
    expect(messageInput().value).toBe("");
    await release();
  });

  test("the reply takes the place of the dots", async () => {
    render(<ChatWidget />);
    openChat();
    const release = holdNextReply();
    startSending("Hello");
    await release();
    expect(screen.queryByText("…")).toBeNull();
    expect(messageTexts()).toEqual([WELCOME, "Hello", replyTo("Hello")]);
  });

  test("while waiting, Send and Enter are blocked but typing is allowed", async () => {
    render(<ChatWidget />);
    openChat();
    const release = holdNextReply();
    startSending("Hello");
    type("Next question");
    expect(messageInput().value).toBe("Next question");
    expect(sendButton().disabled).toBe(true);
    fireEvent.submit(messageInput());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await release();
  });

  test("sending opens again once the reply arrives", async () => {
    render(<ChatWidget />);
    openChat();
    const release = holdNextReply();
    startSending("Hello");
    type("Next question");
    await release();
    expect(sendButton().disabled).toBe(false);
  });

  const GENERIC_ERROR = "Sorry, something went wrong. Please try again.";
  const TOO_LONG_ERROR = "Your message is too long (max 500 characters).";
  const RATE_LIMIT_ERROR =
    "You're sending messages too quickly. Please wait a minute and try again.";

  // Like the Vercel Firewall: 429 with its own HTML page, not JSON.
  function firewallBlocks() {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 429,
      json: () => Promise.reject(new SyntaxError("Unexpected token <")),
    });
  }

  function serverAnswers(status: number, body: object) {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status,
      json: () => Promise.resolve(body),
    });
  }

  test("a server error shows the generic error bubble", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(500, {});
    startSending("Hello");
    await screen.findByText(GENERIC_ERROR);
    expect(screen.queryByText("…")).toBeNull();
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      `Error: ${GENERIC_ERROR}`,
    ]);
  });

  test("a network failure shows the generic error bubble", async () => {
    render(<ChatWidget />);
    openChat();
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    startSending("Hello");
    await screen.findByText(GENERIC_ERROR);
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      `Error: ${GENERIC_ERROR}`,
    ]);
  });

  test("a 400 too_long answer shows the too-long message", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(400, { error: "too_long" });
    startSending("Hello");
    await screen.findByText(TOO_LONG_ERROR);
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      `Error: ${TOO_LONG_ERROR}`,
    ]);
  });

  test("a 200 answer with no text shows the generic error", async () => {
    render(<ChatWidget />);
    openChat();
    fetchMock.mockResolvedValueOnce(streamedAnswer([]));
    startSending("Hello");
    await screen.findByText(GENERIC_ERROR);
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      `Error: ${GENERIC_ERROR}`,
    ]);
  });

  test("a 502 upstream_error answer (Claude failed) shows the generic error", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(502, { error: "upstream_error" });
    startSending("Hello");
    await screen.findByText(GENERIC_ERROR);
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      `Error: ${GENERIC_ERROR}`,
    ]);
  });

  test("a 400 invalid_request answer shows the generic error", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(400, { error: "invalid_request" });
    startSending("Hello");
    await screen.findByText(GENERIC_ERROR);
  });

  test("an error bubble starts with an Error: label for screen readers", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(500, {});
    startSending("Hello");
    const bubble = (await screen.findByText(GENERIC_ERROR)).closest("li")!;
    const label = bubble.querySelector(".sr-only");
    expect(label?.textContent).toBe("Error: ");
  });

  test("an error bubble is marked as an error", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(500, {});
    startSending("Hello");
    const bubble = await screen.findByText(GENERIC_ERROR);
    expect(bubble.closest("li")?.getAttribute("data-kind")).toBe("error");
  });

  test("after an error, sending opens again", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(500, {});
    startSending("Hello");
    await screen.findByText(GENERIC_ERROR);
    type("Again");
    expect(sendButton().disabled).toBe(false);
  });

  test("error bubbles are not sent in the next request", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(500, {});
    startSending("Hello");
    await screen.findByText(GENERIC_ERROR);
    await send("Hello again");
    expect(sentMessages(1)).toEqual([
      { role: "user", text: "Hello" },
      { role: "user", text: "Hello again" },
    ]);
  });

  // Like the real fetch: the request hangs, and rejects with an AbortError
  // as soon as its signal is aborted.
  function holdNextReplyUntilAborted() {
    fetchMock.mockImplementationOnce(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        }),
    );
  }

  function sentSignal(call: number) {
    return (fetchMock.mock.calls[call][1] as RequestInit).signal;
  }

  test.each(closeWays)(
    "closing with %s while waiting aborts the request",
    (_, close) => {
      render(<ChatWidget />);
      openChat();
      holdNextReplyUntilAborted();
      startSending("Hello");
      expect(sentSignal(0)?.aborted).toBe(false);
      close();
      expect(sentSignal(0)?.aborted).toBe(true);
    },
  );

  test("an aborted request shows no error", async () => {
    render(<ChatWidget />);
    openChat();
    holdNextReplyUntilAborted();
    startSending("Hello");
    pressEscape();
    openChat();
    // Give the rejected request a chance to (wrongly) add an error bubble.
    await act(async () => {});
    expect(screen.queryByText(GENERIC_ERROR)).toBeNull();
    expect(messageTexts()).toEqual([WELCOME]);
  });

  test("a reply that arrives after closing is not shown", async () => {
    render(<ChatWidget />);
    openChat();
    // This mock ignores the abort and answers anyway, like a late reply.
    const release = holdNextReply();
    startSending("Hello");
    pressEscape();
    openChat();
    await release();
    expect(messageTexts()).toEqual([WELCOME]);
  });

  test("after closing while waiting and reopening, sending is open", () => {
    render(<ChatWidget />);
    openChat();
    holdNextReplyUntilAborted();
    startSending("Hello");
    pressEscape();
    openChat();
    expect(screen.queryByText("…")).toBeNull();
    type("New question");
    expect(sendButton().disabled).toBe(false);
  });

  test("sends JSON with a Content-Type header and only the messages", async () => {
    render(<ChatWidget />);
    openChat();
    await send("Hello");
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    expect(Object.keys(JSON.parse(init.body as string))).toEqual(["messages"]);
  });

  test("a late reply from a closed conversation does not end the new one's wait", async () => {
    render(<ChatWidget />);
    openChat();
    const releaseFirst = holdNextReply(); // ignores the abort, answers late
    startSending("First");
    pressEscape();
    openChat();
    const releaseSecond = holdNextReply();
    startSending("Second");
    await releaseFirst();
    // Still waiting for "Second"; the late "First" reply was dropped.
    expect(screen.getByText("…")).toBeDefined();
    expect(sendButton().disabled).toBe(true);
    expect(messageTexts()).toEqual([
      WELCOME,
      "Second",
      "…Gal's assistant is typing",
    ]);
    await releaseSecond();
    expect(messageTexts()).toEqual([WELCOME, "Second", replyTo("Second")]);
  });

  test("each message gets its own key (React reports no duplicate keys)", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    render(<ChatWidget />);
    openChat();
    await send("Hi");
    startSending("Hi");
    await vi.waitFor(() => expect(screen.queryByText("…")).toBeNull());
    const keyWarnings = consoleError.mock.calls.filter((args) =>
      String(args[0]).includes("same key"),
    );
    expect(keyWarnings).toEqual([]);
    consoleError.mockRestore();
  });

  test("an error bubble uses the error style, other bubbles don't", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(500, {});
    startSending("Hello");
    const bubble = await screen.findByText(GENERIC_ERROR);
    expect(bubble.closest("li")?.className).toContain("bg-red-50");
    expect(screen.getByText("Hello").className).not.toContain("bg-red-50");
  });

  test("too-long error bubbles are not sent in the next request", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(400, { error: "too_long" });
    startSending("Hello");
    await screen.findByText(TOO_LONG_ERROR);
    await send("Shorter");
    expect(sentMessages(1)).toEqual([
      { role: "user", text: "Hello" },
      { role: "user", text: "Shorter" },
    ]);
  });

  test("unmounting while waiting aborts the request", () => {
    const { unmount } = render(<ChatWidget />);
    openChat();
    holdNextReplyUntilAborted();
    startSending("Hello");
    unmount();
    expect(sentSignal(0)?.aborted).toBe(true);
  });

  test("shows … until the first text, then one bubble that grows", async () => {
    render(<ChatWidget />);
    openChat();
    const stream = holdNextStream();
    startSending("Hello");
    await act(async () => {});
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      "…Gal's assistant is typing",
    ]);
    await stream.push("Gal studies ");
    expect(screen.queryByText("…")).toBeNull();
    // Markdown drops the space at the end of a paragraph.
    expect(messageTexts()).toEqual([WELCOME, "Hello", "Gal studies"]);
    await stream.push("computer science.");
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      "Gal studies computer science.",
    ]);
    await stream.end();
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      "Gal studies computer science.",
    ]);
  });

  test("Send stays disabled until the stream ends", async () => {
    render(<ChatWidget />);
    openChat();
    const stream = holdNextStream();
    startSending("Hello");
    await stream.push("Gal ");
    type("Next question");
    expect(sendButton().disabled).toBe(true);
    await stream.end();
    expect(sendButton().disabled).toBe(false);
  });

  test("a stream that breaks keeps the partial text and adds the error bubble", async () => {
    render(<ChatWidget />);
    openChat();
    const stream = holdNextStream();
    startSending("Hello");
    await stream.push("Gal studies ");
    await stream.fail();
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      "Gal studies",
      `Error: ${GENERIC_ERROR}`,
    ]);
    type("Again");
    expect(sendButton().disabled).toBe(false);
  });

  test("the partial text is sent as history next time, the error bubble isn't", async () => {
    render(<ChatWidget />);
    openChat();
    const stream = holdNextStream();
    startSending("Hello");
    await stream.push("Gal studies");
    await stream.fail();
    await send("Hello again");
    expect(sentMessages(1)).toEqual([
      { role: "user", text: "Hello" },
      { role: "assistant", text: "Gal studies" },
      { role: "user", text: "Hello again" },
    ]);
  });

  test("closing mid-stream resets, and no later piece appears", async () => {
    render(<ChatWidget />);
    openChat();
    const stream = holdNextStream();
    startSending("Hello");
    await stream.push("Gal studies ");
    expect(sentSignal(0)?.aborted).toBe(false);
    pressEscape();
    expect(sentSignal(0)?.aborted).toBe(true);
    openChat();
    await stream.push("computer science.");
    expect(stream.cancelled()).toBe(true);
    expect(messageTexts()).toEqual([WELCOME]);
    expect(screen.queryByText(GENERIC_ERROR)).toBeNull();
  });

  test("the streaming bubble is aria-busy until it ends", async () => {
    render(<ChatWidget />);
    openChat();
    const stream = holdNextStream();
    startSending("Hello");
    await stream.push("Gal ");
    const bubble = screen.getByText("Gal").closest("li")!;
    expect(bubble.getAttribute("aria-busy")).toBe("true");
    await stream.end();
    expect(bubble.getAttribute("aria-busy")).toBe("false");
  });

  test("Hebrew split in the middle of a letter is shown correctly", async () => {
    render(<ChatWidget />);
    openChat();
    // "גל" is 4 bytes in UTF-8; split it between the two bytes of "ג".
    const bytes = encoder.encode("גל לומד");
    fetchMock.mockResolvedValueOnce(
      streamedAnswer([bytes.slice(0, 1), bytes.slice(1)]),
    );
    startSending("מה גל לומד?");
    await screen.findByText("גל לומד");
  });

  test("a bot reply shows Markdown; the visitor's message and the welcome stay plain text", async () => {
    render(<ChatWidget />);
    openChat();
    fetchMock.mockResolvedValueOnce(
      streamedAnswer(["Gal studies **computer science**."]),
    );
    startSending("Is **this** bold?");
    const strong = await screen.findByText("computer science");
    expect(strong.tagName).toBe("STRONG");
    expect(
      screen.getByText("Is **this** bold?").querySelector("strong"),
    ).toBeNull();
    expect(screen.getByText(WELCOME).querySelector("strong")).toBeNull();
  });

  test("half-finished Markdown is shown as it is, then bold once the marker closes", async () => {
    render(<ChatWidget />);
    openChat();
    const stream = holdNextStream();
    startSending("What does Gal study?");
    await stream.push("Gal studies **comp");
    const bubble = screen.getAllByRole("listitem").at(-1)!;
    expect(bubble.textContent).toContain("**comp");
    expect(bubble.querySelector("strong")).toBeNull();
    await stream.push("uter science**.");
    expect(bubble.querySelector("strong")?.textContent).toBe(
      "computer science",
    );
    expect(bubble.textContent).not.toContain("**");
    await stream.end();
  });

  test("the conversation log is aria-busy while a reply streams in", async () => {
    render(<ChatWidget />);
    openChat();
    const log = screen.getByRole("log", { name: "Conversation" });
    expect(log.getAttribute("aria-busy")).toBe("false");
    const stream = holdNextStream();
    startSending("Hello");
    await stream.push("Gal ");
    expect(log.getAttribute("aria-busy")).toBe("true");
    await stream.end();
    expect(log.getAttribute("aria-busy")).toBe("false");
  });

  test("a broken stream's bubble ends aria-busy false", async () => {
    render(<ChatWidget />);
    openChat();
    const stream = holdNextStream();
    startSending("Hello");
    await stream.push("Gal ");
    const bubble = screen.getByText("Gal").closest("li")!;
    expect(bubble.getAttribute("aria-busy")).toBe("true");
    await stream.fail();
    expect(bubble.getAttribute("aria-busy")).toBe("false");
  });

  test("a long conversation sends only its last messages, starting with a visitor message", async () => {
    render(<ChatWidget />);
    openChat();
    for (let i = 1; i <= 11; i++) await send(`Q${i}`);
    // Before Q11 there were 20 messages (Q1–Q10 and their replies). With Q11
    // that is 21; the last 20 would start with a reply, so it is dropped too.
    const sent = sentMessages(10);
    expect(sent).toHaveLength(19);
    expect(sent[0]).toEqual({ role: "user", text: "Q2" });
    expect(sent.at(-1)).toEqual({ role: "user", text: "Q11" });
  });

  test("error bubbles are not counted: with an error in the middle, exactly 20 messages are sent", async () => {
    render(<ChatWidget />);
    openChat();
    serverAnswers(500, {});
    startSending("Q1");
    await screen.findByText(GENERIC_ERROR);
    for (let i = 2; i <= 11; i++) await send(`Q${i}`);
    // Q1 (no reply, an error bubble instead), Q2–Q10 with replies, then Q11:
    // 20 messages once the error bubble and the welcome are left out.
    const sent = sentMessages(10);
    expect(sent).toHaveLength(20);
    expect(sent[0]).toEqual({ role: "user", text: "Q1" });
    expect(sent.at(-1)).toEqual({ role: "user", text: "Q11" });
    expect(sent.map((m) => m.text)).not.toContain(GENERIC_ERROR);
    expect(sent.map((m) => m.text)).not.toContain(WELCOME);
  });

  test("the screen still shows the whole conversation", async () => {
    render(<ChatWidget />);
    openChat();
    for (let i = 1; i <= 11; i++) await send(`Q${i}`);
    // The welcome message, 11 questions and 11 replies.
    expect(messageTexts()).toHaveLength(23);
    expect(messageTexts()[1]).toBe("Q1");
  });

  test("a 429 answer (too many messages) shows the slow-down bubble", async () => {
    render(<ChatWidget />);
    openChat();
    firewallBlocks();
    startSending("Hello");
    await screen.findByText(RATE_LIMIT_ERROR);
    expect(messageTexts()).toEqual([
      WELCOME,
      "Hello",
      `Error: ${RATE_LIMIT_ERROR}`,
    ]);
    const bubble = screen.getByText(RATE_LIMIT_ERROR).closest("li")!;
    expect(bubble.getAttribute("data-kind")).toBe("error");
    expect(bubble.className).toContain("bg-red-50");
  });

  test("after a 429, Send opens again and the bubble is not sent next time", async () => {
    render(<ChatWidget />);
    openChat();
    firewallBlocks();
    startSending("Hello");
    await screen.findByText(RATE_LIMIT_ERROR);
    type("Again");
    expect(sendButton().disabled).toBe(false);
    await send("Again");
    expect(sentMessages(1)).toEqual([
      { role: "user", text: "Hello" },
      { role: "user", text: "Again" },
    ]);
  });

  test("Escape does nothing while closed", () => {
    render(<ChatWidget />);
    pressEscape();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
  });

  test.each(closeWays)(
    "closing with %s resets the conversation",
    async (_, close) => {
      render(<ChatWidget />);
      openChat();
      await send("Hello");
      type("half-written");
      close();
      openChat();
      expect(messageTexts()).toEqual([WELCOME]);
      expect(messageInput().value).toBe("");
    },
  );

  test("the input is focused when the chat opens", () => {
    render(<ChatWidget />);
    openChat();
    expect(document.activeElement).toBe(messageInput());
  });

  test("scrolls to the latest message", async () => {
    render(<ChatWidget />);
    openChat();
    scrollIntoView.mockClear();
    await send("Hello");
    expect(scrollIntoView).toHaveBeenCalled();
    // It scrolls the anchor right after the message list, not some other element.
    const list = screen.getByRole("list");
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(list.nextElementSibling);
  });

  test("messages are in a log region, so screen readers announce new ones", () => {
    render(<ChatWidget />);
    openChat();
    const log = screen.getByRole("log", { name: "Conversation" });
    expect(log.contains(screen.getByRole("list"))).toBe(true);
  });

  test("visitor and assistant messages are marked by who sent them", async () => {
    render(<ChatWidget />);
    openChat();
    await send("Hello");
    const roles = screen
      .getAllByRole("listitem")
      .map((item) => item.getAttribute("data-role"));
    expect(roles).toEqual(["assistant", "user", "assistant"]);
  });

  test.each(closeWays)(
    "closing with %s moves focus back to the floating button",
    (_, close) => {
      render(<ChatWidget />);
      openChat();
      close();
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Open chat" }),
      );
    },
  );

  test("the input is focused again after closing and reopening", () => {
    render(<ChatWidget />);
    openChat();
    pressEscape();
    openChat();
    expect(document.activeElement).toBe(messageInput());
  });

  test("Escape again after closing keeps the chat closed", () => {
    render(<ChatWidget />);
    openChat();
    pressEscape();
    pressEscape();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
  });
});
