import { stagedSnapshot } from "../../shared/git.js";
import { coverageOf, rulesCovering } from "./decisions/index.js";
import { rulePathsIn } from "./queries.js";
import type { RuleCoverage } from "./types.js";

export function rulesOver(root: string, file: string): string[] {
  const rulePaths = rulePathsIn(stagedSnapshot(root));

  return rulesCovering(file, rulePaths);
}

export function trackedCoverage(root: string): RuleCoverage {
  const snapshot = stagedSnapshot(root);
  const rulePaths = rulePathsIn(snapshot);

  return coverageOf(snapshot.files, rulePaths);
}
