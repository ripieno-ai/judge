import type { RequiredJudgement } from "../../judgements/index.js";
import { calibrationLine, passLineTemplate, type Trailer } from "../../trailers/index.js";
import type { CommitUnderCheck, Refusal, Verification } from "../types.js";
import { quoteProblem } from "./evidence.js";

type PassTrailer = Extract<Trailer, { kind: "pass" }>;
type CalibratedTrailer = Extract<Trailer, { kind: "calibrated" }>;
type JudgementTrailer = Exclude<Trailer, CalibratedTrailer>;

export function verifyCommit(commit: CommitUnderCheck): Verification {
  const unreadable = commit.unreadableLines.map((problem) => ({ where: "message", problem }));
  const missingOrUntrue = commit.requirements.judgements.flatMap((required) =>
    judgementRefusals(required, commit),
  );
  const uncalibrated = commit.requirements.calibrations.flatMap((rulePath) =>
    calibrationRefusals(rulePath, commit),
  );
  const idleLines = idleTrailerNotices(commit);
  const moves = commit.requirements.moves.map(
    (move) => `${move.from} → ${move.file} leaves ${move.rules.join(", ")} behind`,
  );

  return {
    refusals: [...unreadable, ...missingOrUntrue, ...uncalibrated],
    notices: [...idleLines, ...moves],
  };
}

function judgementRefusals(required: RequiredJudgement, commit: CommitUnderCheck): Refusal[] {
  const where = `${required.file} × ${required.rule}`;
  const answering = judgementTrailers(commit.trailers).filter(
    (trailer) => pairKey(trailer) === pairKey(required),
  );

  if (answering.length === 0) {
    const fix = `judge it against ${required.rulePath}, then add: ${passLineTemplate(required.file, required.rule)}`;

    return [{ where, problem: "not judged", fix }];
  }

  const passes = answering.filter((trailer): trailer is PassTrailer => trailer.kind === "pass");

  return passes.flatMap((trailer) => evidenceRefusals(trailer, where, commit));
}

function evidenceRefusals(
  trailer: PassTrailer,
  where: string,
  commit: CommitUnderCheck,
): Refusal[] {
  const content = commit.contentOf(trailer.file);

  if (content === null) return [{ where, problem: `${trailer.file} is not in this commit` }];

  const problem = quoteProblem(content, trailer.line, trailer.quote);

  return problem === null
    ? []
    : [{ where, problem: `evidence: ${problem}`, fix: "cite a line that is really there" }];
}

function calibrationRefusals(rulePath: string, commit: CommitUnderCheck): Refusal[] {
  const parsed = commit.ruleAt(rulePath);

  if (parsed === null) return [{ where: rulePath, problem: "the rule file cannot be read" }];

  if (parsed.kind === "invalid")
    return parsed.problems.map((problem) => ({
      where: rulePath,
      problem: `invalid rule: ${problem}`,
    }));

  const fails = parsed.rule.fails.length;
  const passes = parsed.rule.passes.length;
  const record = commit.trailers.find(
    (trailer): trailer is CalibratedTrailer =>
      trailer.kind === "calibrated" && trailer.rulePath === rulePath,
  );

  if (record === undefined) {
    return [
      {
        where: rulePath,
        problem: "changed rule is not calibrated",
        fix: `judge each example, then add: ${calibrationLine(rulePath, fails, passes)}`,
      },
    ];
  }

  const isComplete =
    [record.fails.right, record.fails.of].every((n) => n === fails) &&
    [record.passes.right, record.passes.of].every((n) => n === passes);

  if (isComplete) return [];

  return [
    {
      where: rulePath,
      problem: `calibration is not complete (the rule has ${fails} Fails and ${passes} Passes examples)`,
      fix: "sharpen the question or fix the example that flipped, then judge every example again",
    },
  ];
}

/** A notice, not a refusal: an amend's hook sees only what the amend changes, not the whole commit. */
function idleTrailerNotices(commit: CommitUnderCheck): string[] {
  const requiredPairs = new Set(commit.requirements.judgements.map(pairKey));
  const changedFiles = new Set(commit.requirements.judgements.map((judgement) => judgement.file));
  const idle = judgementTrailers(commit.trailers).filter(
    (trailer) => !requiredPairs.has(pairKey(trailer)),
  );

  return idle.map((trailer) => {
    const why = changedFiles.has(trailer.file)
      ? `no rule named ${trailer.rule} covers this file`
      : "not changed by this commit, or covered by no rule";

    return `${trailer.file} × ${trailer.rule}: ${why}; the line checks nothing`;
  });
}

function judgementTrailers(trailers: readonly Trailer[]): JudgementTrailer[] {
  return trailers.filter((trailer): trailer is JudgementTrailer => trailer.kind !== "calibrated");
}

function pairKey(pair: { file: string; rule: string }): string {
  return `${pair.file}\u0000${pair.rule}`;
}
