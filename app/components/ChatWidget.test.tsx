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
  fireEvent.change(screen.getByRole("textbox", { name: "Message" }), {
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
    const closeButtons = screen.getAllByRole("button", { name: "Close chat" });
    const dialog = screen.getByRole("dialog");
    // One is the X inside the panel, the other is the floating button outside it.
    expect(closeButtons.filter((b) => dialog.contains(b))).toHaveLength(1);
    expect(closeButtons.filter((b) => !dialog.contains(b))).toHaveLength(1);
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

  test("closes with the X button", () => {
    render(<ChatWidget />);
    openChat();
    const dialog = screen.getByRole("dialog");
    const closeInDialog = Array.from(dialog.querySelectorAll("button")).find(
      (button) => button.getAttribute("aria-label") === "Close chat",
    );
    fireEvent.click(closeInDialog!);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
  });

  test("closes when clicking the floating button again", () => {
    render(<ChatWidget />);
    openChat();
    const floating = screen
      .getAllByRole("button", { name: "Close chat" })
      .find((button) => !screen.getByRole("dialog").contains(button));
    fireEvent.click(floating!);
    expect(screen.queryByRole("dialog")).toBeNull();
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
    fireEvent.submit(screen.getByRole("textbox", { name: "Message" }));
    expect(messageTexts()).toEqual([WELCOME, "Hello", REPLY]);
  });

  test("the input is cleared after sending", () => {
    render(<ChatWidget />);
    openChat();
    send("Hello");
    const input = screen.getByRole("textbox", {
      name: "Message",
    }) as HTMLInputElement;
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
    fireEvent.submit(screen.getByRole("textbox", { name: "Message" }));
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

  test("Escape closes the chat", () => {
    render(<ChatWidget />);
    openChat();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
  });

  test("Escape does nothing while closed", () => {
    render(<ChatWidget />);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
  });

  const closeWays: [string, () => void][] = [
    [
      "the X button",
      () => {
        const dialog = screen.getByRole("dialog");
        fireEvent.click(
          screen
            .getAllByRole("button", { name: "Close chat" })
            .find((button) => dialog.contains(button))!,
        );
      },
    ],
    [
      "the floating button",
      () => {
        const dialog = screen.getByRole("dialog");
        fireEvent.click(
          screen
            .getAllByRole("button", { name: "Close chat" })
            .find((button) => !dialog.contains(button))!,
        );
      },
    ],
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
  ];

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
      const input = screen.getByRole("textbox", {
        name: "Message",
      }) as HTMLInputElement;
      expect(input.value).toBe("");
    },
  );

  test("the input is focused when the chat opens", () => {
    render(<ChatWidget />);
    openChat();
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "Message" }),
    );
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
    fireEvent.keyDown(document, { key: "Escape" });
    openChat();
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "Message" }),
    );
  });

  test("Escape again after closing keeps the chat closed", () => {
    render(<ChatWidget />);
    openChat();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Open chat" })).toBeDefined();
  });
});
