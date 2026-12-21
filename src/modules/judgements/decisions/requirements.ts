import type { Change } from "../../../shared/git.js";
import { isRuleFile, ruleName, rulesCovering, rulesLostByMove } from "../../rules/index.js";
import type { MoveNotice, RequiredJudgement, Requirements } from "../types.js";

/** What a commit must carry: every changed file × every rule over it, and a calibration per changed rule. */
export function requirementsFor(
  changes: readonly Change[],
  rulePaths: readonly string[],
): Requirements {
  const presentChanges = changes.filter((change) => change.status !== "deleted");
  const changedRules = presentChanges.filter((change) => isRuleFile(change.path));
  const changedCode = presentChanges.filter(
    (change) => rulesCovering(change.path, rulePaths).length > 0,
  );

  return {
    judgements: changedCode.flatMap((change) => judgementsFor(change.path, rulePaths)),
    calibrations: changedRules.map((change) => change.path),
    moves: presentChanges.flatMap((change) => moveNotice(change, rulePaths)),
  };
}

function judgementsFor(file: string, rulePaths: readonly string[]): RequiredJudgement[] {
  return rulesCovering(file, rulePaths).map((rulePath) => ({
    file,
    rule: ruleName(rulePath),
    rulePath,
  }));
}

function moveNotice(change: Change, rulePaths: readonly string[]): MoveNotice[] {
  if (change.status !== "renamed" || change.from === undefined) return [];

  const rules = rulesLostByMove(change.from, change.path, rulePaths);

  return rules.length === 0 ? [] : [{ file: change.path, from: change.from, rules }];
}
