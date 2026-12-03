import { expect, test } from "@playwright/test";

test("the homepage waits for artwork and builds itself without scrolling", async ({
  page,
}) => {
  const { promise: artwork, resolve } = Promise.withResolvers<void>();
  await page.route(/\/pulse[^/]*\.gif$/, async (route) => {
    await artwork;
    await route.continue();
  });
  await page.setViewportSize({ width: 1374, height: 916 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const opening = page.getByText("Building the future...");
  try {
    await expect(opening).toBeVisible();
    await expect(opening).toHaveCSS("font-style", "italic");
    await expect(page.locator("main")).toBeHidden();
    await expect(opening.locator("[data-splash-dot]").last()).toHaveCSS(
      "opacity",
      "1",
    );
    await expect(page.locator("main")).toBeHidden();
  } finally {
    resolve();
  }
  await expect(opening).toBeHidden();
  await expect(page.locator(".assembly-agent:visible").first()).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute(
    "data-assembly-complete",
    "",
    { timeout: 12000 },
  );
  await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
  await expect(page.locator("[data-cover-media] img")).toHaveAttribute(
    "src",
    /\.gif$/,
  );
  expect(
    await page.evaluate(() => ({
      y: scrollY,
      extra: document.documentElement.scrollHeight - innerHeight,
    })),
  ).toEqual({ y: 0, extra: 0 });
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
  await expect(page.getByText("Building the future...")).toBeHidden();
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
  const opening = page.getByText("Building the future...");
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

test("the keyboard skip link completes the homepage during asset loading", async ({
  page,
}) => {
  const { promise: artwork, resolve } = Promise.withResolvers<void>();
  await page.route(/\/pulse[^/]*\.gif$/, async (route) => {
    await artwork;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  try {
    await expect(page.getByText("Building the future...")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("link", { name: "Skip to content" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("body")).toHaveAttribute(
      "data-assembly-complete",
      "",
    );
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
  } finally {
    resolve();
  }
  await expect(page.locator(".assembly-agent:visible")).toHaveCount(0);
});

test("a failed artwork request and unavailable decode leave the still image available", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLImageElement.prototype, "decode", {
      value: undefined,
    });
  });
  await page.route(/\/pulse[^/]*\.gif$/, (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute(
    "data-assembly-complete",
    "",
    { timeout: 12000 },
  );
  await expect(page.locator("[data-cover-media] img")).toHaveAttribute(
    "src",
    /\.webp$/,
  );
});

test("missing visual APIs leave the full poster and links available", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(Intl, "Segmenter", { value: undefined }),
  );
  await page.goto("/");
  await expect(page.getByText("Building the future...")).toBeHidden();
  await expect(page.locator("[data-untyped]")).toHaveCount(0);
  await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
  await page.getByRole("link", { name: "More about me" }).click();
  await expect(page).toHaveURL(/\/resume\/$/);
});

test("mobile builds at the top and keeps normal scrolling after completion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute(
    "data-assembly-complete",
    "",
    { timeout: 12000 },
  );
  expect(await page.evaluate(() => scrollY)).toBe(0);
  const distance = await page.evaluate(
    () => document.documentElement.scrollHeight - innerHeight,
  );
  expect(distance).toBeGreaterThan(0);
  await page.evaluate((y) => scrollTo(0, y), distance);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(distance);
  for (const icon of await page.locator("[data-assembly-icon=social]").all())
    await expect(icon).toHaveCSS("opacity", "1");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.getByText("Building the future...")).toBeHidden();
  await expect(page.locator(".assembly-agent:visible")).toHaveCount(0);
});

test("reduced motion shows the complete poster and still image immediately", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByText("Building the future...")).toBeHidden();
  await expect(page.locator("body")).toHaveAttribute(
    "data-assembly-complete",
    "",
  );
  await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
  await expect(page.locator("[data-cover-media] img")).toHaveAttribute(
    "src",
    /\.webp$/,
  );
  await expect(page.locator(".assembly-agent:visible")).toHaveCount(0);
});

test("the splash reveals each dot before an already-loaded page assembles", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const splash = page.getByRole("status");
  const dots = splash.locator("[data-splash-dot]");
  await expect(splash).toBeVisible();
  await expect(dots).toHaveCount(3);
  const time = await splash.evaluate((element) => {
    const dot = element.querySelector("[data-splash-dot]")!;
    return Number(dot.getAnimations()[0]!.currentTime);
  });
  for (const [at, visible] of [
    [250, 0],
    [750, 1],
    [1250, 2],
    [1530, 3],
  ]) {
    const opacities = await dots.evaluateAll(
      (elements, elapsed) =>
        elements.map((element) => {
          element.getAnimations()[0]!.currentTime = elapsed;
          return getComputedStyle(element).opacity;
        }),
      at,
    );
    expect(opacities.filter((opacity) => opacity === "1")).toHaveLength(
      visible!,
    );
  }
  await page.clock.runFor(Math.max(0, 1400 - time));
  await expect(splash).toBeVisible();
  await expect(page.locator("main")).toBeHidden();
  await page.clock.runFor(1200);
  await expect(splash).toBeHidden();
});

test("the homepage plays on first open and reload, and skips the entrance on return", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1374, height: 916 });
  const splash = page.getByText("Building the future...");
  const complete = page.locator("body");
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(splash).toBeVisible();
  await expect(complete).toHaveAttribute("data-assembly-complete", "", {
    timeout: 12000,
  });
  await page
    .getByRole("navigation", { name: "Portfolio" })
    .getByRole("link", { name: "Projects" })
    .click();

  const { promise: resume, resolve } = Promise.withResolvers<void>();
  const assemblyModule = "**/HomeAssembly.astro_astro_type_script*.js";
  await page.route(
    assemblyModule,
    async (route) => {
      await resume;
      await route.continue();
    },
    { times: 1 },
  );
  try {
    await page
      .getByRole("banner")
      .getByRole("link", { name: "AS — Angad Sandhu" })
      .click({ noWaitAfter: true });
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("#nameplate")).toHaveText(/Angad\s+Sandhu/);
    await expect(splash).toHaveCount(1);
    expect(await splash.isVisible()).toBe(false);
  } finally {
    resolve();
  }
  await expect(complete).toHaveAttribute("data-assembly-complete", "");
  await expect(page.locator("[data-project-rail]")).toHaveAttribute(
    "data-loop-ready",
    "",
  );
  await expect(page.locator("[data-cover-media] img")).toHaveAttribute(
    "src",
    /\.gif$/,
  );

  await page
    .getByRole("navigation", { name: "Portfolio" })
    .getByRole("link", { name: "Projects" })
    .click();
  await page.goBack({ waitUntil: "domcontentloaded" });
  await expect(splash).toBeHidden();
  await expect(complete).toHaveAttribute("data-assembly-complete", "");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(splash).toBeVisible();
});
