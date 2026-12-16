import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Contact from "./Contact";
import Footer from "./Footer";

afterEach(cleanup);

const EMAIL = "gal.amano.dev@gmail.com";

test("the section is the Contact section, titled Thank you", () => {
  const { container } = render(<Contact />);
  const section = container.querySelector("section#contact") as HTMLElement;
  expect(section).toBeTruthy();
  const heading = screen.getByRole("heading", { level: 2 });
  expect(heading.textContent).toBe("Thank you");
  expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
});

test("shows Get in touch: and the email, which opens a new message", () => {
  render(<Contact />);
  expect(screen.getByText("Get in touch:")).toBeTruthy();
  const email = screen.getByRole("link", { name: EMAIL });
  expect(email.getAttribute("href")).toBe(`mailto:${EMAIL}`);
});

test("the links are GitHub, LinkedIn, Facebook, Instagram, Resume, in order", () => {
  render(<Contact />);
  const list = screen.getByRole("list", { name: "Contact links" });
  const links = within(list).getAllByRole("link");
  expect(links.map((link) => link.textContent)).toEqual([
    "GitHub",
    "LinkedIn",
    "Facebook",
    "Instagram",
    "Resume",
  ]);
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    "https://github.com/galamanodev",
    "https://www.linkedin.com/in/gal-amano-a70558376/",
    "https://www.facebook.com/gal.amano.7",
    "https://www.instagram.com/gal_amano/",
    "/resume.pdf",
  ]);
  for (const link of links.slice(0, 4)) {
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
  }
  expect(links[4].hasAttribute("download")).toBe(true);
});

test("ends with the approved closing text as one paragraph, then a signature", () => {
  render(<Contact />);
  expect(
    screen.getByText(
      "From my first lines of C at Magshimim to this site, I've kept building and learning. I care about code that is clean and secure, and does what it promises. I'm graduating in 2027 and looking for a full-time role in development (full-stack, backend or frontend) or in security, with a team I can learn from. If that sounds like you, I'd love to talk.",
    ),
  ).toBeTruthy();
  expect(screen.getByText("— Gal Amano")).toBeTruthy();
});

test("everything is in one column, one under the other (no two sides)", () => {
  const { container } = render(<Contact />);
  const section = container.querySelector("section#contact") as HTMLElement;
  expect(section.className).not.toMatch(/grid-cols/);
  // The closing paragraph comes after the links in the page.
  const links = screen.getByRole("list", { name: "Contact links" });
  const signature = screen.getByText("— Gal Amano");
  expect(
    links.compareDocumentPosition(signature) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test("there is no contact form (spec)", () => {
  const { container } = render(<Contact />);
  expect(container.querySelector("form")).toBeNull();
});

test("no phone number and no address (spec)", () => {
  const { container } = render(<Contact />);
  const text = container.textContent ?? "";
  expect(text).not.toMatch(/\+?\d[\d\s-]{7,}/);
  expect(text).not.toMatch(/Kiryat|קריית/);
});

test("about-me.md has the same email, so the bot can share it", () => {
  const aboutMe = readFileSync(
    join(process.cwd(), "content", "about-me.md"),
    "utf8",
  );
  expect(aboutMe).toContain(EMAIL);
});

test("the footer has the copyright and a Back to top link", () => {
  render(<Footer />);
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).getByText("© 2026 Gal Amano")).toBeTruthy();
  const top = within(footer).getByRole("link", { name: /Back to top/ });
  expect(top.getAttribute("href")).toBe("#hero");
  // Room under the footer, so the floating chat button never covers it.
  expect(footer.className).toContain("pb-20");
});
