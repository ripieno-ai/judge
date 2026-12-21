import type { Example, ParsedRule } from "../types.js";

type Section = "intro" | "fails" | "passes" | "other";

interface Draft {
  title: string | null;
  questionLines: string[];
  fails: Example[];
  passes: Example[];
  problems: string[];
}

interface Reader {
  draft: Draft;
  section: Section;
  exampleName: string | null;
}

interface Cursor {
  lines: string[];
  index: number;
}

interface Heading {
  level: 1 | 2 | 3;
  text: string;
}

interface FencedBlock {
  startLine: number;
  language: string;
  code: string;
}

const HEADING = /^(#{1,3}) (.*)$/;
const FENCE = /^(`{3,}|~{3,})\s*([\w+-]*)\s*$/;

export function parseRule(path: string, text: string): ParsedRule {
  const draft = readDraft(text.split(/\r?\n/));
  const problems = [...draft.problems, ...missingParts(draft)];

  if (problems.length > 0) return { kind: "invalid", path, problems };

  return {
    kind: "rule",
    rule: {
      path,
      title: draft.title ?? "",
      question: draft.questionLines.join("\n").trim(),
      fails: draft.fails,
      passes: draft.passes,
      warnings: thinSideWarnings(draft),
    },
  };
}

function readDraft(lines: string[]): Draft {
  const draft: Draft = { title: null, questionLines: [], fails: [], passes: [], problems: [] };
  const reader: Reader = { draft, section: "intro", exampleName: null };
  const cursor: Cursor = { lines, index: 0 };

  while (cursor.index < lines.length) {
    readNextLine(reader, cursor);
    cursor.index += 1;
  }

  return draft;
}

function readNextLine(reader: Reader, cursor: Cursor): void {
  const line = cursor.lines[cursor.index] ?? "";
  const heading = headingOf(line);

  if (heading !== null && !(heading.level === 1 && reader.draft.title !== null)) {
    applyHeading(reader, heading);

    return;
  }

  const fence = FENCE.exec(line);

  if (fence !== null && (reader.section === "fails" || reader.section === "passes")) {
    addExample(reader, readFence(cursor, fence));

    return;
  }

  if (reader.section === "intro") reader.draft.questionLines.push(line);
}

function headingOf(line: string): Heading | null {
  const match = HEADING.exec(line);

  if (match === null) return null;

  return { level: (match[1]?.length ?? 1) as Heading["level"], text: (match[2] ?? "").trim() };
}

function applyHeading(reader: Reader, heading: Heading): void {
  if (heading.level === 1) {
    reader.draft.title = heading.text;

    return;
  }

  if (heading.level === 2) {
    reader.section = sectionNamed(heading.text);
    reader.exampleName = null;

    return;
  }

  reader.exampleName = heading.text;
}

function sectionNamed(text: string): Section {
  const name = text.toLowerCase();

  if (name === "fails") return "fails";

  if (name === "passes") return "passes";

  return "other";
}

function readFence(cursor: Cursor, fence: RegExpExecArray): FencedBlock {
  const marker = fence[1] ?? "```";
  const startLine = cursor.index + 1;
  const body: string[] = [];

  cursor.index += 1;

  while (
    cursor.index < cursor.lines.length &&
    (cursor.lines[cursor.index] ?? "").trim() !== marker
  ) {
    body.push(cursor.lines[cursor.index] ?? "");
    cursor.index += 1;
  }

  return { startLine, language: fence[2] ?? "", code: body.join("\n") };
}

function addExample(reader: Reader, block: FencedBlock): void {
  const name = reader.exampleName ?? `example on line ${block.startLine}`;
  const example = { name, language: block.language, code: block.code };

  if (reader.exampleName === null) {
    reader.draft.problems.push(`line ${block.startLine}: an example needs a "### <name>" heading`);
  }

  if (reader.section === "fails") reader.draft.fails.push(example);

  if (reader.section === "passes") reader.draft.passes.push(example);

  reader.exampleName = null;
}

function missingParts(draft: Draft): string[] {
  const missing = [
    { absent: draft.title === null || draft.title === "", problem: 'missing the "# <rule>" title' },
    {
      absent: draft.questionLines.join("").trim() === "",
      problem: "missing the question under the title",
    },
    { absent: draft.fails.length === 0, problem: 'needs at least one example under "## Fails"' },
    { absent: draft.passes.length === 0, problem: 'needs at least one example under "## Passes"' },
  ];

  return missing.filter((part) => part.absent).map((part) => part.problem);
}

function thinSideWarnings(draft: Draft): string[] {
  const warnings: string[] = [];

  if (draft.fails.length < 2)
    warnings.push('only one "Fails" example: add one that looks right but is wrong');

  if (draft.passes.length < 2)
    warnings.push('only one "Passes" example: add one that looks wrong but is right');

  return warnings;
}
