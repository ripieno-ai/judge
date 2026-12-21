import type { RuleCoverage } from "../types.js";
import { belongsToJudge, rulesCovering } from "./scope.js";

export function coverageOf(files: readonly string[], rulePaths: readonly string[]): RuleCoverage {
  const code = files.filter((file) => !belongsToJudge(file));
  const covered = code.filter((file) => rulesCovering(file, rulePaths).length > 0);
  const coveredFiles = new Set(covered);

  return { covered, uncovered: code.filter((file) => !coveredFiles.has(file)) };
}
