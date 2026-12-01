import { expect, test } from "@playwright/test";

test("the opening screen masks the page and scroll hands off to the swarm", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1374, height: 916 });
  await page.goto("/");
  const opening = page.getByText("Scroll to build the website");
  await expect(opening).toBeInViewport();
  await expect(page.locator(".assembly-intro-art")).toHaveCSS(
    "background-image",
    /assembly-intro.*[.]gif/,
  );
  await expect(page.locator("header")).toBeHidden();
  await expect(page.locator("main")).toBeHidden();
  await expect(page.locator("footer")).toBeHidden();
  await expect(page.locator("[data-cover-media] img")).toHaveAttribute(
    "src",
    /\.webp$/,
  );
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.mouse.wheel(0, 80);
  await expect(opening).toBeHidden();
  await expect(page.locator(".assembly-agent:visible").first()).toBeVisible();
  await expect(page.locator("[data-assembly-icon=menu]")).toHaveCSS(
    "opacity",
    "0",
  );
  await expect(page.locator("header")).toHaveCSS(
    "border-bottom-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(page.locator("body")).toHaveCSS("--rail-guide", "0");
  await expect(page.locator("body")).toHaveCSS("--footer-guide", "0");
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(
    page.getByRole("heading", { name: "Find me online" }),
  ).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("--footer-guide", "1");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(opening).toBeVisible();
  await page.getByRole("link", { name: "Skip to content" }).focus();
  await page.keyboard.press("Enter");
  await expect(opening).toBeHidden();
  await expect(page.locator("header")).toBeVisible();
});

test("a missing assembly module releases the opening overlay", async ({
  page,
}) => {
  await page.route("**/HomeAssembly.astro_astro_type_script*.js", (route) =>
    route.abort(),
  );
  await page.goto("/");
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-assembly-ready",
    "",
  );
  await expect(page.getByText("Scroll to build the website")).toBeHidden();
  await expect(page.getByRole("link", { name: "More about me" })).toBeVisible();
});

test("a late assembly module keeps the static page after the fallback", async ({
  page,
}) => {
  const { promise: resume, resolve } = Promise.withResolvers<void>();
  await page.route(
    "**/HomeAssembly.astro_astro_type_script*.js",
    async (route) => {
      await resume;
      await route.continue();
    },
  );
  await page.goto("/", { waitUntil: "commit" });
  const opening = page.getByText("Scroll to build the website");
  try {
    await expect(opening).toBeVisible();
    await expect(opening).toBeHidden();
  } finally {
    resolve();
  }
  await expect(page.locator("body")).toHaveAttribute("data-assembly-ready", "");
  await expect(opening).toBeHidden();
  await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
});

test("a scroll scrubs real labels, reverses and respects focus and motion preference", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1374, height: 916 });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-pinned", "");
  const sample = async (p: number) => {
    await page.evaluate(
      (p) =>
        scrollTo(0, p * (document.documentElement.scrollHeight - innerHeight)),
      p,
    );
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
  };
  for (const [selector, p] of [
    ["header [data-assembly-label]", 0.031],
    ["[data-assembly=cover-title]", 0.58],
    ["[data-assembly=project-summary]", 0.55],
    ["[data-assembly=cta]", 0.73],
    ["footer [data-assembly-label]", 0.851],
  ] as const) {
    await sample(p);
    const labels = page.locator(selector);
    await expect
      .poll(() =>
        labels.evaluateAll((els) =>
          els.some(
            (el) =>
              Number(el.getAttribute("data-typed")) > 0 &&
              Number(el.getAttribute("data-typed")) <
                Number(el.getAttribute("data-length")),
          ),
        ),
      )
      .toBe(true);
    await expect(page.locator(".assembly-agent:visible").first()).toBeVisible();
  }
  await expect(
    page.locator("[data-assembly=cover-title] [data-untyped]"),
  ).toHaveText("");
  await sample(0.875);
  await expect(
    page.locator(".assembly-agent:visible").filter({ hasText: "Index · type" }),
  ).toBeInViewport();
  await sample(0.996);
  const footerAgent = page
    .locator(".assembly-agent:visible")
    .filter({ hasText: "Nav · type" });
  await expect(footerAgent).toHaveCount(1);
  const caret = await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Buy Me a Coffee", exact: true })
    .locator("[data-assembly-label]")
    .evaluate((label) => {
      const { right, bottom } = label
        .querySelector("[data-cipher]")!
        .getBoundingClientRect();
      return { x: right, y: bottom };
    });
  const tip = (await footerAgent.boundingBox())!;
  expect(caret.x).toBeGreaterThan(1374 - 82);
  expect(Math.abs(tip.x - caret.x)).toBeLessThan(1);
  expect(Math.abs(tip.y - caret.y)).toBeLessThan(1);
  const badge = (await footerAgent.locator("span").boundingBox())!;
  expect(badge.x + badge.width).toBeLessThanOrEqual(1374);

  await sample(0.15);
  await expect(page.locator("[data-assembly=cover-title]")).toHaveAttribute(
    "data-typed",
    "0",
  );
  await page.locator("#resume").focus();
  await expect(page.locator("#resume [data-untyped]")).toHaveText("");
  await sample(1);
  await expect(page.locator("[data-project-rail]")).toHaveAttribute(
    "data-loop-ready",
    "",
  );
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator("[data-project-rail]")).not.toHaveAttribute(
    "data-loop-ready",
    "",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.locator("[data-assembly=cover-title] [data-untyped]"),
  ).toHaveText("");
});

test("artwork preloads during the opening and plays only after placement", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1374, height: 916 });
  const transfers: string[] = [];
  page.on("request", (request) => {
    if (/\/pulse[^/]*[.]gif$/.test(request.url()))
      transfers.push(request.url());
  });
  await page.goto("/");
  const artwork = page.locator("[data-cover-media] img");
  const stage = page.locator(".assembly-stage");
  await expect.poll(() => transfers.length).toBe(1);
  await page.evaluate(() =>
    scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.38),
  );
  await expect(page.locator("[data-placing] .assembly-handle")).toHaveCount(4);
  await stage.screenshot({ path: info.outputPath("intermediate.png") });
  await expect(artwork).toHaveAttribute("src", /[.]webp$/);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(artwork).toHaveAttribute("src", /[.]gif$/);
  await artwork.evaluate((image: HTMLImageElement) => image.decode());
  const frame = await artwork.screenshot();
  await expect
    .poll(async () => (await artwork.screenshot()).equals(frame))
    .toBe(false);
  await stage.screenshot({ path: info.outputPath("complete.png") });
  await page.evaluate(() => scrollTo(0, 0));
  await expect(artwork).toHaveAttribute("src", /[.]webp$/);
  await expect(page.getByText("Scroll to build the website")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(artwork).toHaveAttribute("src", /[.]webp$/);
  await expect(page.getByText("Scroll to build the website")).toBeHidden();
});

test("missing visual APIs leave the full poster and links available", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(Intl, "Segmenter", { value: undefined }),
  );
  await page.goto("/");
  await expect(page.getByText("Scroll to build the website")).toBeHidden();
  await expect(page.locator("[data-untyped]")).toHaveCount(0);
  await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
  await page.getByRole("link", { name: "More about me" }).click();
  await expect(page).toHaveURL(/\/resume\/$/);
});

test("320px natural scroll draws the masthead and lower labels in view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  await expect(page.getByText("Scroll to build the website")).toBeInViewport();
  await expect(page.locator("body")).not.toHaveAttribute("data-pinned", "");
  const masthead = page.locator(
    "header [data-assembly-label], #nameplate [data-assembly]",
  );
  const mastheadIsSet = () =>
    masthead.evaluateAll((labels) =>
      labels.every(
        (label) =>
          label.getAttribute("data-typed") ===
          label.getAttribute("data-length"),
      ),
    );
  expect(await mastheadIsSet()).toBe(false);
  const media = page.locator("[data-cover-media]");
  const cover = await page.locator(".cover").boundingBox();
  expect(cover).not.toBeNull();
  expect(await media.boundingBox()).not.toEqual(cover);
  await expect(media).toHaveCSS("opacity", "0");
  await page.evaluate(() => scrollTo(0, 23));
  await expect(page.getByText("Scroll to build the website")).toBeHidden();
  const firstName = page.locator("[data-assembly=first-name]");
  await expect(firstName).toHaveAttribute("data-typed", /[1-4]/);
  await page.evaluate(() => scrollTo(0, 36));
  await expect(media).not.toHaveCSS("opacity", "0");
  await expect(media).not.toHaveCSS("opacity", "1");

  const sawPartial = await page.evaluate(async () => {
    const distance = document.documentElement.scrollHeight - innerHeight;
    for (let step = 1; step < 24; step++) {
      scrollTo(0, (step * distance) / 24);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      for (const label of document.querySelectorAll<HTMLElement>(
        "[data-assembly=project-summary], footer [data-assembly-label]",
      )) {
        const { top, bottom } = label.getBoundingClientRect();
        const typed = Number(label.dataset.typed);
        if (
          top >= 0 &&
          bottom <= innerHeight &&
          typed > 0 &&
          typed < Number(label.dataset.length)
        )
          return scrollY > 0;
      }
    }
    return false;
  });
  expect(sawPartial).toBe(true);

  for (const y of [20, 21]) {
    await page.evaluate(async (position) => {
      scrollTo(0, position);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    }, y);
    const icon = page.locator("[data-assembly-icon=menu]");
    const agent = page.locator('[data-agent="Icons"]');
    await expect(agent).toBeVisible();
    await expect(agent.locator(".assembly-click")).not.toHaveCSS(
      "opacity",
      "0",
    );
    await expect(icon).toHaveCSS("opacity", "0");
    const { y: tip, center } = await icon.evaluate((element) => {
      const slot = element.getBoundingClientRect();
      const cursor = document.querySelector('[data-agent="Icons"]')!;
      return {
        y: cursor.getBoundingClientRect().top,
        center: slot.top + slot.height / 2,
      };
    });
    expect(tip).toBeGreaterThanOrEqual(0);
    expect(tip).toBeCloseTo(center, 0);
  }

  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(mastheadIsSet).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.getByText("Scroll to build the website")).toBeVisible();
  expect(await mastheadIsSet()).toBe(false);
});

test("wrapped mobile footer places all four icons with two centered clicks each", async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 680 });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const pulses = await page.evaluate(async () => {
    const icons = [...document.querySelectorAll("[data-assembly-icon=social]")];
    const cursor = document.querySelector('[data-agent="Icons"]')!;
    const ring = cursor.querySelector(".assembly-click")!;
    const limit = document.documentElement.scrollHeight - innerHeight;
    const pulses = icons.map(() => 0);
    let last = -1;
    for (let y = Math.max(1, limit - 180); y < limit; y++) {
      scrollTo(0, y);
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const tip = cursor.getBoundingClientRect();
      const index =
        !cursor.hasAttribute("hidden") &&
        Number(getComputedStyle(ring).opacity) > 0
          ? icons.findIndex((icon) => {
              const slot = icon.getBoundingClientRect();
              const typed = icon
                .parentElement!.querySelector("[data-assembly-label]")!
                .getAttribute("data-typed");
              return (
                typed === "0" &&
                getComputedStyle(icon).opacity === "0" &&
                slot.bottom < innerHeight &&
                Math.abs(tip.left - slot.left - slot.width / 2) < 1 &&
                Math.abs(tip.top - slot.top - slot.height / 2) < 1
              );
            })
          : -1;
      if (index >= 0 && index !== last) pulses[index]!++;
      last = index;
    }
    return pulses;
  });
  expect(pulses).toEqual([2, 2, 2, 2]);
});

test("a tiny natural scroll range leaves the complete poster visible", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  const height = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollHeight - 20;
  });
  await page.setViewportSize({ width: 320, height });
  await expect(page.locator("body")).not.toHaveAttribute("data-drawing", "");
  await expect(page.getByText("Scroll to build the website")).toBeHidden();
  for (const icon of await page.locator("[data-assembly-icon=social]").all())
    await expect(icon).toHaveCSS("opacity", "1");
});

test("a tall narrow viewport renders the complete poster without a scroll range", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 1800 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    1800,
  );
  await expect(page.getByText("Scroll to build the website")).toBeHidden();
  const labels = page.locator("[data-length]");
  expect(await labels.count()).toBeGreaterThan(10);
  expect(
    await labels.evaluateAll((elements) =>
      elements.every(
        (element) =>
          element.getAttribute("data-typed") ===
          element.getAttribute("data-length"),
      ),
    ),
  ).toBe(true);
  await expect(page.locator("[data-cover-media]")).toHaveCSS("opacity", "1");
  await expect(page.locator(".assembly-agent:visible")).toHaveCount(0);
});

test("a short desktop scrolls through the entire unpinned assembly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto("/");
  await expect(page.getByText("Scroll to build the website")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("body")).not.toHaveAttribute("data-pinned", "");
  const distance = await page.evaluate(
    () => document.documentElement.scrollHeight - innerHeight,
  );
  await page.evaluate(async (y) => {
    scrollTo(0, y);
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  }, distance);
  expect(await page.evaluate(() => scrollY)).toBe(distance);
  await expect(page.locator("[data-assembly-icon=cover]")).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(page.locator("[data-assembly-icon=resume]")).toHaveCSS(
    "opacity",
    "1",
  );
});
