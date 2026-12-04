import { describe, expect, test } from "vitest";
import { interviewQuestions } from "../../src/content/interview-questions";
import {
  appliedScienceSourcePath,
  interviewRoadmaps,
  interviewRoleSlugs,
} from "../../src/content/interview-roadmaps";

describe("interview roadmaps", () => {
  test("publishes three stable role destinations", () => {
    expect(interviewRoleSlugs).toEqual(["applied-science", "sde", "fde"]);
    expect(appliedScienceSourcePath).toBe(
      "applied-scientist-interview-preparation",
    );
  });

  test("gives each stage an outcome and a resource", () => {
    for (const slug of interviewRoleSlugs) {
      const { stages } = interviewRoadmaps[slug];
      expect(stages.length).toBeGreaterThan(1);
      for (const stage of stages) {
        expect(stage.outcome.trim()).not.toBe("");
        expect(stage.resources.length).toBeGreaterThan(0);
      }
    }
  });

  test("links every role to an original question for that role", () => {
    for (const slug of interviewRoleSlugs) {
      const questions = interviewRoadmaps[slug].stages.flatMap(
        ({ resources }) =>
          resources.filter((resource) => resource.kind === "question"),
      );
      expect(questions.length).toBeGreaterThan(0);
      for (const question of questions) {
        expect(interviewQuestions).toContainEqual(
          expect.objectContaining({ slug: question.slug, role: slug }),
        );
      }
    }
  });
});
