import { statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { profile } from "../src/content/editorial";

for (const width of [320, 1280]) {
  test(`primary navigation is usable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const navigation = page.getByRole("navigation", {
      name: "Portfolio",
      exact: true,
    });
    await expect(
      navigation.getByRole("link", { name: "Interview" }),
    ).toBeVisible();
    if (width === 320) {
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Skip to content" }),
      ).toBeFocused();
    }
    await navigation.locator("summary").click();
    await navigation.getByRole("link", { name: "Résumé", exact: true }).click();
    await expect(page).toHaveURL(/\/resume\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Résumé" }),
    ).toBeVisible();
    expect(
      await page.locator("html").evaluate((root) => root.scrollWidth),
    ).toBe(width);
  });
}

test("the home monogram is included in its accessible name", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("banner").getByRole("link", {
      name: "AS — Angad Sandhu",
      exact: true,
    }),
  ).toHaveText("AS");

  await page.goto("/blog/");
  await expect(
    page.getByRole("banner").getByRole("link", {
      name: "Angad Sandhu",
      exact: true,
    }),
  ).toHaveText("Angad Sandhu");
});

test("the desktop menu has a stable name and avoids a second Projects link", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/blog/");
  const navigation = page.getByRole("navigation", {
    name: "Portfolio",
    exact: true,
  });
  const menu = navigation.locator("summary");
  await expect(menu).toHaveAttribute("aria-label", "Menu");
  await expect(menu.locator("[data-assembly-label]")).toHaveText("Menu");
  await menu.click();
  await expect(
    navigation.getByRole("link", { name: "Projects", exact: true }),
  ).toHaveCount(1);
  await navigation.getByRole("link", { name: "Résumé", exact: true }).focus();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(
    navigation.getByRole("link", { name: "Résumé", exact: true }),
  ).toBeHidden();
});

test("shared navigation follows the editorial destinations without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/blog/");
  const header = page.getByRole("navigation", {
    name: "Portfolio",
    exact: true,
  });
  const footer = page.getByRole("contentinfo");
  for (const [label, href] of [
    ["Projects", "/projects/"],
    ["Interview", "/interview/"],
    ["Notes", "/library/"],
    ["Music", "/music/"],
  ]) {
    await expect(
      header.getByRole("link", { name: label, exact: true }),
    ).toHaveAttribute("href", href);
  }
  await expect(
    footer.getByRole("heading", { name: "Find me online" }),
  ).toBeVisible();
  await expect(footer.getByRole("link")).toHaveText(
    profile.links.map(({ label }) => label),
  );
  for (const { label, href, icon } of profile.links) {
    const link = footer.getByRole("link", { name: label, exact: true });
    await expect(link).toHaveAttribute("href", href);
    const logo = link.locator('svg[aria-hidden="true"] use');
    await expect(logo).toHaveAttribute(
      "href",
      new RegExp(`^/.*\\.svg#${icon}$`),
    );
    await expect
      .poll(() =>
        logo.evaluate((element) => (element as SVGUseElement).getBBox().width),
      )
      .toBeGreaterThan(0);
  }
  await header.locator("summary").click();
  await header.getByRole("link", { name: "Résumé", exact: true }).click();
  await expect(page).toHaveURL(/\/resume\/$/);
  await page.setViewportSize({ width: 320, height: 900 });
  const menu = header.locator("summary");
  const menuTarget = await menu.boundingBox();
  expect(menuTarget?.width).toBeGreaterThanOrEqual(44);
  expect(menuTarget?.height).toBeGreaterThanOrEqual(44);
  await menu.click();
  await header.getByRole("link", { name: "Notes", exact: true }).click();
  await expect(page).toHaveURL(/\/library\/$/);
  await page.close();
});

test("shared links underline on hover and show an outline on keyboard focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/blog/");
  const link = page
    .getByRole("navigation", { name: "Portfolio", exact: true })
    .getByRole("link", { name: "Projects", exact: true });
  const socialLink = page
    .getByRole("contentinfo")
    .getByRole("link", { name: "LinkedIn" });
  const underline = (target: typeof link) =>
    target
      .locator("span")
      .evaluate((span) => getComputedStyle(span, "::after").transform);
  expect(await underline(socialLink)).toBe("matrix(0, 0, 0, 1, 0, 0)");
  await socialLink.hover();
  expect(await underline(socialLink)).toBe("matrix(1, 0, 0, 1, 0, 0)");
  expect(await underline(link)).toBe("matrix(0, 0, 0, 1, 0, 0)");
  await link.hover();
  expect(await underline(link)).toBe("matrix(1, 0, 0, 1, 0, 0)");
  await page.mouse.move(0, 0);
  for (let step = 0; step < 3; step++) await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS("outline-style", "solid");
  expect(await underline(link)).toBe("matrix(1, 0, 0, 1, 0, 0)");
});

test("editorial pages fit long titles and retain sparse states at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/interesting/");
  const title = page.getByRole("heading", {
    name: "Interesting Stuff",
    level: 1,
  });
  await expect(title).toHaveCSS("text-transform", "uppercase");
  await page.addStyleTag({
    content:
      ':root { --editorial-display: "Unavailable display font", var(--font); }',
  });
  expect(await page.locator("html").evaluate((root) => root.scrollWidth)).toBe(
    320,
  );
  await expect(page.getByText("No links collected here yet.")).toBeVisible();
  await page.goto("/projects/");
  const project = page
    .getByRole("main")
    .getByRole("link", { name: "Temporal Topic Analysis Demo" });
  await expect(project).toBeVisible();
  await project.click();
  await expect(
    page.getByRole("heading", {
      name: "Temporal Topic Analysis Demo",
      level: 1,
    }),
  ).toBeVisible();
  expect(await page.locator("html").evaluate((root) => root.scrollWidth)).toBe(
    320,
  );
});

test("home exposes featured artwork and actions with reduced motion and JavaScript disabled", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    reducedMotion: "reduce",
    baseURL,
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Angad Sandhu" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Featured link" }).locator("img"),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "More about me" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Projects", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".cover img")).toHaveCSS("animation-name", "none");
  await page.close();
});

test("first-release indexes have no broken local links", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const indexes = [
    "/",
    "/projects/",
    "/resume/",
    "/music/",
    "/blog/",
    "/movies/",
    "/interesting/",
    "/interview/",
    "/library/",
  ];
  const targets = new Set<string>();
  for (const index of indexes) {
    const response = await page.goto(index);
    expect(response?.status(), index).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const href of await page
      .locator("a[href]")
      .evaluateAll((links) =>
        links.map((link) => (link as HTMLAnchorElement).href),
      )) {
      if (new URL(href).origin === new URL(page.url()).origin)
        targets.add(href);
    }
  }
  for (const href of targets) {
    const url = new URL(href);
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
    if (url.hash) {
      await page.goto(href);
      await expect(page.locator(url.hash)).toBeAttached();
    }
  }
});

test("legacy entry points keep their useful targets", async ({ page }) => {
  const output = process.env.PORTFOLIO_PAIRED_PREVIEW_DIR || "dist";
  expect(statSync(join(output, "portfolio-details.html")).isFile()).toBe(true);
  await page.goto("/index.html");
  for (const id of ["hero", "about", "resume", "portfolio", "contact"]) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }
  const legacy = await page.goto("/portfolio-details.html");
  expect(legacy?.status()).toBe(200);
  await expect(page).toHaveURL(/\/portfolio-details\.html$/);
  await page
    .getByRole("main")
    .getByRole("link", { name: "Browse projects" })
    .click();
  await expect(page).toHaveURL(/\/projects\/$/);
});

test("production indexes and detail routes exclude fixture content", async ({
  page,
  request,
}) => {
  for (const [index, slug] of [
    ["projects", "fixture-project"],
    ["music", "fixture-release"],
  ]) {
    await page.goto(`/${index}/`);
    await expect(
      page.getByText(/fixture project|fixture release/i),
    ).toHaveCount(0);
    expect((await request.get(`/${index}/${slug}/`)).status()).toBe(404);
  }
  expect((await request.get("/fixtures/audio/")).status()).toBe(404);
});

test("résumé publication follows the approved editorial state", async ({
  page,
  request,
}) => {
  await page.goto("/resume/");
  const link = page.getByRole("link", { name: "Download PDF" });
  if (!profile.resume) {
    await expect(
      page.getByText("The résumé is being prepared for publication.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(link).toHaveCount(0);
    return;
  }

  await expect(link).toHaveAttribute("href", "/resume.pdf");
  const response = await request.get("/resume.pdf", { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(
    /^application\/pdf(?:;|$)/i,
  );

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    link.click(),
  ]);
  expect(new URL(download.url()).pathname).toBe("/resume.pdf");
  const pdf = await readFile(await download.path());
  expect(pdf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
});

test("drafts are excluded and a fixture project links to its details", async ({
  page,
  request,
}) => {
  const origin = "http://127.0.0.1:4390";
  await page.goto(`${origin}/projects/`);
  await page.getByRole("link", { name: "Fixture project" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Fixture project" }),
  ).toBeVisible();
  expect(
    (await request.get(`${origin}/projects/draft-project/`)).status(),
  ).toBe(404);
});

test("the published music video requests its player only after Play", async ({
  page,
  baseURL,
}) => {
  const embedUrl = "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ";
  const siteOrigin = new URL("/", baseURL).origin;
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== siteOrigin)
      externalRequests.push(request.url());
  });
  await page.route(embedUrl, (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>YouTube</title>" }),
  );

  await page.goto("/music/");
  await page.getByRole("link", { name: "Never Gonna Give You Up" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Never Gonna Give You Up" }),
  ).toBeVisible();
  await expect(
    page.getByText(/Rick Astley’s official music video/),
  ).toBeVisible();
  await expect(page.locator("main img, main iframe")).toHaveCount(0);
  expect(externalRequests).toEqual([]);

  const [response] = await Promise.all([
    page.waitForResponse(embedUrl),
    page.getByRole("button", { name: "Play release" }).click(),
  ]);
  expect(response.ok()).toBe(true);
  await expect(page.locator("iframe")).toHaveAttribute("src", embedUrl);
  await page.getByRole("button", { name: "Close player" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("the published music video links to YouTube with JavaScript disabled", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/music/");
  await page.getByRole("link", { name: "Never Gonna Give You Up" }).click();
  await expect(
    page.getByRole("link", { name: "Watch on YouTube" }),
  ).toHaveAttribute("href", "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  await page.close();
});

test("the fixture release fetches and plays media only on request", async ({
  page,
}) => {
  const mediaRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/fixtures/audio/"))
      mediaRequests.push(request.url());
  });
  await page.goto("http://127.0.0.1:4390/music/");
  await page.getByRole("link", { name: "Fixture release" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Fixture release" }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Amber and violet fixture cover" }),
  ).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(mediaRequests).toHaveLength(0);
  const fetched = page.waitForRequest((request) =>
    request.url().endsWith("/fixtures/audio/"),
  );
  await page.getByRole("button", { name: "Play release" }).click();
  await fetched;
  const player = page.frameLocator("iframe");
  await player.getByRole("button", { name: "Play fixture track" }).click();
  const audio = player.locator("audio");
  await expect
    .poll(() =>
      audio.evaluate((element) => (element as HTMLAudioElement).currentTime),
    )
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Close player" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("home features the résumé alongside the personal introduction", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: "Résumé", exact: true }).click();
  await expect(page).toHaveURL(/\/resume\/$/);
});

test("compact footer keeps the social icons and their names on one row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/blog/");
  const footer = page.getByRole("contentinfo");
  const rows: number[] = [];
  for (const { label } of profile.links) {
    const link = footer.getByRole("link", { name: label, exact: true });
    await expect(link.locator("span")).toBeHidden();
    const box = (await link.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    rows.push(box.y);
  }
  expect(new Set(rows).size).toBe(1);
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(footer.getByText("LinkedIn")).toBeVisible();
});

test("site pages expose the favicon and a crawlable share card", async ({
  page,
  request,
}) => {
  for (const path of ["/", "/resume/"]) {
    await page.goto(path, { waitUntil: "commit" });
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute(
      "href",
      "/favicon.svg",
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /Angad Sandhu/,
    );
    const canonical = page.locator('link[rel="canonical"]');
    const origin = (await canonical.count())
      ? new URL((await canonical.getAttribute("href"))!).origin
      : "https://angadsandhu.dev";
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      `${origin}/social-card.png`,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
  }
  const card = await request.get("/social-card.png");
  expect(card.headers()["content-type"]).toContain("image/png");
  const bytes = await card.body();
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
  expect(
    (await request.get("/favicon.svg")).headers()["content-type"],
  ).toContain("image/svg+xml");
});
