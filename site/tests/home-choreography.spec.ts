import { expect, test } from "@playwright/test";
import { assemblyDurationMs } from "../src/client/home/assembly";
import { socialWindow } from "../src/client/home/assembly-agent";

test("the swarm measures text, resolves glyphs, draws rules, and places icons", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1374, height: 916 });
  await page.addInitScript(() => {
    let callback: FrameRequestCallback | undefined;
    window.requestAnimationFrame = (next) => {
      callback = next;
      return 1;
    };
    window.cancelAnimationFrame = () => {
      callback = undefined;
    };
    Object.assign(window, {
      stepAssembly(now: number) {
        const pending = callback;
        callback = undefined;
        pending?.(now);
      },
    });
  });
  await page.goto("/");
  for (const name of ["Skip assembly", "Pause artwork", "Pause project list"])
    await expect(page.getByRole("button", { name })).toHaveCount(0);

  const sample = (progress: number) =>
    page.evaluate((p) => {
      (window as unknown as { stepAssembly(now: number): void }).stepAssembly(
        p,
      );
    }, progress * assemblyDurationMs);
  await expect
    .poll(async () => {
      await sample(0);
      return page.locator("body").getAttribute("data-drawing");
    })
    .toBe("");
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
  await sample(0.054);
  const draft = page
    .locator('[data-agent="Type"] + .assembly-selection')
    .first();
  const dragging = await draft.evaluate((selection) => {
    const bounds = selection.getBoundingClientRect();
    const tip = selection.previousElementSibling!.getBoundingClientRect();
    return {
      width: bounds.width,
      height: bounds.height,
      x: tip.left - bounds.right,
      y: tip.top - bounds.bottom,
    };
  });
  expect(dragging.width).toBeGreaterThan(50);
  expect(dragging.height).toBeGreaterThan(40);
  expect(dragging.height).toBeLessThan(280);
  expect(Math.abs(dragging.x)).toBeLessThan(2);
  expect(Math.abs(dragging.y)).toBeLessThan(2);

  await sample(0.072);
  await expect(
    page.locator(".assembly-selection:visible").first(),
  ).toBeVisible();
  await expect(page.locator(".assembly-measure:visible").first()).toHaveText(
    /\d+ × \d+/,
  );
  await expect(name).toHaveAttribute("data-typed", "0");
  await expect(page.locator(".assembly-guardrails:visible")).toBeVisible();

  const firstBounds = (await draft.boundingBox())!;
  await sample(0.269);
  const last = page
    .locator('[data-agent="Type"]:visible + .assembly-selection')
    .first();
  const lastBounds = (await last.boundingBox())!;
  expect(lastBounds.y).toBeCloseTo(firstBounds.y, 0);
  expect(lastBounds.height).toBeCloseTo(firstBounds.height, 0);
  const nameplateTop = (await name.boundingBox())!.y;
  expect(firstBounds.y - nameplateTop).toBeGreaterThan(20);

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

  await sample(0.0735);
  const approaching = (await typeCursor.boundingBox())!;
  await sample(0.0755);
  const writing = (await typeCursor.boundingBox())!;
  expect(Math.abs(approaching.y - writing.y)).toBeLessThan(2);
  expect(Math.abs(approaching.x - writing.x)).toBeLessThan(100);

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
      x: Math.abs(tip.left - glyph.right),
      y: tip.top,
      boxBottom: document
        .querySelector(
          '[data-agent="Type"]:not([hidden]) + .assembly-selection',
        )!
        .getBoundingClientRect().bottom,
    };
  });
  expect(caretDistance.x).toBeLessThan(2);
  expect(caretDistance.y).toBeCloseTo(caretDistance.boxBottom, 0);
  await expect(typeCursor).toBeVisible();

  await sample(0.026);
  expect((await typeCursor.boundingBox())!.x).toBeLessThan(40);
  await sample(0.219);
  expect((await typeCursor.boundingBox())!.x).toBeGreaterThan(1200);

  const progress = await page.evaluate((duration) => {
    for (let i = 100; i < 240; i++) {
      (window as unknown as { stepAssembly(now: number): void }).stepAssembly(
        (i / 250) * duration,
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
  }, assemblyDurationMs);
  expect(Number(progress)).toBeGreaterThan(0);
  expect(Number(progress)).toBeLessThan(1);
  const iconAgent = page.locator('[data-agent="Icons"]');
  for (const [start, end, icon, index] of [
    [0.17, 0.23, "menu", 0],
    [0.63, 0.71, "cover", 0],
    [0.74, 0.81, "resume", 0],
    ...Array.from({ length: 4 }, (_, index) => {
      const window = socialWindow(index, 4);
      return [window.start, window.placed, "social", index] as const;
    }),
  ] as const) {
    const target = page.locator(`[data-assembly-icon=${icon}]`).nth(index);
    const label = target.locator("..").locator("[data-assembly-label]");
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
    for (const fraction of icon === "social" ? [0.47, 0.77] : [0.51, 0.65]) {
      await sample(start + (end - start) * fraction);
      await expect(iconAgent.locator(".assembly-click")).not.toHaveCSS(
        "opacity",
        "0",
      );
      await expect(target).toHaveCSS("opacity", "0");
      if (icon === "social")
        await expect(label).toHaveAttribute("data-typed", "0");
      const [tip, bounds] = await Promise.all([
        iconAgent.boundingBox(),
        target.boundingBox(),
      ]);
      expect(Math.abs(tip!.x - bounds!.x - bounds!.width / 2)).toBeLessThan(1);
      expect(Math.abs(tip!.y - bounds!.y - bounds!.height / 2)).toBeLessThan(1);
    }
    await sample(start + (end - start) * (icon === "social" ? 0.9 : 0.78));
    await expect(target).toHaveCSS("opacity", "1");
    await expect(target).toHaveCSS("translate", "none");
    if (icon === "social") {
      await sample(end + (socialWindow(index, 4).end - end) * 0.65);
      await expect(label.locator("[data-cipher]")).toHaveCount(1);
      await expect(target).toHaveCSS("opacity", "1");
    }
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
  await expect(page.locator("[data-project-rail]")).toHaveAttribute(
    "data-loop-ready",
    "",
    { timeout: 12000 },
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
  expect(projectsHeading.y).toBeCloseTo(projects!.y, 0);
  const profileLink = (await page
    .getByRole("link", { name: "More about me" })
    .boundingBox())!;
  const topSpace = profileHeading.y - about!.y;
  const bottomSpace =
    about!.y + about!.height - profileLink.y - profileLink.height;
  expect(topSpace).toBeGreaterThan(20);
  expect(topSpace).toBeCloseTo(bottomSpace, 0);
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

test("the tall desktop poster fills the viewport with a bounded footer gap", async ({
  page,
}) => {
  for (const [width, height] of [
    [1711, 1035],
    [2559, 1394],
  ]) {
    await page.setViewportSize({ width: width!, height: height! });
    await page.goto("/");

    await expect(page.locator("[data-project-rail]")).toHaveAttribute(
      "data-loop-ready",
      "",
      { timeout: 12000 },
    );
    const { gap, bottom, aligned } = await page
      .locator(".spread")
      .evaluate((spread) => {
        const edge = spread.getBoundingClientRect().bottom;
        const footer = document
          .querySelector("footer")!
          .getBoundingClientRect();
        return {
          gap: footer.top - edge,
          bottom: innerHeight - footer.bottom,
          aligned: [...spread.children].every(
            (column) =>
              Math.abs(column.getBoundingClientRect().bottom - edge) < 1,
          ),
        };
      });
    expect(gap).toBeGreaterThanOrEqual(20);
    expect(gap).toBeLessThanOrEqual(40);
    expect(Math.abs(bottom)).toBeLessThan(2);
    expect(aligned).toBe(true);
    const rail = page.locator("[data-project-rail]");
    await expect(
      rail.locator(".track > ul:first-child li.entry--placeholder"),
    ).toHaveCount(6);
    await expect(rail.locator(".entry--placeholder a")).toHaveCount(0);
    const extra = await rail
      .locator(".track > ul:first-child .entry")
      .evaluateAll((rows) =>
        rows.map((row) => {
          const { paddingBottom } = getComputedStyle(row);
          return (
            row.getBoundingClientRect().bottom -
            row.lastElementChild!.getBoundingClientRect().bottom -
            parseFloat(paddingBottom)
          );
        }),
      );
    expect(extra.every((space) => Math.abs(space - 1) < 1)).toBe(true);
  }
});
