import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Home from "./page";

afterEach(cleanup);

test("no longer shows the name heading", () => {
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
