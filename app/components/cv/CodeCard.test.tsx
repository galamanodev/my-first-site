import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import CodeCard from "./CodeCard";

afterEach(cleanup);

function codeText() {
  render(<CodeCard />);
  const figure = screen.getByRole("figure", { name: /code card/i });
  return (figure.querySelector("pre") as HTMLElement).textContent ?? "";
}

test("starts with const coder = {", () => {
  expect(codeText()).toMatch(/^const coder = \{/);
});

test("the skills list starts on the same line as skills:", () => {
  const line = codeText()
    .split("\n")
    .find((l) => l.trim().startsWith("skills:"));
  expect(line?.trim()).toBe('skills: ["Python", "C", "C++", "C#",');
});

test("has exactly these fields, in this order", () => {
  const fields = codeText()
    .split("\n")
    .map((line) => /^ {2}(\w+):/.exec(line)?.[1])
    .filter(Boolean);
  expect(fields).toEqual([
    "name",
    "skills",
    "hardWorker",
    "quickLearner",
    "problemSolver",
    "hireable",
  ]);
});

test.each([
  'name: "Gal Amano",',
  "hardWorker: true,",
  "quickLearner: true,",
  "problemSolver: true,",
  "hireable: function() {",
])("contains %s", (line) => {
  expect(codeText()).toContain(line);
});

test("the return is split one condition per line", () => {
  const lines = codeText()
    .split("\n")
    .map((line) => line.trim());
  const start = lines.indexOf("return (");
  expect(lines.slice(start, start + 5)).toEqual([
    "return (",
    "this.hardWorker &&",
    "this.problemSolver &&",
    "this.skills.length >= 5",
    ");",
  ]);
});

test("no line of code is longer than 44 characters", () => {
  const longest = Math.max(
    ...codeText()
      .split("\n")
      .map((l) => l.length),
  );
  expect(longest).toBeLessThanOrEqual(44);
});

test("never mentions Java (Gal never used it)", () => {
  expect(codeText()).not.toMatch(/\bJava\b/);
});

test("lists the 13 main skills, in order", () => {
  const text = codeText();
  const skills = [
    "Python",
    "C",
    "C++",
    "C#",
    "JavaScript",
    "SQL",
    "React",
    "Next.js",
    "PostgreSQL",
    "Linux",
    "Git",
    "Vercel",
    "Claude Code",
  ];
  // The list may be split over lines; compare it without the whitespace.
  expect(text.replace(/\s+/g, "")).toContain(
    `skills:[${skills.map((skill) => `"${skill}"`).join(",")}],`.replace(
      /\s+/g,
      "",
    ),
  );
});

test("ends with };", () => {
  expect(codeText().trimEnd()).toMatch(/\};$/);
});

test("the card never scrolls sideways", () => {
  render(<CodeCard />);
  const pre = screen
    .getByRole("figure", { name: /code card/i })
    .querySelector("pre") as HTMLElement;
  expect(pre.className).not.toContain("overflow-x-auto");
  expect(pre.className).toContain("whitespace-pre-wrap");
});
