import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// Reading layout.tsx as text: rendering it would need next/font mocks, and
// these checks are about what the file wires together.
const layout = readFileSync(join(process.cwd(), "app", "layout.tsx"), "utf8");

test("the layout still renders the chat widget (spec 10)", () => {
  expect(layout).toMatch(/<ChatWidget\s*\/>/);
});

test("the site is in English (lang=en)", () => {
  expect(layout).toMatch(/lang="en"/);
});

test("the tab title and description come from cv.ts (spec 11)", () => {
  expect(layout).toMatch(/title:\s*site\.title/);
  expect(layout).toMatch(/description:\s*site\.description/);
});
