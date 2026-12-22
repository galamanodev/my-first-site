import { afterEach, expect, test, vi } from "vitest";
import { isChatEnabled } from "./chatSwitch";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("the chat is off when CHAT_ENABLED is not set", () => {
  vi.stubEnv("CHAT_ENABLED", undefined);
  expect(isChatEnabled()).toBe(false);
});

test.each(["false", "1", "TRUE", "yes", ""])(
  'the chat is off when CHAT_ENABLED is "%s"',
  (value) => {
    vi.stubEnv("CHAT_ENABLED", value);
    expect(isChatEnabled()).toBe(false);
  },
);

test('the chat is on only when CHAT_ENABLED is "true"', () => {
  vi.stubEnv("CHAT_ENABLED", "true");
  expect(isChatEnabled()).toBe(true);
});
