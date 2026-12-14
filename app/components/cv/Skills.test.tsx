import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Skills from "./Skills";

afterEach(cleanup);

const root = process.cwd();
const HINT = "Hover or tap a tool to see what I did with it";

// Approved by Gal word for word on 2026-12-12.
const SKILLS: [string, string][] = [
  ["Python", "Built a face recognition system at Magshimim"],
  ["C", "My first programming language, learned in depth at Magshimim"],
  ["C++", "One of the first programming languages I learned"],
  ["C#", "Comfortable with the language and its object-oriented style"],
  ["HTML", "Building web pages, including this site"],
  ["CSS", "Layout and styling for this site"],
  [
    "JavaScript",
    "The programming language of the web, running in every browser",
  ],
  ["TypeScript", "This site and its chatbot are written in TypeScript"],
  ["React", "The interface of this site, including the chat window"],
  ["Next.js", "This site: the pages and the server route behind the chatbot"],
  ["Tailwind", "All of this site's design"],
  ["Vercel", "Deploying this site"],
  ["PostgreSQL", "Familiar with relational databases and SQL"],
  [
    "Linux",
    "Daily work at Magshimim, and as a network administrator in the IDF",
  ],
  [
    "Git & GitHub",
    "Every change to this site goes through Git, with pull requests and automated tests on GitHub",
  ],
  ["Claude Code", "My everyday work tool. I use it for everything"],
];

function detail() {
  return screen.getByTestId("skill-detail");
}

test("the section is the Skills section, titled Skills", () => {
  const { container } = render(<Skills />);
  const section = container.querySelector("section#skills") as HTMLElement;
  expect(section).toBeTruthy();
  const heading = screen.getByRole("heading", { level: 2 });
  expect(heading.textContent).toBe("Skills");
  expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
});

test("shows the 16 tools in order, each as a button with its name", () => {
  render(<Skills />);
  const buttons = within(screen.getByRole("list")).getAllByRole("button");
  expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(
    SKILLS.map(([name]) => name),
  );
});

test("never lists Java (Gal never used it)", () => {
  render(<Skills />);
  expect(screen.queryByRole("button", { name: "Java" })).toBeNull();
});

test("every tool has a logo file in public/skills", () => {
  const { container } = render(<Skills />);
  const logos = Array.from(container.querySelectorAll("ul img"));
  expect(logos).toHaveLength(SKILLS.length);
  for (const logo of logos) {
    const src = logo.getAttribute("src") ?? "";
    const file = decodeURIComponent(src.replace(/^.*url=/, "").split("&")[0]);
    expect(existsSync(join(root, "public", file))).toBe(true);
    expect(logo.getAttribute("alt")).toBe("");
  }
});

test("the Devicon license sits next to the logos", () => {
  const license = readFileSync(
    join(root, "public", "skills", "LICENSE"),
    "utf8",
  );
  expect(license).toMatch(/MIT License/);
});

// Each tile looks like an app icon: the brand color as the background, and
// the logo either in white or in its original colors.
const TILES: [string, string, "white" | "original" | "invert"][] = [
  ["Python", "#3776AB", "white"],
  ["C", "#283593", "white"],
  ["C#", "#68217A", "white"],
  ["HTML", "#E34F26", "white"],
  ["CSS", "#663399", "white"],
  ["TypeScript", "#3178C6", "white"],
  ["React", "#20232A", "original"],
  ["Next.js", "#000000", "invert"],
  ["Tailwind", "#0F172A", "original"],
  ["Vercel", "#000000", "white"],
  ["PostgreSQL", "#336791", "white"],
  ["Linux", "#FCC624", "original"],
  ["Git & GitHub", "#F05032", "white"],
  ["Claude Code", "#D97757", "white"],
];

const hex = (rgb: string) =>
  "#" +
  (rgb.match(/\d+/g) ?? [])
    .slice(0, 3)
    .map((n) => Number(n).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();

test.each(TILES)(
  "%s has its brand color as the tile and the right logo color",
  (name, color, tone) => {
    render(<Skills />);
    const button = screen.getByRole("button", { name });
    expect(hex(button.style.backgroundColor)).toBe(color);
    const img = button.querySelector("img") as HTMLElement;
    if (tone === "white")
      expect(img.className).toContain("brightness-0 invert");
    if (tone === "invert") {
      expect(img.className).toContain("invert");
      expect(img.className).not.toContain("brightness-0");
    }
    if (tone === "original") expect(img.className).not.toContain("invert");
  },
);

test("logos that would turn into a white blob use their single-color version", () => {
  render(<Skills />);
  for (const name of ["C#", "HTML", "CSS", "TypeScript", "PostgreSQL"]) {
    const img = screen
      .getByRole("button", { name })
      .querySelector("img") as HTMLElement;
    expect(img.getAttribute("src")).toMatch(/-plain\.svg/);
  }
});

test("screen readers get the detail once: from the live region, not also as a description", () => {
  render(<Skills />);
  for (const tile of screen.getAllByRole("button")) {
    expect(tile.hasAttribute("aria-describedby")).toBe(false);
  }
  expect(detail().getAttribute("aria-live")).toBe("polite");
});

test("the tile lift and turn only move for visitors who allow motion (spec 9)", () => {
  render(<Skills />);
  const tile = screen.getByRole("button", { name: "Python" });
  fireEvent.click(tile);
  const classes = tile.className.split(/\s+/);
  // Every transform / transition class is behind motion-safe:.
  for (const name of classes) {
    if (/(translate|rotate|transition)/.test(name)) {
      expect(name).toMatch(/^motion-safe:/);
    }
  }
  expect(classes).toContain("motion-safe:-rotate-6");
});

test("before any tool is chosen, the detail line shows a hint", () => {
  render(<Skills />);
  expect(detail().textContent).toBe(HINT);
  expect(detail().getAttribute("aria-live")).toBe("polite");
});

test.each(SKILLS)("hovering %s shows what Gal did with it", (name, line) => {
  render(<Skills />);
  fireEvent.mouseEnter(screen.getByRole("button", { name }));
  expect(detail().textContent).toBe(`${name}${line}`);
});

test("leaving the tool brings the hint back", () => {
  render(<Skills />);
  const python = screen.getByRole("button", { name: "Python" });
  fireEvent.mouseEnter(python);
  fireEvent.mouseLeave(python);
  expect(detail().textContent).toBe(HINT);
});

test("focusing a tool with the keyboard shows its detail", () => {
  render(<Skills />);
  fireEvent.focus(screen.getByRole("button", { name: "C#" }));
  expect(detail().textContent).toContain(
    "Comfortable with the language and its object-oriented style",
  );
});

test("on a real touch device, a second tap closes the detail", () => {
  render(<Skills />);
  const tile = screen.getByRole("button", { name: "Linux" });
  // A real tap: the browser fires an emulated mouseenter and focus, then click.
  const tap = () => {
    fireEvent.mouseEnter(tile);
    fireEvent.focus(tile);
    fireEvent.click(tile);
  };
  tap();
  expect(detail().textContent).toContain("Daily work at Magshimim");
  tap();
  expect(detail().textContent).toBe(HINT);
});

test("moving keyboard focus away brings the hint back", () => {
  render(<Skills />);
  const tile = screen.getByRole("button", { name: "Python" });
  fireEvent.focus(tile);
  fireEvent.blur(tile);
  expect(detail().textContent).toBe(HINT);
});

test("tapping a tool shows its detail, tapping it again hides it", () => {
  render(<Skills />);
  const linux = screen.getByRole("button", { name: "Linux" });
  fireEvent.click(linux);
  expect(detail().textContent).toContain("Daily work at Magshimim");
  expect(linux.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(linux);
  expect(detail().textContent).toBe(HINT);
  expect(linux.getAttribute("aria-pressed")).toBe("false");
});

test("Escape closes the detail", () => {
  render(<Skills />);
  fireEvent.click(screen.getByRole("button", { name: "React" }));
  fireEvent.keyDown(document, { key: "Escape" });
  expect(detail().textContent).toBe(HINT);
});

test("about-me.md lists TypeScript and Tailwind, like the site", () => {
  const aboutMe = readFileSync(join(root, "content", "about-me.md"), "utf8");
  expect(aboutMe).toMatch(/TypeScript/);
  expect(aboutMe).toMatch(/Tailwind/);
});
