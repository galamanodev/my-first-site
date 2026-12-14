import { expect, test } from "vitest";
import { site } from "./lib/cv";
import { alt, contentType, size } from "./opengraph-image";

test("the site's address is the gal-amano.com domain", () => {
  expect(site.url).toBe("https://gal-amano.com");
});

test("the share image is a 1200x630 PNG, the size LinkedIn and WhatsApp expect", () => {
  expect(size).toEqual({ width: 1200, height: 630 });
  expect(contentType).toBe("image/png");
});

test("the share image has alt text with Gal's name", () => {
  expect(alt).toMatch(/Gal Amano/);
});
