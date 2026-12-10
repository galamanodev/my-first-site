import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import ChatWidget from "./ChatWidget";

afterEach(cleanup);

const WELCOME =
  "Hi! I'm Gal's assistant. Ask me about his studies, skills, projects or experience.";

function openChat() {
  fireEvent.click(screen.getByRole("button", { name: "Open chat" }));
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
    expect(screen.getByText(WELCOME)).toBeDefined();
  });

  test("the floating button becomes Close chat while open", () => {
    render(<ChatWidget />);
    openChat();
    expect(screen.queryByRole("button", { name: "Open chat" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Close chat" })).toHaveLength(
      2,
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
});
