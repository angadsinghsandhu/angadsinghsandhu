import { expect, test } from "vitest";
import { characterCount } from "../../../src/client/home/text-assembly";

test("a reversible interval clamps and reveals whole graphemes", () => {
  expect(
    [0, 0.25, 0.5, 0.75, 1, 0.5].map((p) => characterCount(5, p, 0.25, 0.75)),
  ).toEqual([0, 0, 2, 5, 5, 2]);
});
