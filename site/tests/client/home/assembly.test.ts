import { expect, test } from "vitest";
import { intervals } from "../../../src/client/home/assembly";

test("a group's writing time is proportional to its real labels", () => {
  expect(intervals([1, 3], 0, 1)).toEqual([
    [0, 0.25],
    [0.25, 1],
  ]);
  expect(intervals([], 0, 1)).toEqual([]);
});
