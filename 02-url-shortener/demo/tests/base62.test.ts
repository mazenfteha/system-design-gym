import { expect, test } from "bun:test";
import { toBase62 } from "../src/lib/base62";

test.each([
  [0, "0"],
  [61, "Z"],
  [62, "10"],
  [125, "21"],
  [1_000_000, "4c92"],
  [1_000_000_000, "15FTGg"],
])("%i becomes %s", (n, expected) => {
  expect(toBase62(n)).toBe(expected);
});
