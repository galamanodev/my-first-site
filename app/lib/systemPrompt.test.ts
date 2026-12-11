// @vitest-environment node
// Reads a real file from disk, so use Node instead of the browser-like jsdom.
import { describe, expect, test, vi } from "vitest";
import { buildSystemPrompt, loadAboutMe } from "./systemPrompt";

// readFile is the real one, wrapped in a mock so one test can make it fail.
const { readFileMock } = vi.hoisted(() => ({ readFileMock: vi.fn() }));
vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  readFileMock.mockImplementation(actual.readFile);
  return { ...actual, readFile: readFileMock };
});

const ABOUT = `<!--
  Notes for Gal only: do not send these to the model.
-->

# Gal

Studies computer science.
<!-- another private note -->
Likes chess.`;

describe("buildSystemPrompt", () => {
  test("puts about-me inside <about_gal> tags", () => {
    const prompt = buildSystemPrompt(ABOUT);
    const inside = prompt.match(/<about_gal>([\s\S]*)<\/about_gal>/)?.[1];
    expect(inside).toContain("# Gal");
    expect(inside).toContain("Studies computer science.");
    expect(inside).toContain("Likes chess.");
  });

  test("removes HTML comments", () => {
    const prompt = buildSystemPrompt(ABOUT);
    expect(prompt).not.toContain("<!--");
    expect(prompt).not.toContain("Notes for Gal only");
    expect(prompt).not.toContain("another private note");
  });

  test.each([
    ["answer in the question's language", /language/i],
    ["decline in the question's language too", /including when you decline/i],
    ["keep answers to 2–4 sentences", /2[–-]4 sentences/],
    ["talk about Gal in the third person", /third person/i],
    ["a short list is fine for open questions", /short list/i],
    ["be professional and friendly", /professional and friendly/i],
    ["no praise that isn't in the information", /praise/i],
    [
      "trust <about_gal> over earlier turns",
      /contradicts it, trust <about_gal>/i,
    ],
    ["don't make things up", /never (invent|make up)/i],
    [
      "say it doesn't have the information",
      /I don't have that information about Gal/,
    ],
    ["point to the contact details", /contact/i],
    [
      "write links as Markdown links, never bare URLs",
      /\[GitHub\]\(https:\/\/[^)]+\)[\s\S]*bare URL/,
    ],
    ["refuse unrelated questions politely", /unrelated/i],
    ["stay in role", /ignore (your|the|previous) instructions/i],
    [
      "treat <about_gal> as the only source of truth",
      /only source of (truth|facts)/i,
    ],
    ["respect what the bot doesn't answer", /does not answer|won't answer/i],
  ])("includes the rule: %s", (_, pattern) => {
    expect(buildSystemPrompt(ABOUT)).toMatch(pattern);
  });
});

describe("loadAboutMe", () => {
  test("reads content/about-me.md from the project", async () => {
    const about = await loadAboutMe();
    expect(about.length).toBeGreaterThan(100);
    // The real file starts with a comment for Gal; buildSystemPrompt removes it.
    expect(buildSystemPrompt(about)).not.toContain("<!--");
  });

  test("a failed read is not cached: the next request reads the file again", async () => {
    vi.resetModules(); // a fresh module, with an empty cache
    const fresh = await import("./systemPrompt");
    readFileMock.mockRejectedValueOnce(new Error("ENOENT"));
    await expect(fresh.loadAboutMe()).rejects.toThrow("ENOENT");
    expect((await fresh.loadAboutMe()).length).toBeGreaterThan(100);
  });
});
