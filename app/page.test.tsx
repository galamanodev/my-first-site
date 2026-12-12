import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { sections, site } from "./lib/cv";
import Home from "./page";

afterEach(cleanup);

const SECTION_ORDER = [
  "hero",
  "about",
  "experience",
  "skills",
  "education",
  "projects",
  "contact",
];

test("no longer shows the old name-only heading", () => {
  render(<Home />);
  expect(screen.queryByRole("heading", { name: "Gal Amano" })).toBeNull();
});

test("no longer shows Hello World", () => {
  render(<Home />);
  expect(screen.queryByText("Hello World")).toBeNull();
});

test("no longer shows the guess the number game", () => {
  render(<Home />);
  expect(
    screen.queryByRole("heading", { name: "Guess the number" }),
  ).toBeNull();
});

test("shows the 7 sections in order, each with an id", () => {
  const { container } = render(<Home />);
  const ids = Array.from(container.querySelectorAll("main > section")).map(
    (section) => section.id,
  );
  expect(ids).toEqual(SECTION_ORDER);
});

test("every section has a heading", () => {
  const { container } = render(<Home />);
  for (const id of SECTION_ORDER) {
    const section = container.querySelector(`section#${id}`) as HTMLElement;
    expect(within(section).getAllByRole("heading").length).toBeGreaterThan(0);
  }
});

test("the hero has the page's only h1", () => {
  render(<Home />);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
});

test("the other sections have h2 headings in order", () => {
  render(<Home />);
  const names = screen
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
  expect(names).toEqual([
    "About me",
    "Experience",
    "Skills",
    "Education",
    "Projects",
    "Thank you",
  ]);
});

test("the top menu links to every section", () => {
  render(<Home />);
  const nav = screen.getByRole("navigation", { name: "Main" });
  const hrefs = within(nav)
    .getAllByRole("link")
    .map((link) => link.getAttribute("href"));
  expect(hrefs).toEqual(SECTION_ORDER.map((id) => `#${id}`));
});

test("everything clickable is a real link or button with a name (spec 12)", () => {
  const { container } = render(<Home />);
  for (const link of container.querySelectorAll("a")) {
    expect(link.getAttribute("href")).toBeTruthy();
    const name = link.getAttribute("aria-label") ?? link.textContent ?? "";
    expect(name.trim().length).toBeGreaterThan(0);
  }
  for (const button of container.querySelectorAll("button")) {
    const name = button.getAttribute("aria-label") ?? button.textContent ?? "";
    expect(name.trim().length).toBeGreaterThan(0);
  }
  // No click handlers on things the keyboard can't reach.
  expect(container.querySelectorAll("[onclick]")).toHaveLength(0);
  expect(
    container.querySelectorAll('a[tabindex="-1"], button[tabindex="-1"]'),
  ).toHaveLength(0);
});

test("the menu's scroll area leaves room for the keyboard focus outline", () => {
  render(<Home />);
  const nav = screen.getByRole("navigation", { name: "Main" });
  const scroller = nav.querySelector(".overflow-x-auto") as HTMLElement;
  // overflow-x also clips vertically: padding keeps the 2px outline (+2px
  // offset) inside it.
  expect(scroller.className.split(/\s+/)).toContain("p-1.5");
});

test("the section list in cv.ts matches the page order", () => {
  expect(sections.map((section) => section.id)).toEqual(SECTION_ORDER);
});

test("the tab title and description are set", () => {
  expect(site.title).toBe("Gal Amano · Computer Science Student");
  expect(site.description).not.toBe("Hello World");
  expect(site.description.length).toBeGreaterThan(20);
});
