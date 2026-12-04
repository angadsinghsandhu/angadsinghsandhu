export interface InterviewQuestion {
  slug: string;
  role: "applied-science" | "sde" | "fde";
  prompt: string;
  discussionPoints: readonly string[];
}

export const featuredInterviewQuestion = {
  slug: "slow-api",
  role: "sde",
  prompt: "An API gets slower as traffic grows. What do you check first?",
  discussionPoints: [
    "Ask what changed when latency started rising and how you would isolate the slow part of the request path.",
    "Compare p50 and p95 latency, error rate, and request mix before and after the change. Use traces to separate time spent waiting for a worker or connection from time spent in the database or another service.",
    "Change one factor in a controlled load test, then check whether your proposed fix improves p95 without shifting errors or saturation to a dependency.",
  ],
} satisfies InterviewQuestion;

export const interviewQuestions: readonly InterviewQuestion[] = [
  featuredInterviewQuestion,
  {
    slug: "model-quality-after-launch",
    role: "applied-science",
    prompt:
      "A classifier passes its offline evaluation. A week after launch, users report more bad predictions. How would you find out why?",
    discussionPoints: [
      "Ask which users, classes, and errors are affected. Label a sample of recent predictions and compare error rates by slice with the evaluation set.",
      "Trace representative examples through training and serving to check feature parity, missing data, and threshold changes. Check whether the inputs or their relationship to the labels changed.",
      "Choose where to intervene based on the cost of each error. Define the metrics and slices you would monitor before rolling out a change.",
    ],
  },
  {
    slug: "reconcile-customer-data",
    role: "fde",
    prompt:
      "A customer wants to pilot an order dashboard next week, but two source systems disagree on order status. How would you get them to a trustworthy pilot?",
    discussionPoints: [
      "Use real discrepancies to learn how each team defines order status. Agree with the customer on which source owns each status transition and who will resolve exceptions.",
      "Start with a bounded slice of orders. Map stable IDs, handle duplicate and late updates, and surface unresolved records so users can reconcile them.",
      "Agree on coverage and freshness targets with the people running the pilot. Validate against orders they can verify and define who owns discrepancies before expanding.",
    ],
  },
];
