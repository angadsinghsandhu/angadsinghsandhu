import type { Element } from "hast";
import { parsePracticeCode, type PracticeApproach } from "./practice-lessons";

function sourceText(node: Element): string {
  return node.children
    .map((child) => {
      if (child.type === "text") return child.value;
      if (child.type === "element") return sourceText(child);
      return "";
    })
    .join("");
}

function isCanonicalJson(input: string): boolean {
  try {
    return JSON.stringify(JSON.parse(input)) === input;
  } catch {
    return false;
  }
}

export function resolvePracticeStudy(
  approach: PracticeApproach,
): PracticeApproach["study"] {
  const { study, trace, transcripts } = approach;
  if (
    !study ||
    !trace ||
    study.approachId !== approach.id ||
    study.implementationSha256 !== approach.implementationSha256 ||
    study.traceSha256 !== trace.sha256 ||
    study.examples.length !== trace.exampleIds.length ||
    new Set(trace.exampleIds).size !== trace.exampleIds.length ||
    study.examples.some(
      ({ exampleId, inputJson }, index) =>
        exampleId !== trace.exampleIds[index] || !isCanonicalJson(inputJson),
    )
  ) {
    return undefined;
  }

  const transcriptLines = new Set(
    transcripts.flatMap(({ steps }) =>
      steps.flatMap(({ codeLines }) => codeLines),
    ),
  );
  if (study.lines.length !== transcriptLines.size) return undefined;

  const physicalLines = parsePracticeCode(approach.codeHtml).lines.map(
    sourceText,
  );
  // Shiki emits an extra empty span after a terminal newline.
  if (physicalLines.at(-1) === "") physicalLines.pop();
  const sortedLines = [...transcriptLines].sort((a, b) => a - b);
  if (
    study.lines.some(
      ({ sourceLine, text }, index) =>
        sourceLine !== sortedLines[index] ||
        text !== physicalLines[sourceLine - 1],
    )
  ) {
    return undefined;
  }
  return study;
}
