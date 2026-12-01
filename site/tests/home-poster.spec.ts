import { expect, test } from "@playwright/test";

test("the static poster exposes every project once in the rail", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/");
  await expect(page.getByText("Scroll to build the website")).toBeHidden();
  const rail = page.getByRole("navigation", { name: "Project index" });
  await expect(rail.getByRole("list")).toHaveCount(1);
  await expect(rail.getByRole("listitem").getByRole("link")).toHaveCount(3);
  await expect(
    rail.getByRole("listitem").last().getByRole("link"),
  ).toHaveAttribute("href", "/projects/dagnam-ai/");
  await expect(
    page.getByRole("link", { name: "More about me" }),
  ).toHaveAttribute("href", "/resume/");
  const nameplate = page.locator("#nameplate .display-outline");
  const background = await page
    .locator("body")
    .evaluate((body) => getComputedStyle(body).backgroundColor);
  await expect(nameplate).toHaveCSS("-webkit-text-fill-color", background);
  await expect(nameplate).toHaveCSS(
    "-webkit-text-stroke-color",
    "oklch(0.52768 0.21534 29.097)",
  );
  for (const width of [320, 768, 1374]) {
    await page.setViewportSize({ width, height: 916 });
    expect(await page.locator("html").evaluate((el) => el.scrollWidth)).toBe(
      width,
    );
  }
  await page.close();
});

test("a completed rail pauses in place and keeps its focused row in view", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1374, height: 916 });
  await page.goto("/");
  const rail = page.locator("[data-project-rail]");
  await page.getByRole("button", { name: "Skip assembly" }).click();
  const track = rail.locator(".track");
  const position = () => track.evaluate((el) => getComputedStyle(el).transform);
  await expect.poll(position).not.toBe("none");
  await rail.getByRole("heading").hover();
  await expect(track).toHaveCSS("animation-play-state", "paused");
  const frozen = await position();
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  expect(await position()).toBe(frozen);
  await page.mouse.move(0, 0);
  await expect(track).toHaveCSS("animation-play-state", "running");
  await expect.poll(position).not.toBe(frozen);
  await track.evaluate((el) => {
    el.getAnimations()[0]!.currentTime = 20000;
  });
  const link = rail.getByRole("listitem").first().getByRole("link");
  await link.focus();
  await expect(track).toHaveCSS("animation-play-state", "paused");
  const visible = await link.evaluate((el) => {
    const row = el.getBoundingClientRect(),
      clip = el.closest(".window")!.getBoundingClientRect();
    return row.top >= clip.top - 1 && row.bottom <= clip.bottom + 1;
  });
  expect(visible).toBe(true);
  await expect(rail.locator(".copy a:not([tabindex='-1'])")).toHaveCount(0);
  const pause = rail.getByRole("button", { name: "Pause project list" });
  await pause.click();
  await page.locator("#resume").focus();
  await page.mouse.move(0, 0);
  await expect(track).toHaveCSS("animation-play-state", "paused");
  await pause.click();
  await page.locator("#resume").focus();
  await page.mouse.move(0, 0);
  await expect(track).toHaveCSS("animation-play-state", "running");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(track).toHaveCSS("animation-name", "none");
  await expect(rail.locator(".copy")).toBeHidden();
});

test("mobile tab order follows the cover, profile and projects", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto("/");
  await page.getByRole("button", { name: "Skip assembly" }).click();
  await page.locator("#main").focus();
  for (const selector of [".cover", "#resume", "#portfolio a"]) {
    await page.keyboard.press("Tab");
    await expect(page.locator(selector)).toBeFocused();
  }
});

test("two short project rows fill the viewport at the end of a loop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1374, height: 916 });
  await page.goto("/");
  const metrics = await page.locator("[data-project-rail]").evaluate((rail) => {
    for (const list of rail.querySelectorAll("ul")) {
      list.lastElementChild?.remove();
      for (const field of list.querySelectorAll("strong, p"))
        field.textContent = "Short";
    }
    rail.setAttribute("data-loop-ready", "");
    const track = rail.querySelector(".track")!;
    const animation = track.getAnimations()[0]!;
    animation.pause();
    animation.currentTime = 23999;
    const viewport = rail.querySelector(".window")!.getBoundingClientRect();
    const real = track.firstElementChild!.getBoundingClientRect();
    const copy = track.lastElementChild!.getBoundingClientRect();
    return {
      viewport: viewport.height,
      real: real.height,
      bottom: viewport.bottom,
      copyBottom: copy.bottom,
    };
  });
  expect(metrics.viewport).toBeLessThanOrEqual(metrics.real + 1);
  expect(metrics.copyBottom).toBeGreaterThanOrEqual(metrics.bottom - 1);
});

test("the masthead fits a plain fallback font without clipping either name", async ({
  page,
}) => {
  await page.route("**/*barlow*.woff2", (route) => route.abort());
  await page.goto("/");
  await page.addStyleTag({
    content: ":root { --display: Arial, sans-serif; }",
  });
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 1374]) {
    await page.setViewportSize({ width, height: 916 });
    const bounds = await page.locator("#nameplate").evaluate((heading) => {
      const text = document.createRange();
      const parent = heading.getBoundingClientRect();
      return [...heading.children].map((word) => {
        text.selectNodeContents(word);
        const glyphs = text.getBoundingClientRect();
        return {
          left: glyphs.left - parent.left,
          right: parent.right - glyphs.right,
        };
      });
    });
    for (const word of bounds) {
      expect(word.left).toBeGreaterThanOrEqual(-1);
      expect(word.right).toBeGreaterThanOrEqual(-1);
    }
  }
});
