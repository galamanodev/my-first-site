import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Experience from "./Experience";

afterEach(cleanup);

test("the section is the Experience section, titled Experience", () => {
  const { container } = render(<Experience />);
  const section = container.querySelector("section#experience") as HTMLElement;
  expect(section).toBeTruthy();
  const heading = screen.getByRole("heading", { level: 2 });
  expect(heading.textContent).toBe("Experience");
  expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
});

test("shows the two roles in order, each with its place and one line", () => {
  render(<Experience />);
  const cards = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(cards).toHaveLength(2);

  expect(within(cards[0]).getByRole("heading", { level: 3 }).textContent).toBe(
    "Network Administrator",
  );
  expect(within(cards[0]).getByText("IDF")).toBeTruthy();
  expect(
    within(cards[0]).getByText(
      "Maintained and supported the unit's computer network and its users.",
    ),
  ).toBeTruthy();

  expect(within(cards[1]).getByRole("heading", { level: 3 }).textContent).toBe(
    "Kitchen Manager",
  );
  expect(
    within(cards[1]).getByText("Alena Restaurant, Rishon LeZion"),
  ).toBeTruthy();
  expect(
    within(cards[1]).getByText(
      "Led the kitchen team for two years: shift schedules, ordering supplies and full responsibility for daily operations.",
    ),
  ).toBeTruthy();
});

test("no dates are shown", () => {
  const { container } = render(<Experience />);
  const text = container.textContent ?? "";
  expect(text).not.toMatch(/\b(19|20)\d{2}\b/);
  expect(text).not.toMatch(/present/i);
});

test("the orange floor outlines are animated (a line running around each one)", () => {
  const { container } = render(<Experience />);
  const outlines = container.querySelectorAll(
    'svg[data-art="laptop"] .laptop-trace',
  );
  // Exactly two: under the laptop and under the cup (no empty outline).
  expect(outlines).toHaveLength(2);
  for (const outline of outlines) {
    expect(outline.getAttribute("pathLength")).toBe("100");
  }
});

test("the gap is empty: there is no faint fixed outline under the moving one", () => {
  const { container } = render(<Experience />);
  const orange = container.querySelectorAll(
    'svg[data-art="laptop"] [stroke="#fb923c"]',
  );
  for (const shape of orange) {
    expect(shape.classList.contains("laptop-trace")).toBe(true);
  }
});

test("most of each outline is orange; only a short gap runs around it", () => {
  const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
  const match =
    /\.laptop-trace\s*\{[^}]*stroke-dasharray:\s*(\d+)\s+(\d+)/.exec(css);
  expect(match).toBeTruthy();
  const [orange, gap] = [Number(match?.[1]), Number(match?.[2])];
  expect(orange + gap).toBe(100);
  expect(orange).toBeGreaterThanOrEqual(80);
});

test("the outline animation stops for visitors who asked for less motion", () => {
  const css = readFileSync(join(process.cwd(), "app", "globals.css"), "utf8");
  expect(css).toMatch(/@keyframes laptop-trace/);
  expect(css).toMatch(
    /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.laptop-trace[^}]*animation: none/,
  );
});

test("the laptop is wider than it is deep, like a real one", () => {
  const { container } = render(<Experience />);
  const top = container.querySelector(
    'svg[data-art="laptop"] [data-part="base-top"]',
  ) as SVGPolygonElement;
  const [a, b, , d] = (top.getAttribute("points") ?? "")
    .split(" ")
    .map((pair) => pair.split(",").map(Number));
  const depth = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const width = Math.hypot(d[0] - a[0], d[1] - a[1]);
  expect(width / depth).toBeGreaterThan(1.4);
});

test("the laptop illustration is decorative (hidden from screen readers)", () => {
  const { container } = render(<Experience />);
  const art = container.querySelector('svg[data-art="laptop"]');
  expect(art).toBeTruthy();
  expect(art?.getAttribute("aria-hidden")).toBe("true");
});
