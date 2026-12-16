import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import About from "./About";

afterEach(cleanup);

const ABOUT_TEXT =
  "I'm Gal Amano, a third-year Computer Science student at HIT (Holon Institute of Technology), graduating in 2027. I love building software end to end, from the database and the backend to the interface people actually click on, and I pick up new tools fast. I'm a graduate of Magshimim, a three-year program in cybersecurity and programming, and I served in the IDF as a network administrator, so I also care about how systems connect and how to keep them secure. These days I build a lot with AI tools: this site, including the chatbot in the corner, is one example. I'm looking for a full-time role in full-stack, backend or frontend development, or in security, and I'm open to any opportunity where I can learn fast and contribute.";

test("the section is the About section, titled About me", () => {
  const { container } = render(<About />);
  const section = container.querySelector("section#about") as HTMLElement;
  expect(section).toBeTruthy();
  const heading = screen.getByRole("heading", { level: 2 });
  expect(heading.textContent).toBe("About me");
  expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
});

test("shows the small title Who I am", () => {
  render(<About />);
  expect(screen.getByText("Who I am")).toBeTruthy();
});

test("shows the approved paragraph, word for word", () => {
  render(<About />);
  expect(screen.getByText(ABOUT_TEXT)).toBeTruthy();
});

test("shows Gal's photo with a description", () => {
  render(<About />);
  const photo = screen.getByRole("img", { name: "Gal Amano" });
  expect(photo.getAttribute("src")).toContain("me.jpg");
});

test("the photo is grey only on devices with a mouse, and turns to color on hover", () => {
  render(<About />);
  const photo = screen.getByRole("img", { name: "Gal Amano" });
  expect(photo.className).toContain("[@media(hover:hover)]:grayscale");
  expect(photo.className).toContain("[@media(hover:hover)]:hover:grayscale-0");
  expect(photo.className).not.toMatch(/(^|\s)grayscale(\s|$)/);
});

test("the photo's color change only animates for visitors who allow motion (spec 9)", () => {
  render(<About />);
  const photo = screen.getByRole("img", { name: "Gal Amano" });
  const classes = photo.className.split(/\s+/);
  for (const name of classes) {
    if (/(transition|duration)/.test(name))
      expect(name).toMatch(/^motion-safe:/);
  }
});

test("public/me.jpg is a small JPEG", () => {
  const file = join(process.cwd(), "public", "me.jpg");
  const bytes = readFileSync(file);
  expect(bytes[0]).toBe(0xff);
  expect(bytes[1]).toBe(0xd8);
  expect(statSync(file).size).toBeLessThan(100_000);
});
