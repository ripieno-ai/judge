import { parseFlags } from "../../shared/args.js";
import { repositoryRoot } from "../../shared/git.js";
import { printed, type Route } from "../../shared/route.js";
import { counted } from "../../shared/text.js";
import { UsageError } from "../../shared/usage-error.js";
import { calibrationLine, passLineTemplate } from "../trailers/index.js";
import { briefForCalibration, briefForJudgement, pendingWork } from "./operations.js";
import type { PendingCalibration, PendingWork } from "./types.js";

export const pendingRoute: Route = ({ args, cwd }) => {
  const { values } = parseFlags(args, { json: { type: "boolean" } });
  const work = pendingWork(repositoryRoot(cwd));

  return printed(
    values.json === true ? `${JSON.stringify(pendingJson(work), null, 2)}\n` : pendingText(work),
  );
};

export const briefRoute: Route = ({ args, cwd }) => {
  const { values, positionals } = parseFlags(args, { calibrate: { type: "string" } });
  const root = repositoryRoot(cwd);

  if (values.calibrate !== undefined) return printed(briefForCalibration(root, values.calibrate));

  const [file, rule] = positionals;

  if (file === undefined || rule === undefined)
    throw new UsageError("usage: judge brief <file> <rule>");

  return printed(briefForJudgement(root, file, rule));
};

function pendingText(work: PendingWork): string {
  const total = work.judgements.length + work.calibrations.length;

  if (total === 0) return `judge: nothing to judge in ${work.label}.\n`;

  const judgementItems = work.judgements.map(
    ({ file, rule }, index) =>
      `${index + 1}. ${file} × ${rule}\n   brief: judge brief ${file} ${rule}\n   on pass: ${passLineTemplate(file, rule)}`,
  );
  const calibrationItems = work.calibrations.map(
    (calibration, index) =>
      `${work.judgements.length + index + 1}. ${calibrationItem(calibration)}`,
  );
  const unstagedNote = work.unstaged.map(
    (file) => `${file} has unstaged edits: judge the staged version.`,
  );

  return [
    `judge: ${counted(work.judgements.length, "judgement")} and ${counted(work.calibrations.length, "calibration")} for ${work.label}.`,
    "Judge each in a fresh context. Write only passes and waivers into the commit message; on a fail, fix the code.",
    "",
    ...judgementItems,
    ...calibrationItems,
    ...unstagedNote,
    "",
  ].join("\n");
}

function calibrationItem({ rulePath, rule }: PendingCalibration): string {
  if (rule === null) return `calibrate ${rulePath}: the file cannot be read`;

  if (rule.kind === "invalid")
    return [
      `fix ${rulePath}, it is not a valid rule:`,
      ...rule.problems.map((problem) => `   - ${problem}`),
    ].join("\n");

  const { fails, passes, warnings } = rule.rule;

  return [
    `calibrate ${rulePath} (${counted(fails.length, "Fails example")}, ${counted(passes.length, "Passes example")})`,
    `   brief: judge brief --calibrate ${rulePath}`,
    `   when every example comes out as labelled: ${calibrationLine(rulePath, fails.length, passes.length)}`,
    ...warnings.map((warning) => `   warning: ${warning}`),
  ].join("\n");
}

function pendingJson(work: PendingWork) {
  return {
    judgements: work.judgements.map((judgement) => ({
      ...judgement,
      trailer: passLineTemplate(judgement.file, judgement.rule),
    })),
    calibrations: work.calibrations.map(calibrationJson),
    unstaged: work.unstaged,
  };
}

function calibrationJson({ rulePath, rule }: PendingCalibration) {
  if (rule === null) return { rulePath, problems: ["the file cannot be read"] };

  if (rule.kind === "invalid") return { rulePath, problems: rule.problems };

  const { fails, passes, warnings } = rule.rule;

  return {
    rulePath,
    fails: fails.length,
    passes: passes.length,
    trailer: calibrationLine(rulePath, fails.length, passes.length),
    warnings,
  };
}
