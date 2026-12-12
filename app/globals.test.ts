import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");

// WCAG relative luminance and contrast ratio.
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function color(name: string) {
  const match = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!match) throw new Error(`--color-${name} not found`);
  return match[1];
}

test.each(["fg", "muted", "accent", "pink"])(
  "text color %s has at least 4.5:1 contrast on the background (spec 12)",
  (name) => {
    expect(contrast(color(name), color("ink"))).toBeGreaterThanOrEqual(4.5);
  },
);

test.each([
  ["pink-600", "#db2777"],
  ["violet-600", "#7c3aed"],
])(
  "white button text has at least 4.5:1 contrast on %s",
  (_name, background) => {
    expect(contrast("#ffffff", background)).toBeGreaterThanOrEqual(4.5);
  },
);

test("every focusable element gets a visible focus outline (spec 12)", () => {
  expect(css).toMatch(/:focus-visible\s*\{[^}]*outline:\s*2px solid/);
  expect(css).not.toMatch(/outline:\s*none/);
});

test("smooth scrolling is on only for visitors who did not ask for less motion (spec 9)", () => {
  const inside =
    /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html\s*\{\s*scroll-behavior:\s*smooth;?\s*\}\s*\}/;
  expect(css).toMatch(inside);
  // ...and nowhere else.
  expect(css.match(/scroll-behavior:\s*smooth/g)).toHaveLength(1);
});
