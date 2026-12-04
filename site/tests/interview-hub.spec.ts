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
