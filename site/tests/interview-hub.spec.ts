import { expect, test } from "@playwright/test";

test("opens the anchored question and reveals its discussion by keyboard without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    const response = await page.goto("/interview/questions/#slow-api");
    expect(response?.ok()).toBe(true);
    const question = page.locator("#slow-api");
    await expect(
      question.getByRole("heading", {
        name: "An API gets slower as traffic grows. What do you check first?",
      }),
    ).toBeVisible();

    const discussion = question.getByText(/what changed.*isolate/i);
    await expect(discussion).toBeHidden();

    const summary = question.locator("summary");
    await page.keyboard.press("Tab");
    await expect(summary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(discussion).toBeVisible();
    await page.keyboard.press("Space");
    await expect(discussion).toBeHidden();
  } finally {
    await page.close();
  }
});

test("switches roadmaps and follows available stage resources", async ({
  page,
}) => {
  await page.goto("/interview/roadmaps/");
  await page
    .getByRole("link", { name: "Applied Scientist", exact: true })
    .click();

  const switcher = page.getByRole("navigation", { name: "Interview roles" });
  await expect(switcher).toHaveCount(1);
  await expect(
    switcher.getByRole("link", { name: "Applied Science" }),
  ).toHaveAttribute("aria-current", "page");
  const currentRole = switcher.getByRole("link", { name: "Applied Science" });
  await expect(currentRole).toHaveCSS("box-shadow", /inset/);
  await expect(switcher.getByRole("link", { name: "SDE" })).toHaveCSS(
    "box-shadow",
    "none",
  );
  const stages = page.getByRole("list", { name: "Preparation stages" });
  await expect(stages.locator(":scope > li")).toHaveCount(4);
  await expect(stages).toHaveCSS(
    "grid-template-columns",
    /^(?:[\d.]+px ){3}[\d.]+px$/,
  );

  if (process.env.PORTFOLIO_NOTES_BROWSER === "archive") {
    const source = page.getByRole("link", {
      name: "Full Applied Scientist preparation path",
    });
    await expect(source).toHaveAttribute(
      "href",
      "/library/paths/applied-scientist-interview-preparation/",
    );
    const note = stages.getByRole("link", { name: /model evaluation/i });
    await expect(note).toHaveAttribute(
      "href",
      "/notes/interview/applied-science/breadth/9-splits/",
    );
    const response = await page.request.get((await note.getAttribute("href"))!);
    expect(response.ok()).toBe(true);
  } else {
    const fallback = page.getByRole("link", {
      name: "Browse Notes",
      exact: true,
    });
    await expect(fallback).toHaveAttribute("href", "/library/");
    await expect(stages.locator('a[href^="/notes/"]')).toHaveCount(0);
    await expect(stages.locator('a[href^="/practice/leetcode/"]')).toHaveCount(
      0,
    );
  }

  await page.setViewportSize({ width: 375, height: 812 });
  await expect(stages).toHaveCSS("grid-template-columns", /^[\d.]+px$/);
  await switcher.getByRole("link", { name: "SDE", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Software Development Engineer",
      exact: true,
    }),
  ).toBeVisible();
  const verifiedIds: number[] = JSON.parse(
    process.env.PORTFOLIO_NOTES_TEST_VERIFIED_IDS ?? "[]",
  );
  const twoSum = stages.getByRole("link", { name: "1. Two Sum", exact: true });
  if (verifiedIds.includes(1)) {
    await expect(twoSum).toHaveAttribute("href", "/practice/leetcode/1/");
    expect((await page.request.get("/practice/leetcode/1/")).ok()).toBe(true);
  } else {
    await expect(twoSum).toHaveCount(0);
  }

  await switcher.getByRole("link", { name: "FDE", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Forward Deployed Engineer",
      exact: true,
    }),
  ).toBeVisible();
  await stages
    .getByRole("link", { name: "Rehearse reconciling customer data" })
    .click();
  await expect(page).toHaveURL(
    /\/interview\/questions\/#reconcile-customer-data$/,
  );
  await expect(page.locator("#reconcile-customer-data")).toBeVisible();
});

test("the Interview directory connects each entrance without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto("/interview/#interview-patterns");
    const headings = page.getByRole("main").getByRole("heading", { level: 2 });
    await expect(headings).toHaveText(["LeetCode", "Questions", "Roadmaps"]);
    const practice = page.getByRole("region", { name: "LeetCode" });
    await expect(practice).toHaveAttribute("id", "interview-patterns");
    await expect(
      practice.getByRole("link", { name: "Patterns", exact: true }),
    ).toHaveAttribute("href", "/practice/leetcode/");
    await practice.getByRole("link", { name: "Tree", exact: true }).click();
    await expect(page).toHaveURL(
      /\/practice\/leetcode\/\?view=tree#practice-tree$/,
    );
    const rail = page.getByRole("complementary", {
      name: "More interview preparation",
    });
    await expect(
      rail.getByRole("link", { name: /what do you check first/i }),
    ).toHaveAttribute("href", "/interview/questions/#slow-api");
    await expect(rail.getByRole("link", { name: "FDE" })).toHaveAttribute(
      "href",
      "/interview/roadmaps/fde/",
    );
    const tree = page.getByRole("region", { name: "Lesson tree" });
    if (await tree.count()) {
      const topic = tree.locator("details").first();
      await topic.locator("summary").click();
      const lesson = topic.getByRole("link").first();
      const route = await lesson.getAttribute("href");
      expect(route).toMatch(/^\/practice\/leetcode\/\d+\/$/);
      await lesson.click();
      await expect(page).toHaveURL(new URL(route!, baseURL).href);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    } else {
      await expect(
        page.getByText("No verified LeetCode lessons are available yet."),
      ).toBeVisible();
    }

    await page.goto("/interview/");
    const questions = page.getByRole("region", { name: "Questions" });
    await expect(
      questions.getByRole("link", { name: "Browse questions" }),
    ).toHaveAttribute("href", "/interview/questions/");
    await questions
      .getByRole("link", { name: /what do you check first/i })
      .click();
    await expect(page).toHaveURL(/\/interview\/questions\/#slow-api$/);

    for (const [name, role] of [
      ["Applied Science", "applied-science"],
      ["SDE", "sde"],
      ["FDE", "fde"],
    ]) {
      await page.goto("/interview/");
      await page
        .getByRole("region", { name: "Roadmaps" })
        .getByRole("link", { name, exact: true })
        .click();
      await expect(page).toHaveURL(
        new URL(`/interview/roadmaps/${role}/`, baseURL).href,
      );
      await expect(
        page.getByRole("list", { name: "Preparation stages" }),
      ).toBeVisible();
    }
  } finally {
    await page.close();
  }
});
