import { expect, it } from "vitest";
import {
  featuredInterviewQuestion,
  interviewQuestions,
} from "../../src/content/interview-questions";

it("publishes an original prompt and discussion for every interview role", () => {
  expect(new Set(interviewQuestions.map(({ role }) => role))).toEqual(
    new Set(["applied-science", "sde", "fde"]),
  );
  for (const { prompt, discussionPoints } of interviewQuestions) {
    expect(prompt.trim()).toBeTruthy();
    expect(discussionPoints.length).toBeGreaterThan(0);
    expect(discussionPoints.every((point) => point.trim())).toBe(true);
  }
});

it("keeps stable, unique question fragments", () => {
  const slugs = interviewQuestions.map(({ slug }) => slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  expect(slugs).toEqual(
    expect.arrayContaining([
      "slow-api",
      "model-quality-after-launch",
      "reconcile-customer-data",
    ]),
  );
  for (const slug of slugs) expect(slug).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
});

it("features the slow-API prompt and starts with change and isolation", () => {
  expect(interviewQuestions).toContain(featuredInterviewQuestion);
  expect(featuredInterviewQuestion).toMatchObject({
    slug: "slow-api",
    role: "sde",
    prompt: "An API gets slower as traffic grows. What do you check first?",
  });
  expect(featuredInterviewQuestion.discussionPoints[0]).toMatch(
    /what changed.*isolate/i,
  );
});
