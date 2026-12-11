import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import ChatMarkdown from "./ChatMarkdown";

afterEach(cleanup);

function show(markdown: string) {
  return render(<ChatMarkdown text={markdown} />).container;
}

describe("ChatMarkdown", () => {
  test("bold text is rendered as strong", () => {
    const view = show("Gal studies **computer science**.");
    expect(view.querySelector("strong")?.textContent).toBe("computer science");
  });

  test("dash lines become a bulleted list", () => {
    const view = show("Projects:\n\n- This site\n- A game");
    const items = [...view.querySelectorAll("ul > li")].map(
      (item) => item.textContent,
    );
    expect(items).toEqual(["This site", "A game"]);
  });

  test("numbered lines become a numbered list", () => {
    const view = show("1. First\n2. Second");
    expect(view.querySelectorAll("ol > li")).toHaveLength(2);
  });

  test("a link opens in a new tab with noopener noreferrer", () => {
    const view = show("See [GitHub](https://github.com/galamanodev).");
    const link = view.querySelector("a")!;
    expect(link.textContent).toBe("GitHub");
    expect(link.getAttribute("href")).toBe("https://github.com/galamanodev");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  });

  test("a javascript: link is not kept", () => {
    const view = show("[click](javascript:alert(1))");
    expect(view.querySelector("a")?.getAttribute("href") ?? "").not.toMatch(
      /javascript/i,
    );
  });

  test("HTML from the bot is not rendered as HTML", () => {
    const view = show(
      'Hi <script>alert(1)</script> <img src=x onerror="alert(1)"> <b>bold</b>',
    );
    expect(view.querySelector("script")).toBeNull();
    expect(view.querySelector("img")).toBeNull();
    expect(view.querySelector("b")).toBeNull();
  });

  test("an image in Markdown is not loaded", () => {
    const view = show("![photo](https://example.com/tracker.png)");
    expect(view.querySelector("img")).toBeNull();
  });

  test("unsupported Markdown, like a heading or code, is shown as plain text", () => {
    const view = show("# Title\n\nUse `npm`.");
    expect(view.querySelector("h1")).toBeNull();
    expect(view.querySelector("code")).toBeNull();
    expect(view.textContent).toContain("Title");
    expect(view.textContent).toContain("npm");
  });

  test("is memoized, so bubbles that didn't change aren't parsed again while a reply streams", () => {
    expect((ChatMarkdown as unknown as { $$typeof: symbol }).$$typeof).toBe(
      Symbol.for("react.memo"),
    );
  });
});
