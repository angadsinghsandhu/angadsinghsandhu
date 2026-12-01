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
  await sample(0.002);
  await expect(page.locator("summary [data-assembly-label]")).toHaveAttribute(
    "data-typed",
    "0",
  );
  for (const kind of ["menu", "cover", "resume", "social"]) {
    await expect(
      page.locator(`[data-assembly-icon=${kind}]`).first(),
    ).toHaveCSS("opacity", "0");
  }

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

  await sample(0.41);
  await expect(page.locator('[data-agent="Layout rule"]')).toBeVisible();
  await expect(page.locator("#about")).toHaveCSS(
    "border-right-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(page.locator("#about")).toHaveCSS(
    "background-image",
    /linear-gradient/,
  );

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
  const iconAgent = page.locator('[data-agent="Icons"]');
  for (const [start, end, icon] of [
    [0.17, 0.23, "menu"],
    [0.63, 0.71, "cover"],
    [0.74, 0.81, "resume"],
    ...Array.from(
      { length: 4 },
      (_, i) =>
        [
          0.84 + (0.155 * i) / 4,
          0.84 + (0.155 * (i + 1)) / 4,
          "social",
        ] as const,
    ),
  ] as const) {
    const target = page
      .locator(`[data-assembly-icon=${icon}]`)
      .nth(icon === "social" ? Math.round(((start - 0.84) * 4) / 0.155) : 0);
    await sample(start + (end - start) * 0.32);
    await expect(iconAgent).toBeVisible();
    await expect(
      page.locator('[data-agent="Icons"] + .assembly-selection'),
    ).toBeVisible();
    await expect(iconAgent.locator(".assembly-click")).toHaveCSS(
      "opacity",
      "0",
    );
    await expect(target).toHaveCSS("opacity", "0");
    for (const fraction of [0.51, 0.65]) {
      await sample(start + (end - start) * fraction);
      await expect(iconAgent.locator(".assembly-click")).not.toHaveCSS(
        "opacity",
        "0",
      );
      await expect(target).toHaveCSS("opacity", "0");
      const [tip, bounds] = await Promise.all([
        iconAgent.boundingBox(),
        target.boundingBox(),
      ]);
      expect(Math.abs(tip!.x - bounds!.x - bounds!.width / 2)).toBeLessThan(1);
      expect(Math.abs(tip!.y - bounds!.y - bounds!.height / 2)).toBeLessThan(1);
    }
    await sample(start + (end - start) * 0.78);
    await expect(target).toHaveCSS("opacity", "1");
    await expect(target).toHaveCSS("translate", "none");
    if (icon === "cover") {
      const offset = await target
        .locator("path")
        .first()
        .evaluate((path) => getComputedStyle(path).strokeDashoffset);
      expect(parseFloat(offset)).toBeGreaterThan(0);
      expect(parseFloat(offset)).toBeLessThan(1);
    }
  }
  await sample(1);
  await expect(
    page.locator(".assembly-agent:visible, .assembly-selection:visible"),
  ).toHaveCount(0);
  await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
});

test("the desktop spread aligns both side columns and fades the project loop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1751, height: 960 });
  await page.goto("/");
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator("[data-project-rail]")).toHaveAttribute(
    "data-loop-ready",
    "",
  );
  const [about, projects, feature] = await Promise.all(
    ["#about", "[data-project-rail]", ".feature"].map((selector) =>
      page.locator(selector).boundingBox(),
    ),
  );
  expect(about!.width).toBeCloseTo(projects!.width, 0);
  expect(about!.y).toBeCloseTo(projects!.y, 0);
  expect(about!.y + about!.height).toBeCloseTo(feature!.y + feature!.height, 0);
  expect(projects!.y + projects!.height).toBeCloseTo(
    feature!.y + feature!.height,
    0,
  );
  const profileHeading = (await page.locator("#about h2").boundingBox())!;
  const projectsHeading = (await page.locator("#portfolio").boundingBox())!;
  expect(profileHeading.y).toBeCloseTo(projectsHeading.y, 0);
  const view = page.locator("[data-project-rail] .window");
  const windowBounds = (await view.boundingBox())!;
  expect(windowBounds.y + windowBounds.height).toBeCloseTo(
    feature!.y + feature!.height,
    0,
  );
  await expect(view).toHaveCSS(
    "mask-image",
    /linear-gradient.*rgba\(0, 0, 0, 0\).*rgba\(0, 0, 0, 0\)/,
  );
  await page.locator("[data-project-rail] .entry a").first().focus();
  await expect(view).toHaveCSS("mask-image", "none");
});
