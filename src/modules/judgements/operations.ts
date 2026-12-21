import { stagedSnapshot, unstagedFiles } from "../../shared/git.js";
import { UsageError } from "../../shared/usage-error.js";
import { ruleIn, ruleName, rulePathsIn, rulesCovering, type Rule } from "../rules/index.js";
import { calibrationBrief, judgementBrief, requirementsFor } from "./decisions/index.js";
import type { PendingWork } from "./types.js";

export function pendingWork(root: string): PendingWork {
  const snapshot = stagedSnapshot(root);
  const requirements = requirementsFor(snapshot.changes, rulePathsIn(snapshot));
  const judgedFiles = new Set(requirements.judgements.map((judgement) => judgement.file));
  const calibrations = requirements.calibrations.map((rulePath) => ({
    rulePath,
    rule: ruleIn(snapshot, rulePath),
  }));

  return {
    label: snapshot.label,
    judgements: requirements.judgements,
    calibrations,
    unstaged: unstagedFiles(root).filter((file) => judgedFiles.has(file)),
  };
}

export function briefForJudgement(root: string, file: string, rule: string): string {
  const snapshot = stagedSnapshot(root);
  const rulePath = rulesCovering(file, rulePathsIn(snapshot)).find(
    (path) => ruleName(path) === rule,
  );

  if (rulePath === undefined)
    throw new UsageError(`no rule named ${rule} covers ${file}; see \`judge list ${file}\``);

  return judgementBrief(file, validRule(ruleIn(snapshot, rulePath), rulePath));
}

export function briefForCalibration(root: string, rulePath: string): string {
  const parsed = ruleIn(stagedSnapshot(root), rulePath);

  return calibrationBrief(validRule(parsed, rulePath));
}

function validRule(parsed: ReturnType<typeof ruleIn>, rulePath: string): Rule {
  if (parsed === null) throw new UsageError(`${rulePath} is neither staged nor tracked`);

  if (parsed.kind === "invalid")
    throw new UsageError(`${rulePath} is not a valid rule: ${parsed.problems.join("; ")}`);

  return parsed.rule;
}
