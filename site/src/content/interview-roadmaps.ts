export const interviewRoleSlugs = ["applied-science", "sde", "fde"] as const;
export type InterviewRole = (typeof interviewRoleSlugs)[number];

export const appliedScienceSourcePath =
  "applied-scientist-interview-preparation";

type RoadmapResource =
  | { kind: "note"; route: string }
  | { kind: "lesson"; number: number }
  | { kind: "question"; slug: string; label: string };

type Roadmap = {
  title: string;
  shortTitle: string;
  summary: string;
  stages: readonly {
    title: string;
    outcome: string;
    resources: readonly RoadmapResource[];
  }[];
};

export const interviewRoadmaps: Record<InterviewRole, Roadmap> = {
  "applied-science": {
    title: "Applied Scientist",
    shortTitle: "Applied Science",
    summary:
      "Build a baseline model, choose an evaluation strategy, and investigate quality changes after launch.",
    stages: [
      {
        title: "Orient and find a baseline",
        outcome:
          "Identify the interview areas to practice and explain how the learning setup shapes your choice of baseline.",
        resources: [
          { kind: "note", route: "/notes/interview/applied-science/roadmap/" },
          {
            kind: "note",
            route: "/notes/interview/applied-science/breadth/1-basics/",
          },
        ],
      },
      {
        title: "Compare models",
        outcome:
          "Explain how regularization changes generalization and compare a linear baseline with a tree model.",
        resources: [
          {
            kind: "note",
            route: "/notes/interview/applied-science/breadth/2-data-fitting/",
          },
          {
            kind: "note",
            route:
              "/notes/interview/applied-science/breadth/3-1-linear-models/",
          },
          {
            kind: "note",
            route: "/notes/interview/applied-science/breadth/3-2-tree-models/",
          },
        ],
      },
      {
        title: "Design the evaluation",
        outcome:
          "Choose a validation split that prevents leakage and an evaluation metric that reflects error costs.",
        resources: [
          {
            kind: "note",
            route: "/notes/interview/applied-science/breadth/9-splits/",
          },
          {
            kind: "note",
            route: "/notes/interview/applied-science/breadth/10-eval/",
          },
        ],
      },
      {
        title: "Investigate after launch",
        outcome:
          "Compare recent errors by slice, check the serving pipeline, and choose a metric to track a fix.",
        resources: [
          {
            kind: "note",
            route: "/notes/interview/applied-science/breadth/11-practical/",
          },
          {
            kind: "question",
            slug: "model-quality-after-launch",
            label: "Rehearse diagnosing model quality",
          },
        ],
      },
    ],
  },
  sde: {
    title: "Software Development Engineer",
    shortTitle: "SDE",
    summary:
      "Practice data structure choices, trace graph searches, and diagnose service latency.",
    stages: [
      {
        title: "Choose a data structure",
        outcome:
          "Choose a hash map for complement lookups and a stack for nested delimiters. Explain the cost of each solution.",
        resources: [
          { kind: "lesson", number: 1 },
          { kind: "lesson", number: 20 },
        ],
      },
      {
        title: "Trace a graph search",
        outcome:
          "Model neighboring states, decide when to mark a state visited, and explain why breadth-first search finds a shortest path.",
        resources: [{ kind: "lesson", number: 127 }],
      },
      {
        title: "Diagnose service latency",
        outcome:
          "Use request traces and latency percentiles to isolate a bottleneck, then design a controlled check for the fix.",
        resources: [
          {
            kind: "question",
            slug: "slow-api",
            label: "Rehearse diagnosing a slow API",
          },
        ],
      },
    ],
  },
  fde: {
    title: "Forward Deployed Engineer",
    shortTitle: "FDE",
    summary:
      "Turn a customer workflow with conflicting data into a pilot the customer can validate.",
    stages: [
      {
        title: "Define the pilot",
        outcome:
          "Use disputed orders to uncover business definitions and agree on scope and ownership with the customer.",
        resources: [
          {
            kind: "question",
            slug: "reconcile-customer-data",
            label: "Practice scoping a customer pilot",
          },
        ],
      },
      {
        title: "Join incomplete data",
        outcome:
          "Join records on a stable ID and keep orders whose counterpart is missing so the customer can review them.",
        resources: [{ kind: "lesson", number: 175 }],
      },
      {
        title: "Validate the rollout",
        outcome:
          "Use sample orders to measure coverage and freshness, and agree who will resolve discrepancies before expanding.",
        resources: [
          {
            kind: "question",
            slug: "reconcile-customer-data",
            label: "Rehearse reconciling customer data",
          },
        ],
      },
    ],
  },
};

export function interviewRoadmapRoute(role: InterviewRole) {
  return `/interview/roadmaps/${role}/`;
}
