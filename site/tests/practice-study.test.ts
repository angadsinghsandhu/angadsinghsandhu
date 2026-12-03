import { expect, it } from "vitest";
import { type PracticeApproach } from "../src/lib/practice-lessons";
import { resolvePracticeStudy } from "../src/lib/practice-study";

type Study = NonNullable<PracticeApproach["study"]>;

const approach = {
  id: "example",
  title: "Example",
  language: "python",
  implementationSha256: "1".repeat(64),
  entryPoint: "solve",
  codeHtml:
    '<pre class="shiki github-dark"><code><span class="line"><span>\treturn</span> x &lt; y &amp; z  </span>\n<span class="line"></span>\n<span class="line"></span></code></pre>',
  trace: {
    url: `/practice-traces/${"2".repeat(64)}.json`,
    bytes: 20,
    sha256: "2".repeat(64),
    exampleIds: ["first", "second"],
  },
  transcripts: [
    {
      exampleId: "first",
      steps: [{ stepId: "one", codeLines: [1, 2], explanation: "First step" }],
    },
    {
      exampleId: "second",
      steps: [{ stepId: "one", codeLines: [1], explanation: "First step" }],
    },
  ],
} satisfies PracticeApproach;
const study = {
  approachId: approach.id,
  implementationSha256: approach.implementationSha256,
  traceSha256: approach.trace.sha256,
  examples: [
    { exampleId: "first", inputJson: '{"values":[1,3]}' },
    { exampleId: "second", inputJson: '{"values":[2,5]}' },
  ],
  lines: [
    { sourceLine: 1, text: "\treturn x < y & z  " },
    { sourceLine: 2, text: "" },
  ],
} satisfies Study;

it("resolves all verified examples and exact physical code lines", () => {
  expect(resolvePracticeStudy({ ...approach, study })).toEqual(study);
});

it("retains the transcript fallback on a legacy approach", () => {
  expect(resolvePracticeStudy(approach)).toBeUndefined();
});

it.each<[string, Partial<Study>]>([
  [
    "another approach sharing the same implementation",
    { approachId: "different-approach" },
  ],
  ["a stale implementation digest", { implementationSha256: "3".repeat(64) }],
  ["a stale trace digest", { traceSha256: "3".repeat(64) }],
  ["reordered examples", { examples: [...study.examples].reverse() }],
  [
    "duplicate examples",
    { examples: [study.examples[0]!, study.examples[0]!] },
  ],
  ["missing examples", { examples: [study.examples[0]!] }],
  [
    "invalid input JSON",
    {
      examples: [{ ...study.examples[0]!, inputJson: "[" }, study.examples[1]!],
    },
  ],
  [
    "noncanonical input JSON",
    {
      examples: [
        { ...study.examples[0]!, inputJson: " [1] " },
        study.examples[1]!,
      ],
    },
  ],
  ["reordered lines", { lines: [...study.lines].reverse() }],
  ["duplicate lines", { lines: [study.lines[0]!, study.lines[0]!] }],
  ["a missing line", { lines: [study.lines[0]!] }],
  [
    "altered source whitespace",
    {
      lines: [
        { ...study.lines[0]!, text: study.lines[0]!.text.trim() },
        study.lines[1]!,
      ],
    },
  ],
])("retains the transcript fallback for %s", (_case, change) => {
  expect(
    resolvePracticeStudy({ ...approach, study: { ...study, ...change } }),
  ).toBeUndefined();
});

it("rejects an extra physical line unreferenced by a transcript", () => {
  const { codeHtml } = approach;
  const lines = [...study.lines, { sourceLine: 3, text: "pass" }];
  expect(
    resolvePracticeStudy({
      ...approach,
      codeHtml: codeHtml.replace(
        "</code>",
        '<span class="line">pass</span></code>',
      ),
      study: { ...study, lines },
    }),
  ).toBeUndefined();
});

it("rejects a transcript reference to Shiki's terminal empty span", () => {
  const transcripts = [
    {
      exampleId: "first",
      steps: [
        { stepId: "one", codeLines: [1, 2, 3], explanation: "First step" },
      ],
    },
    approach.transcripts[1]!,
  ];
  const lines = [...study.lines, { sourceLine: 3, text: "" }];
  expect(
    resolvePracticeStudy({
      ...approach,
      transcripts,
      study: { ...study, lines },
    }),
  ).toBeUndefined();
});

it("rejects duplicate package example IDs even when copied by the projection", () => {
  const trace = { ...approach.trace, exampleIds: ["first", "first"] };
  const examples = [study.examples[0]!, study.examples[0]!];
  expect(
    resolvePracticeStudy({ ...approach, trace, study: { ...study, examples } }),
  ).toBeUndefined();
});

it("rejects a projection with no linked trace", () => {
  expect(
    resolvePracticeStudy({ ...approach, trace: null, study }),
  ).toBeUndefined();
});
