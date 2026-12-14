import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Education from "./Education";

afterEach(cleanup);

const root = process.cwd();

test("the section is the Education section, titled Education", () => {
  const { container } = render(<Education />);
  const section = container.querySelector("section#education") as HTMLElement;
  expect(section).toBeTruthy();
  const heading = screen.getByRole("heading", { level: 2 });
  expect(heading.textContent).toBe("Education");
  expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
});

test("shows two cards in order: the degree, then Magshimim", () => {
  render(<Education />);
  const list = screen.getByRole("list", { name: "Education history" });
  // Only the cards themselves (the grade tags are a list inside a card).
  const cards = within(list)
    .getAllByRole("listitem")
    .filter((item) => item.parentElement === list);
  expect(cards).toHaveLength(2);

  const [degree, magshimim] = cards;
  expect(within(degree).getByRole("heading", { level: 3 }).textContent).toBe(
    "B.Sc. Computer Science",
  );
  expect(within(degree).getByText("2024 – Present")).toBeTruthy();
  expect(
    within(degree).getByText(
      "HIT – Holon Institute of Technology · Third year, graduating 2027",
    ),
  ).toBeTruthy();

  expect(within(magshimim).getByRole("heading", { level: 3 }).textContent).toBe(
    "Magshimim",
  );
  expect(within(magshimim).getByText("2018 – 2021")).toBeTruthy();
  expect(
    within(magshimim).getByText(
      "Three-year program in cyber security and programming",
    ),
  ).toBeTruthy();
});

test("the degree card shows the grades as tags", () => {
  render(<Education />);
  const tags = within(screen.getByRole("list", { name: "Grades" }))
    .getAllByRole("listitem")
    .map((tag) => tag.textContent);
  expect(tags).toEqual(["GPA 86", "Algorithms 2: 96", "Probability: 96"]);
});

test("no AIDD workshop and no high school (Gal's decisions)", () => {
  const { container } = render(<Education />);
  const text = container.textContent ?? "";
  expect(text).not.toMatch(/AIDD/);
  expect(text).not.toMatch(/high school|secondary/i);
});

test("about-me.md says GPA 86, like the site", () => {
  const aboutMe = readFileSync(join(root, "content", "about-me.md"), "utf8");
  expect(aboutMe).toMatch(/ממוצע: 86/);
  expect(aboutMe).not.toMatch(/ממוצע: 90/);
});

test("the illustration is decorative and sits on the left, before the cards", () => {
  const { container } = render(<Education />);
  const art = container.querySelector('svg[data-art="education"]');
  expect(art).toBeTruthy();
  expect(art?.getAttribute("aria-hidden")).toBe("true");
  const list = screen.getByRole("list", { name: "Education history" });
  // The illustration comes first in the page, with no order swap.
  expect(
    art!.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(art?.parentElement?.className).not.toMatch(/order-/);
  expect(list.className).not.toMatch(/order-/);
});

test("the laptop has real-life proportions", () => {
  const { container } = render(<Education />);
  const read = (part: string) =>
    (
      container
        .querySelector(`svg[data-art="education"] [data-part="${part}"]`)
        ?.getAttribute("points") ?? ""
    )
      .split(" ")
      .map((pair) => pair.split(",").map(Number));
  const dist = (p: number[], q: number[]) =>
    Math.hypot(q[0] - p[0], q[1] - p[1]);

  const [a, b, , d] = read("base-top");
  const depth = dist(a, b);
  const width = dist(a, d);
  // A real laptop is about 1.4–1.5 times wider than it is deep.
  expect(width / depth).toBeGreaterThan(1.3);
  expect(width / depth).toBeLessThan(1.7);

  const lid = read("screen-lid");
  const height = dist(lid[0], lid[3]);
  // Closed, the screen covers the base: its height is about the depth.
  expect(height / depth).toBeGreaterThan(0.8);
  expect(height / depth).toBeLessThan(1.15);
});

test("the floating parts of the illustration move, unless less motion is asked", () => {
  const { container } = render(<Education />);
  expect(
    container.querySelectorAll('svg[data-art="education"] .edu-float').length,
  ).toBeGreaterThanOrEqual(4);
  const css = readFileSync(join(root, "app", "globals.css"), "utf8");
  expect(css).toMatch(/@keyframes edu-float/);
  expect(css).toMatch(
    /@media \(prefers-reduced-motion: reduce\)\s*\{[^}]*\.edu-float[^}]*animation: none/,
  );
});
