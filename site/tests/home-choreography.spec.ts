import { expect, test } from "@playwright/test";

test("the swarm measures text, resolves glyphs, draws rules, and places icons", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1374, height: 916 });
  await page.goto("/");
  for (const name of ["Skip assembly", "Pause artwork", "Pause project list"])
    await expect(page.getByRole("button", { name })).toHaveCount(0);

  const sample = async (progress: number) => {
    await page.evaluate(
      (p) =>
        scrollTo(0, p * (document.documentElement.scrollHeight - innerHeight)),
      progress,
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
  };
  const name = page.locator("[data-assembly=first-name]");
  const typeCursor = page.locator('[data-agent="Type"]:visible').first();
  await sample(0.072);
  await expect(
    page.locator(".assembly-selection:visible").first(),
  ).toBeVisible();
  await expect(page.locator(".assembly-measure:visible").first()).toHaveText(
    /\d+ × \d+/,
  );
  await expect(name).toHaveAttribute("data-typed", "0");
  await expect(page.locator(".assembly-guardrails:visible")).toBeVisible();

  await sample(0.12);
  const cipher = name.locator("[data-cipher]");
  await expect(cipher).toHaveCount(1);
  await expect
    .poll(() =>
      cipher.evaluate((glyph) => getComputedStyle(glyph, "::after").opacity),
    )
    .toBe("1");
  const caretDistance = await name.evaluate((label) => {
    const glyph = label.querySelector("[data-cipher]")!.getBoundingClientRect();
    const tip = document
      .querySelector('[data-agent="Type"]:not([hidden])')!
      .getBoundingClientRect();
    return {
      x: Math.abs(tip.left - glyph.left),
      y: tip.top - glyph.top,
      height: glyph.height,
    };
  });
  expect(caretDistance.x).toBeLessThan(2);
  expect(caretDistance.y).toBeGreaterThan(0);
  expect(caretDistance.y).toBeLessThan(caretDistance.height);
  await expect(typeCursor).toBeVisible();

  await sample(0.026);
  expect((await typeCursor.boundingBox())!.x).toBeLessThan(40);
  await sample(0.219);
  expect((await typeCursor.boundingBox())!.x).toBeGreaterThan(1200);

  const progress = await page.evaluate(async () => {
    for (let i = 100; i < 240; i++) {
      scrollTo(
        0,
        (i / 250) * (document.documentElement.scrollHeight - innerHeight),
      );
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const line = document.querySelector(
        '[data-agent="Row rule"]:not([hidden])',
      );
      const rule = getComputedStyle(
        document.querySelector("[data-project-rail] .entry")!,
      ).getPropertyValue("--row-guide");
      if (line && Number(rule) > 0 && Number(rule) < 1) return rule;
    }
    return "";
  });
  expect(Number(progress)).toBeGreaterThan(0);
  expect(Number(progress)).toBeLessThan(1);
  for (const [phase, icon] of [
    [0.2, "menu"],
    [0.666, "cover"],
    [0.775, "resume"],
    [0.854, "social"],
  ] as const) {
    await sample(phase);
    await expect(
      page.locator('[data-agent="Icons"]:visible').first(),
    ).toBeVisible();
    await expect(
      page.locator(`[data-assembly-icon=${icon}]`).first(),
    ).not.toHaveCSS("translate", "none");
  }
  await sample(1);
  await expect(
    page.locator(".assembly-agent:visible, .assembly-selection:visible"),
  ).toHaveCount(0);
  await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
});
