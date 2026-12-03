import { expect, test, type Locator } from "@playwright/test";

const labels = [
  "Projects",
  "Interview",
  "Notes",
  "Resume",
  "Blog",
  "Music",
  "Movies",
  "Interesting Stuff",
];
const paths = [
  "/projects/",
  "/interview/",
  "/library/",
  "/resume/",
  "/blog/",
  "/music/",
  "/movies/",
  "/interesting/",
];

async function expectLinks(group: Locator, from: number, to: number) {
  const links = group.getByRole("link");
  await expect(links).toHaveText(labels.slice(from, to));
  for (const [index, href] of paths.slice(from, to).entries()) {
    const link = links.nth(index);
    await expect(link).toHaveAttribute("href", href);
    const bounds = await link.boundingBox();
    expect(bounds!.width).toBeGreaterThanOrEqual(44);
    expect(bounds!.height).toBeGreaterThanOrEqual(44);
  }
}

for (const width of [320, 390, 620, 621, 768, 1440]) {
  for (const path of ["/", "/blog/"]) {
    test(`Scope header at ${width}px on ${path}`, async ({ page }) => {
      const mobile = width <= 620;
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const banner = page.getByRole("banner");
      const brand = banner.getByRole("link", { name: "AS — Angad Sandhu" });
      const nav = banner.getByRole("navigation", { name: "Portfolio" });
      const menu = nav.locator("summary");
      await expect(brand).toHaveText("AS");
      await expect(brand).toHaveAttribute("href", "/");
      expect((await brand.boundingBox())!.width).toBeGreaterThanOrEqual(44);
      await expect(menu).toHaveAccessibleName(mobile ? "Menu" : "More");
      expect((await menu.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expectLinks(nav, 0, mobile ? 0 : 5);

      const main = page.locator("main");
      const before = await main.boundingBox();
      const height = path === "/" ? 57 : 65;
      expect((await banner.boundingBox())!.height).toBeCloseTo(height, 0);
      expect(before!.y).toBeCloseTo(height, 0);
      if (!mobile) {
        const controls = await nav
          .locator(":scope > a, summary")
          .evaluateAll((items) =>
            items.map((item) => {
              const { left, right, top, height } = item.getBoundingClientRect();
              return { left, right, top, height };
            }),
          );
        const gap = controls[1].left - controls[0].right;
        expect(gap).toBeGreaterThan(0);
        for (const [index, control] of controls.entries()) {
          expect(control.top).toBeCloseTo(controls[0].top);
          expect(control.height).toBeCloseTo(controls[0].height);
          if (index)
            expect(control.left - controls[index - 1].right).toBeCloseTo(gap);
        }
      }

      await menu.click();
      await expectLinks(nav.locator("ul"), mobile ? 0 : 5, 8);
      await expect(nav.getByRole("link")).toHaveCount(8);
      expect(await main.boundingBox()).toEqual(before);
      expect(
        await page.locator("html").evaluate((root) => root.scrollWidth),
      ).toBe(width);
    });
  }
}

test("mobile touch menu scrolls in landscape and survives resizing", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 250 },
    hasTouch: true,
  });
  await page.goto("/blog/");
  const nav = page.getByRole("navigation", { name: "Portfolio" });
  const menu = nav.locator("summary");
  await menu.tap();
  const panel = nav.locator("ul");
  await expect(panel).toBeInViewport({ ratio: 0.99 });
  await expect(panel.getByRole("link").last()).not.toBeInViewport();
  await panel.getByRole("link").last().scrollIntoViewIfNeeded();
  await expect(panel.getByRole("link").last()).toBeInViewport();
  await panel.getByRole("link", { name: "Projects" }).focus();
  await page.setViewportSize({ width: 768, height: 700 });
  await expect(menu).toHaveAccessibleName("More");
  await expectLinks(panel, 5, 8);
  await expect(menu).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(panel).toBeHidden();
  await menu.tap();
  await expectLinks(panel, 5, 8);
  await page.locator("main h1").tap();
  await expect(panel).toBeHidden();
  await page.close();
});

test("desktop Scope follows hover and preserves keyboard focus and current page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/blog/");
  const nav = page.getByRole("navigation", { name: "Portfolio" });
  const brackets = nav.locator("[data-scope-brackets]");
  const projects = nav.getByRole("link", { name: "Projects" });
  const interview = nav.getByRole("link", { name: "Interview" });
  const blog = nav.getByRole("link", { name: "Blog" });
  const menu = nav.locator("summary");
  const panel = nav.locator("ul");
  const expectBracketsOn = async (target: Locator) => {
    const { x, width } = (await target.boundingBox())!;
    await expect(brackets).toHaveCSS("opacity", "1");
    await expect
      .poll(async () => (await brackets.boundingBox())!.x)
      .toBeCloseTo(x);
    await expect
      .poll(async () => (await brackets.boundingBox())!.width)
      .toBeCloseTo(width);
  };
  await projects.hover();
  await expectBracketsOn(projects);
  await interview.hover();
  await expectBracketsOn(interview);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(projects).toBeFocused();
  await page.locator("main h1").hover();
  await expectBracketsOn(projects);
  expect(
    await projects.evaluate((link) => link.matches(":focus-visible")),
  ).toBe(true);
  await expect(blog).toHaveAttribute("aria-current", "page");
  await expect(blog).toHaveCSS("text-decoration-line", "underline");
  await expect(projects).toHaveCSS("outline-style", "solid");

  await menu.focus();
  await page.keyboard.press("Tab");
  await expect(nav.getByRole("link")).toHaveCount(5);
  expect(
    await panel.evaluate((list) => list.contains(document.activeElement)),
  ).toBe(false);
  await menu.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("link").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(panel).toBeHidden();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await projects.hover();
  await expect(brackets).toHaveCSS("transition-duration", "0s");
  await menu.click();
  await expect(menu.locator("[data-assembly-icon]")).toHaveCSS(
    "transition-duration",
    "0s",
  );
});

test("the mobile disclosure works without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 320, height: 800 },
  });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Portfolio" });
  await nav.locator("summary").click();
  await expectLinks(nav.locator("ul"), 0, 8);
  await nav.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(page).toHaveURL(/\/resume\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Résumé");
  await page.close();
});

test("the enlarged home header leaves room for the scrollable menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 250 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  const banner = page.getByRole("banner");
  await banner.locator("summary").click();
  const panel = banner.locator("ul");
  await expect(panel).toBeInViewport({ ratio: 0.99 });
  expect((await panel.boundingBox())!.y).toBeCloseTo(
    (await banner.boundingBox())!.height,
    0,
  );
  const last = panel.getByRole("link", { name: "Interesting Stuff" });
  await last.focus();
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport();
});
