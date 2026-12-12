import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// Source files are plain UTF-8 without a byte order mark (some Windows
// editors add one silently).
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|css|md)$/.test(entry.name) ? [path] : [];
  });
}

test("no source file starts with a UTF-8 BOM", () => {
  const root = process.cwd();
  const files = [
    ...sourceFiles(join(root, "app")),
    ...sourceFiles(join(root, "content")),
  ];
  const withBom = files.filter((file) => {
    const bytes = readFileSync(file);
    return bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  });
  expect(withBom).toEqual([]);
});
