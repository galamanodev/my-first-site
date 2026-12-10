import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import ChatWidget from "./ChatWidget";

// jsdom does not implement scrollIntoView, so we provide a spy for it.
const scrollIntoView = vi.fn();
beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
});
afterEach(cleanup);

const WELCOME =
  "Hi! I'm Gal's assistant. Ask me about his studies, skills, projects or experience.";
const REPLY =
  "Thanks for your message! I'm not connected to AI yet — real answers about Gal are coming soon.";

function openChat() {
  fireEvent.click(screen.getByRole("button", { name: "Open chat" }));
}

function type(value: string) {
  fireEvent.change(messageInput(), {
    target: { value },
  });
}

function send(value: string) {
  type(value);
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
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

  test("sending a message shows it and the fixed reply", () => {
    render(<ChatWidget />);
    openChat();
    send("What did Gal study?");
    expect(messageTexts()).toEqual([WELCOME, "What did Gal study?", REPLY]);
  });

  test("submitting the form (Enter) sends the message", () => {
    render(<ChatWidget />);
    openChat();
    type("Hello");
    // Pressing Enter in a form's text field submits the form.
    fireEvent.submit(messageInput());
    expect(messageTexts()).toEqual([WELCOME, "Hello", REPLY]);
  });

  test("the input is cleared after sending", () => {
    render(<ChatWidget />);
    openChat();
    send("Hello");
    const input = messageInput();
    expect(input.value).toBe("");
  });

  test("each message gets its own reply, in order", () => {
    render(<ChatWidget />);
    openChat();
    send("First");
    send("Second");
    expect(messageTexts()).toEqual([WELCOME, "First", REPLY, "Second", REPLY]);
  });

  test("empty or whitespace-only messages are not sent and Send is disabled", () => {
    render(<ChatWidget />);
    openChat();
    const sendButton = screen.getByRole("button", {
      name: "Send",
    }) as HTMLButtonElement;
    expect(sendButton.disabled).toBe(true);
    type("   ");
    expect(sendButton.disabled).toBe(true);
    fireEvent.submit(messageInput());
    expect(messageTexts()).toEqual([WELCOME]);
    type("Hi");
    expect(sendButton.disabled).toBe(false);
  });

  test("surrounding spaces are trimmed", () => {
    render(<ChatWidget />);
    openChat();
    send("   Hello there   ");
    expect(messageTexts()[1]).toBe("Hello there");
  });

  test("Escape does nothing while closed", () => {
    render(<ChatWidget />);
    pressEscape();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
  });

  test.each(closeWays)(
    "closing with %s resets the conversation",
    (_, close) => {
      render(<ChatWidget />);
      openChat();
      send("Hello");
      type("half-written");
      close();
      openChat();
      expect(messageTexts()).toEqual([WELCOME]);
      const input = messageInput();
      expect(input.value).toBe("");
    },
  );

  test("the input is focused when the chat opens", () => {
    render(<ChatWidget />);
    openChat();
    expect(document.activeElement).toBe(messageInput());
  });

  test("scrolls to the latest message", () => {
    render(<ChatWidget />);
    openChat();
    scrollIntoView.mockClear();
    send("Hello");
    expect(scrollIntoView).toHaveBeenCalled();
    // It scrolls the anchor right after the message list, not some other element.
    const list = screen.getByRole("list");
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(list.nextElementSibling);
  });

  test("messages are in a log region, so screen readers announce new ones", () => {
    render(<ChatWidget />);
    openChat();
    const log = screen.getByRole("log");
    expect(log.contains(screen.getByRole("list"))).toBe(true);
  });

  test("visitor and assistant messages are marked by who sent them", () => {
    render(<ChatWidget />);
    openChat();
    send("Hello");
    const roles = screen
      .getAllByRole("listitem")
      .map((item) => item.getAttribute("data-role"));
    expect(roles).toEqual(["assistant", "user", "assistant"]);
  });

  test("a very long message is shown in full", () => {
    render(<ChatWidget />);
    openChat();
    const long = "a".repeat(5000);
    send(long);
    expect(messageTexts()).toEqual([WELCOME, long, REPLY]);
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
