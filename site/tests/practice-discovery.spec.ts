import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import { preview } from "astro";
import {
  originalRoute,
  previewManifest,
  stageSite,
} from "./fixtures/notes-preview";
import type { PortfolioSnapshotV1 } from "../src/lib/notes-snapshot-v1";

function manifest(): PortfolioSnapshotV1 {
  const problem = (number: number, title: string, slug: string) => ({
    id: `leetcode:${number}`,
    number,
    status: "verified" as const,
    title,
    slug,
    officialUrl: `https://leetcode.com/problems/${slug}/`,
    domain: "algorithm" as const,
    officialQuestionObservedOn: "2026-11-23",
  });
  const notes = previewManifest(false);
  const archive = notes.entries[0]!;
  return {
    schemaVersion: 1,
    mode: "preview",
    sourceSha: "1".repeat(40),
    entries: notes.entries,
    organization: notes.organization,
    assets: [],
    verifiedCurriculumIds: [1, 20, 70],
    curriculum: {
      generation: "a".repeat(64),
      problems: [
        {
          ...problem(1, "Two Sum", "two-sum"),
          difficulty: "easy",
          topics: ["hash-table"],
          companies: [
            {
              companyId: "example-employer",
              companyName: "Example Employer",
              observedOn: "2026-11-23",
            },
          ],
        },
        {
          ...problem(20, "Valid Parentheses", "valid-parentheses"),
          difficulty: "medium",
          topics: ["hash-table", "stack"],
          companies: [],
        },
        {
          ...problem(70, "Climbing Stairs", "climbing-stairs"),
          difficulty: "easy",
          topics: [],
          companies: [],
        },
      ],
      lessons: [1, 20, 70].map((number) => ({
        problemId: `leetcode:${number}`,
        route: `/practice/leetcode/${number}/`,
        status: "verified",
        bodyHtml: "<p>Test lesson</p>",
        approaches: [],
        headings: [],
      })),
      paths: [
        {
          id: "sample",
          title: "Practice sequence",
          description: "Learn the foundations.",
          rootIds: ["first", "second"],
          nodes: [
            {
              id: "first",
              kind: "stage",
              title: "First stage",
              childIds: ["one", "pending"],
              prerequisiteIds: [],
            },
            {
              id: "second",
              kind: "stage",
              title: "Second stage",
              childIds: ["one", "twenty"],
              prerequisiteIds: [],
            },
            {
              id: "one",
              kind: "problem",
              problemId: "leetcode:1",
              title: "Two Sum",
              childIds: [],
              prerequisiteIds: [],
            },
            {
              id: "twenty",
              kind: "problem",
              problemId: "leetcode:20",
              title: "Valid Parentheses",
              childIds: [],
              prerequisiteIds: ["one"],
            },
            {
              id: "pending",
              kind: "problem",
              problemId: "leetcode:2",
              childIds: [],
              prerequisiteIds: [],
            },
          ],
        },
      ],
      pendingPathLabels: [
        {
          pathId: "sample",
          nodeId: "pending",
          problemId: "leetcode:2",
          title: "Problem 2",
        },
      ],
      sourceVariants: [
        {
          sourceId: archive.id,
          sourceRoute: originalRoute,
          problemId: "leetcode:1",
          lessonRoute: "/practice/leetcode/1/",
        },
      ],
      traceAssets: [],
    },
  };
}

test("practice discovery preserves filters and exposes the study sequence without JavaScript", async ({
  page,
  browser,
}) => {
  const workspace = await mkdtemp(join(tmpdir(), "practice-discovery-"));
  try {
    await stageSite(workspace);
    const data = manifest();
    const bytes = JSON.stringify(data);
    const manifestSha256 = createHash("sha256").update(bytes).digest("hex");
    const snapshot = join(workspace, ".generated/notes", manifestSha256);
    await mkdir(snapshot, { recursive: true });
    await writeFile(join(snapshot, "manifest.json"), bytes);
    await promisify(execFile)("npm", ["run", "build", "--", "--ignore-lock"], {
      cwd: workspace,
      env: {
        ...process.env,
        ASTRO_TELEMETRY_DISABLED: "1",
        PORTFOLIO_PRIVATE_PROGRESS_ENABLED: "true",
        PORTFOLIO_ORIGIN: "https://portfolio-preview.example",
        PORTFOLIO_NOTES_BUILD_RECEIPT: JSON.stringify({
          mode: data.mode,
          sourceSha: data.sourceSha,
          manifestSha256,
        }),
      },
    });
    const server = await preview({
      root: workspace,
      server: { host: "127.0.0.1", port: 0 },
      logLevel: "silent",
    });
    const address = `http://127.0.0.1:${server.port}`;
    try {
      await page.goto(
        `${address}/practice/leetcode/?q=20&topic=stack&difficulty=medium&company=unknown`,
      );
      const resultList = page.getByRole("list", { name: "Matching lessons" });
      await expect(resultList.getByRole("link")).toHaveText(
        "20. Valid Parentheses",
      );
      await expect(
        resultList.getByRole("listitem").getByText("Company evidence unknown"),
      ).toBeVisible();
      await page.getByRole("link", { name: "Clear filters" }).click();
      await page.getByLabel("Number or title").fill("two sum");
      await page
        .getByRole("combobox", { name: "Company", exact: true })
        .selectOption("example-employer");
      await page.getByRole("button", { name: "Filter", exact: true }).click();
      await expect(page).toHaveURL(/q=two\+sum&company=example-employer$/u);
      await expect(resultList.getByRole("link")).toHaveText("1. Two Sum");
      await page.reload();
      await expect(page.getByLabel("Number or title")).toHaveValue("two sum");
      await expect(resultList.getByRole("link")).toHaveText("1. Two Sum");
      await page
        .getByRole("combobox", { name: "Difficulty", exact: true })
        .selectOption("hard");
      await page.getByRole("button", { name: "Filter", exact: true }).click();
      await expect(page.getByRole("status")).toHaveText(
        "No lessons match these filters.",
      );
      await page.goBack();
      await expect(resultList.getByRole("link")).toHaveText("1. Two Sum");

      await expect(page.locator("[data-practice-groups]")).toBeVisible();
      const filters =
        "q=%2320&topic=stack&difficulty=medium&company=unknown&set=all&from=interview";
      await page.goto(
        `${address}/practice/leetcode/?${filters}#practice-patterns`,
      );
      await expect(
        page.getByRole("link", { name: "Patterns", exact: true }),
      ).toHaveAttribute("aria-current", "true");
      const treeSwitch = page.getByRole("link", { name: "Tree", exact: true });
      const copiedTree = await treeSwitch.evaluate(
        (link: HTMLAnchorElement) => link.href,
      );
      await treeSwitch.click();
      await expect(page).toHaveURL(
        `${address}/practice/leetcode/?${filters}&view=tree#practice-tree`,
      );
      const patternSwitch = page.getByRole("link", {
        name: "Patterns",
        exact: true,
      });
      const copiedPatterns = await patternSwitch.evaluate(
        (link: HTMLAnchorElement) => link.href,
      );
      expect(copiedPatterns).toBe(
        `${address}/practice/leetcode/?${filters}&view=patterns#practice-patterns`,
      );
      await page.reload();
      const tree = page.getByRole("region", { name: "Lesson tree" });
      await expect(tree).toBeVisible();
      await expect(tree.getByText("Hash table", { exact: true })).toBeVisible();
      await tree.getByText("Hash table", { exact: true }).click();
      await tree.getByText("Stack", { exact: true }).click();
      const ids = await tree
        .locator("[data-lesson-id]:visible")
        .evaluateAll((items) =>
          items.map((item) => item.getAttribute("data-lesson-id")),
        );
      expect(ids).toEqual(["leetcode:20", "leetcode:20"]);
      await expect(page.locator("[data-filter-status]")).toHaveText(
        `${new Set(ids).size} matching lesson`,
      );
      const progressEntry = tree.getByRole("link", {
        name: "Matching lessons and progress",
      });
      await expect(progressEntry).toHaveAttribute("href", "#matching-lessons");
      await expect(
        page.locator(
          '[data-owner-progress-item][data-problem-id="leetcode:20"]',
        ),
      ).toHaveCount(1);
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `Tree width at ${width}px`,
        ).toBeLessThanOrEqual(width);
      }
      const zoom = await page.addStyleTag({
        content: "html { font-size: 200%; }",
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(320);
      await zoom.evaluate((style) => style.parentNode?.removeChild(style));
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goBack();
      await expect(tree).toBeHidden();
      await expect(page.getByLabel("Number or title")).toHaveValue("#20");
      await expect(
        page.getByText("All published lessons", { exact: true }),
      ).toBeVisible();
      await page.goto(`${address}/practice/leetcode/?view=tree&set=unreviewed`);
      await expect(tree).toBeVisible();
      await expect(page.locator("[data-filter-status]")).toHaveText(
        "3 matching lessons",
      );
      for (const hash of ["", "#matching-lessons"]) {
        await page.goto(`${address}/practice/leetcode/?${filters}${hash}`);
        await expect(treeSwitch).toHaveAttribute("href", copiedTree);
        await expect(patternSwitch).toHaveAttribute("href", copiedPatterns);
      }
      await page.goto(`${address}/practice/leetcode/?view=tree&set=unreviewed`);
      await page.getByLabel("Number or title").fill("no-such-lesson");
      await page.getByRole("button", { name: "Filter", exact: true }).click();
      await expect(page.locator("[data-filter-status]")).toHaveText(
        "No lessons match these filters.",
      );
      await expect(tree.locator("summary:visible")).toHaveCount(0);

      const noScript = await browser.newContext({ javaScriptEnabled: false });
      try {
        const fallback = await noScript.newPage();
        await fallback.goto(copiedTree);
        const fallbackTree = fallback.getByRole("region", {
          name: "Lesson tree",
        });
        await expect(fallbackTree).toBeVisible();
        await fallbackTree.getByText("Stack", { exact: true }).click();
        await fallbackTree
          .getByRole("link", { name: "20. Valid Parentheses" })
          .click();
        await expect(fallback).toHaveURL(/practice\/leetcode\/20\/$/u);
        await fallback.goto(copiedPatterns);
        const patternLinks = () =>
          fallback
            .getByRole("region", { name: "Practice by pattern" })
            .getByRole("link");
        await expect(patternLinks()).toHaveText([
          "Hash table",
          "Stack",
          "Uncategorized",
        ]);
        await expect(fallbackTree).toBeHidden();
        await fallback.getByRole("link", { name: "Uncategorized" }).click();
        await expect(fallback).toHaveURL(/practice\/leetcode\/70\/$/u);
        await fallback.goto(`${address}/interview/`);
        const hubPractice = fallback.getByRole("region", { name: "LeetCode" });
        await expect(
          hubPractice.getByRole("link", { name: "1. Two Sum" }),
        ).toHaveAttribute("href", "/practice/leetcode/1/");
        await expect(
          hubPractice.getByText("Hash table", { exact: true }),
        ).toBeVisible();
        await hubPractice
          .getByRole("link", { name: "Tree", exact: true })
          .click();
        const stack = fallback
          .getByRole("region", { name: "Lesson tree" })
          .locator("details")
          .filter({ hasText: "Stack" });
        await stack.locator("summary").click();
        await stack
          .getByRole("link", { name: "20. Valid Parentheses" })
          .click();
        await expect(fallback).toHaveURL(/practice\/leetcode\/20\/$/u);
        await fallback.goto(`${address}/interview/#interview-patterns`);
        await hubPractice
          .getByRole("link", { name: "Patterns", exact: true })
          .click();
        await expect(patternLinks()).toHaveText([
          "Hash table",
          "Stack",
          "Uncategorized",
        ]);
        await expect(
          fallback.locator('form[aria-label="Filter lessons"]'),
        ).toBeHidden();
        await expect(
          fallback
            .getByRole("list", { name: "Matching lessons" })
            .getByRole("link"),
        ).toHaveCount(3);
        await fallback.getByRole("link", { name: "Tree", exact: true }).click();
        await expect(fallbackTree).toBeVisible();
        await fallbackTree.getByText("Stack", { exact: true }).click();
        await fallbackTree
          .getByRole("link", { name: "20. Valid Parentheses" })
          .click();
        await expect(fallback).toHaveURL(/practice\/leetcode\/20\/$/u);
        await fallback.goto(address + originalRoute);
        await fallback
          .getByRole("link", { name: "Practice 1. Two Sum" })
          .click();
        await expect(fallback).toHaveURL(/practice\/leetcode\/1\/$/u);
        await fallback.goto(`${address}/practice/leetcode/`);
        await fallback.getByRole("link", { name: "Study paths" }).click();
        await expect(patternLinks()).toHaveText(["Hash table", "Stack"]);
        await fallback.getByRole("link", { name: "Practice sequence" }).click();
        await expect(
          fallback.getByText("2 of 3 targets have verified lessons."),
        ).toBeVisible();
        const outline = fallback.getByRole("list", { name: "Ordered outline" });
        await expect(outline.getByRole("link")).toHaveText([
          "1. Two Sum",
          "20. Valid Parentheses",
        ]);
        await expect(outline.getByText("2. Problem 2")).toBeVisible();
        await expect(
          outline.getByText("Pending", { exact: true }),
        ).toBeVisible();
        await expect(
          outline.locator("[data-problem-id='leetcode:2'] a"),
        ).toHaveCount(0);
        await fallback.getByText("Second stage", { exact: true }).click();
        await expect(
          fallback.getByRole("link", {
            name: "Two Sum (see first appearance)",
          }),
        ).toBeVisible();
      } finally {
        await noScript.close();
      }
    } finally {
      await server.stop();
    }
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});

test("paired snapshot exposes every verified pattern and all 2,000 study targets", async ({
  baseURL,
  browser,
  request,
}) => {
  test.skip(
    process.env.PORTFOLIO_NOTES_BROWSER !== "archive",
    "Paired Notes artifact only",
  );
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const page = await context.newPage();
    const verified: number[] = JSON.parse(
      process.env.PORTFOLIO_NOTES_TEST_VERIFIED_IDS ?? "[]",
    );
    const lessonRoute = (id: number) => `/practice/leetcode/${id}/`;
    const routes = verified.map(lessonRoute);
    await page.goto("/practice/leetcode/");
    const results = page.locator("[data-practice-result]");
    await expect(results).toHaveCount(verified.length);
    if (verified.length === 0)
      await expect(
        page.getByText("No verified LeetCode lessons are available yet."),
      ).toBeVisible();
    const { topics, indexTopics } = await results.evaluateAll((items) => {
      const topics = new Map<string, string>();
      const indexTopics = new Map<string, string>();
      for (const item of items) {
        const tags = (item.getAttribute("data-topics") ?? "")
          .split(" ")
          .filter(Boolean);
        const route = item.querySelector("a")!.getAttribute("href")!;
        for (const tag of tags) if (!topics.has(tag)) topics.set(tag, route);
        for (const tag of tags.length ? tags : ["uncategorized"])
          if (!indexTopics.has(tag)) indexTopics.set(tag, route);
      }
      const sorted = (entries: Map<string, string>) =>
        [...entries].sort(([a], [b]) => a.localeCompare(b));
      return { topics: sorted(topics), indexTopics: sorted(indexTopics) };
    });
    await page.goto("/interview/#interview-patterns");
    const hub = page.getByRole("region", { name: "LeetCode" });
    const previewLinks = hub.getByRole("link", { name: /^\d+\. /u });
    await expect(previewLinks).toHaveCount(verified.length ? 1 : 0);
    if (verified.length)
      expect(routes).toContain(await previewLinks.first().getAttribute("href"));
    for (const path of ["/practice/leetcode/", "/practice/paths/"]) {
      await page.goto(path);
      const links = page
        .getByRole("region", { name: "Practice by pattern" })
        .getByRole("link");
      const expectedTopics =
        path === "/practice/leetcode/" ? indexTopics : topics;
      await expect(links).toHaveCount(expectedTopics.length);
      expect(
        await links.evaluateAll((items) =>
          items.map((item) => item.getAttribute("href")),
        ),
      ).toEqual(expectedTopics.map(([, route]) => route));
    }

    const allTargets = page.getByRole("link", { name: "All LeetCode targets" });
    if (verified.length === 0 && (await allTargets.count()) === 0) {
      await expect(
        page.getByText("No study paths are available yet."),
      ).toBeVisible();
      expect((await request.get(lessonRoute(1))).status()).toBe(404);
      return;
    }
    await allTargets.click();
    const outline = page.getByRole("list", { name: "Ordered outline" });
    await expect(outline.getByRole("listitem")).toHaveCount(2_000);
    await expect(outline.getByText("Published", { exact: true })).toHaveCount(
      verified.length,
    );
    await expect(outline.getByText("Pending", { exact: true })).toHaveCount(
      2_000 - verified.length,
    );
    const tree = page.getByRole("list", { name: "Study tree" });
    const expectedIds = Array.from(
      { length: 2_000 },
      (_, offset) => `leetcode:${offset + 1}`,
    );
    for (const list of [tree, outline]) {
      const ids = await list
        .locator("li[data-problem-id]")
        .evaluateAll((items) =>
          items.map((item) => item.getAttribute("data-problem-id")),
        );
      expect(new Set(ids)).toEqual(new Set(expectedIds));
      const hrefs = await list
        .locator('a[href^="/practice/leetcode/"]')
        .evaluateAll((items) => items.map((item) => item.getAttribute("href")));
      expect(new Set(hrefs)).toEqual(new Set(routes));
    }

    const pending = Array.from(
      { length: 2_000 },
      (_, offset) => offset + 1,
    ).find((id) => !verified.includes(id));
    if (pending) {
      const row = outline.locator(`[data-problem-id="leetcode:${pending}"]`);
      await expect(row.getByText("Pending", { exact: true })).toBeVisible();
      await expect(row.getByRole("link")).toHaveCount(0);
      expect((await request.get(lessonRoute(pending))).status()).toBe(404);
    }
    for (const route of routes) {
      expect((await request.get(route)).status(), route).toBe(200);
    }

    await page
      .getByRole("link", { name: "LeetCode practice", exact: true })
      .click();
    await expect(page).toHaveURL(/\/practice\/leetcode\/$/u);
  } finally {
    await context.close();
  }
});

test("paired discovery pages reflow at 320px with 200% text", async ({
  page,
}) => {
  test.skip(
    process.env.PORTFOLIO_NOTES_BROWSER !== "archive",
    "Paired Notes artifact only",
  );
  await page.setViewportSize({ width: 320, height: 720 });
  const verified: number[] = JSON.parse(
    process.env.PORTFOLIO_NOTES_TEST_VERIFIED_IDS ?? "[]",
  );
  const paths = ["/interview/", "/practice/leetcode/", "/practice/paths/"];
  await page.goto("/practice/paths/");
  if (await page.getByRole("link", { name: "All LeetCode targets" }).count())
    paths.push("/practice/paths/all-problems/");
  for (const path of paths) {
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200%; }" });
    if (path === "/practice/leetcode/") {
      if (verified.length > 0)
        await expect(
          page.getByRole("form", { name: "Filter lessons" }),
        ).toBeVisible();
      else
        await expect(
          page.getByText("No verified LeetCode lessons are available yet."),
        ).toBeVisible();
    }
    const title = page.getByRole("heading", { level: 1 });
    await expect(title).toBeVisible();
    await expect(title).toHaveCSS("font-family", /^"Barlow Condensed"/u);
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    );
    expect(fits, path).toBe(true);
  }
});
