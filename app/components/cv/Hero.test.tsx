import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Hero from "./Hero";

afterEach(cleanup);

const root = process.cwd();
const aboutMe = readFileSync(join(root, "content", "about-me.md"), "utf8");

test("shows the headline exactly as in the spec", () => {
  render(<Hero />);
  const heading = screen.getByRole("heading", { level: 1 });
  expect(heading.textContent).toBe(
    "Hello, I'm Gal Amano, a Computer Science student who builds with AI and thinks like a defender.",
  );
});

test("highlights the name and the title in the headline", () => {
  render(<Hero />);
  const heading = screen.getByRole("heading", { level: 1 });
  const strong = Array.from(heading.querySelectorAll("strong")).map(
    (element) => element.textContent,
  );
  expect(strong).toEqual(["Gal Amano", "Computer Science student"]);
});

test("shows the line under the headline", () => {
  render(<Hero />);
  expect(screen.getByText("Learning fast, building faster.")).toBeTruthy();
});

test.each([
  ["GitHub", "https://github.com/galamanodev"],
  ["LinkedIn", "https://www.linkedin.com/in/gal-amano/"],
  ["Facebook", "https://www.facebook.com/gal.amano.7"],
  ["Instagram", "https://www.instagram.com/gal_amano/"],
])(
  "the %s link goes to the address in about-me.md, in a new tab",
  (name, href) => {
    render(<Hero />);
    const link = screen.getByRole("link", { name });
    expect(link.getAttribute("href")).toBe(href);
    expect(aboutMe).toContain(href);
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  },
);

test("about-me.md backs the C and Linux lines in Skills, so the bot can answer", () => {
  expect(aboutMe).toMatch(/C הייתה שפת התכנות הראשונה/);
  expect(aboutMe).toMatch(/עבודה יומיומית ב-Linux/);
});

test("about-me.md never mentions Java (Gal never used it)", () => {
  expect(aboutMe).not.toMatch(/\bJava\b/);
});

test("Contact me jumps to the Contact section", () => {
  render(<Hero />);
  const link = screen.getByRole("link", { name: "Contact me" });
  expect(link.getAttribute("href")).toBe("#contact");
});

test("View Resume opens /resume.pdf in a new tab instead of downloading it", () => {
  render(<Hero />);
  const link = screen.getByRole("link", { name: "View Resume" });
  expect(link.getAttribute("href")).toBe("/resume.pdf");
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  expect(link.hasAttribute("download")).toBe(false);
});

test("public/resume.pdf exists and is a PDF", () => {
  const pdf = readFileSync(join(root, "public", "resume.pdf"));
  expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
});

test("the hero contains the code card", () => {
  render(<Hero />);
  const section = document.querySelector("section#hero") as HTMLElement;
  expect(
    within(section).getByRole("figure", { name: /code card/i }),
  ).toBeTruthy();
});
