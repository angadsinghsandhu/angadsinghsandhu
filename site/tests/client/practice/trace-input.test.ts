import { expect, test } from "vitest";
import { describeTwoSumInput } from "../../../src/client/practice/trace-input";

const duplicates = '{"nums":[6,1,6],"target":12}';

test("follows the verified lookup and insertion in original array order", () => {
  expect(describeTwoSumInput(duplicates, "lookup-2")).toEqual({
    values: [6, 1, 6],
    activeIndex: 2,
    target: 12,
    complement: 6,
  });
  expect(describeTwoSumInput(duplicates, "record-1")).toMatchObject({
    activeIndex: 1,
    complement: 11,
  });
});

test("keeps unrecognized steps and malformed inputs out of the diagram", () => {
  expect(describeTwoSumInput(duplicates, "return-2")).toBeUndefined();
  expect(describeTwoSumInput(duplicates, "lookup-3")).toBeUndefined();
  expect(
    describeTwoSumInput('{"nums":[1,"6"],"target":12}', "lookup-0"),
  ).toBeUndefined();
  expect(describeTwoSumInput("broken", "lookup-0")).toBeUndefined();
});
