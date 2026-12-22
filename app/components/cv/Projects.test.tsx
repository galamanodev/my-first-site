import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Projects from "./Projects";

afterEach(cleanup);

// Approved by Gal word for word on 2026-12-12.
const DESCRIPTION =
  "This site, built during the AIDD (AI-Driven Development) workshop with Claude Code. A CV page with an AI chatbot in the corner that answers questions about me: it runs on the Claude API, streams its answers, and is protected by rate and usage limits. Every change went through a small pull request with automated tests.";

function card() {
  return screen.getByRole("figure", {
    name: "Project: Personal Portfolio + AI Chat",
  });
}

function codeText() {
  render(<Projects />);
  return (card().querySelector("pre") as HTMLElement).textContent ?? "";
}

test("the section is the Projects section, titled Projects", () => {
  const { container } = render(<Projects />);
  const section = container.querySelector("section#projects") as HTMLElement;
  expect(section).toBeTruthy();
  const heading = screen.getByRole("heading", { level: 2 });
  expect(heading.textContent).toBe("Projects");
  expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
});

test("shows exactly one project card, titled in its header", () => {
  render(<Projects />);
  expect(screen.getAllByRole("figure")).toHaveLength(1);
  expect(within(card()).getByRole("heading", { level: 3 }).textContent).toBe(
    "Personal Portfolio + AI Chat",
  );
});

test("the code starts with const project = { and ends with };", () => {
  const text = codeText();
  expect(text).toMatch(/^const project = \{/);
  expect(text.trimEnd()).toMatch(/\};$/);
});

test("has exactly these fields, in this order", () => {
  const fields = codeText()
    .split("\n")
    .map((line) => /^ {2}(\w+):/.exec(line)?.[1])
    .filter(Boolean);
  expect(fields).toEqual(["name", "tools", "myRole", "description"]);
});

test("name, role and description are word for word", () => {
  const text = codeText().replace(/\s+/g, " ");
  expect(text).toContain('name: "Personal Portfolio + AI Chat",');
  expect(text).toContain('myRole: "Solo Developer",');
  expect(text).toContain(`description: "${DESCRIPTION}",`);
});

test("lists the tools in order", () => {
  const tools = [
    "Next.js",
    "React",
    "TypeScript",
    "Tailwind",
    "Claude API",
    "Vitest",
    "GitHub Actions",
    "Vercel",
  ];
  expect(codeText().replace(/\s+/g, "")).toContain(
    `tools:[${tools.map((tool) => `"${tool}"`).join(",")}],`.replace(
      /\s+/g,
      "",
    ),
  );
});

test("the tools are 3 per line, so each line fits on a phone", () => {
  const toolRows = codeText()
    .split("\n")
    .filter((line) => /^ {2}(tools: \[)?"/.test(line));
  expect(toolRows.map((row) => (row.match(/"/g) ?? []).length / 2)).toEqual([
    3, 3, 2,
  ]);
  for (const row of toolRows) expect(row.length).toBeLessThanOrEqual(44);
});

test("the title is centered, like the other sections", () => {
  render(<Projects />);
  const heading = screen.getByRole("heading", { level: 2 });
  expect(heading.parentElement?.className).toContain("justify-center");
});

test("the description sits on its own lines, all indented the same", () => {
  const text = codeText();
  // "description:" ends its line; the text starts on the next one.
  expect(text).toMatch(/ {2}description:\n/);
  render(<Projects />);
  const value = screen.getAllByText(/^"This site, built during/)[0];
  // A block with a fixed left indent: every wrapped line starts at it.
  expect(value.className).toContain("block");
  expect(value.className).toContain("pl-[4ch]");
});

test("no links: the repository is private (Gal's decision)", () => {
  const { container } = render(<Projects />);
  expect(
    container.querySelector("section#projects")?.querySelectorAll("a"),
  ).toHaveLength(0);
});

test("the card never scrolls sideways", () => {
  render(<Projects />);
  const pre = card().querySelector("pre") as HTMLElement;
  expect(pre.className).toContain("whitespace-pre-wrap");
  expect(pre.className).not.toContain("overflow-x-auto");
});
