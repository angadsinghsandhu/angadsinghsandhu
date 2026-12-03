import { expect, test } from "@playwright/test";

test("interior titles share the local display face and reflow at large text sizes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const path of [
    "/projects/",
    "/projects/dagnam-ai/",
    "/resume/",
    "/music/",
    "/music/never-gonna-give-you-up/",
    "/movies/",
    "/interesting/",
    "/blog/",
    "/search/",
    "/library/",
  ]) {
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% }" });
    const title = page.locator("main h1");
    await expect(title).toHaveCSS("font-family", /Barlow Condensed/);
    expect(
      await title.evaluate(async (heading) => {
        await document.fonts.ready;
        return document.fonts.check(
          '900 2rem "Barlow Condensed"',
          heading.textContent ?? "",
        );
      }),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
    if (path === "/projects/") {
      const menu = page.locator("summary");
      await expect(menu).toHaveAccessibleName("Menu");
      await menu.click();
      const interesting = page
        .getByRole("navigation", { name: "Portfolio" })
        .getByRole("link", { name: "Interesting Stuff" });
      await interesting.focus();
      await expect(interesting).toBeInViewport();
      await expect(interesting).toBeFocused();
    }
  }
});
