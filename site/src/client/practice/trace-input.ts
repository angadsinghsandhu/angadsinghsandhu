export function describeTwoSumInput(inputJson: string, stepId: string) {
  const index = /^(?:lookup|record)-(0|[1-9][0-9]*)$/.exec(stepId)?.[1];
  if (index === undefined) return undefined;
  try {
    const parsed: unknown = JSON.parse(inputJson);
    if (!parsed || typeof parsed !== "object") return undefined;
    const { nums, target } = parsed as { nums?: unknown; target?: unknown };
    if (
      !Array.isArray(nums) ||
      nums.length > 24 ||
      !nums.every((value): value is number => Number.isSafeInteger(value)) ||
      typeof target !== "number" ||
      !Number.isSafeInteger(target)
    )
      return undefined;
    const activeIndex = Number(index);
    const activeValue = nums[activeIndex];
    if (activeValue === undefined) return undefined;
    return {
      values: nums,
      activeIndex,
      target,
      complement: target - activeValue,
    };
  } catch {
    return undefined;
  }
}
