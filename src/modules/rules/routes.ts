import { onlyPositional } from "../../shared/args.js";
import { repositoryRoot } from "../../shared/git.js";
import { printed, type Route } from "../../shared/route.js";
import { ruleName } from "./decisions/index.js";
import { rulesOver, trackedCoverage } from "./operations.js";
import type { RuleCoverage } from "./types.js";

export const listRoute: Route = ({ args, cwd }) => {
  const file = onlyPositional(args, "judge list <file>");
  const rulePaths = rulesOver(repositoryRoot(cwd), file);

  return printed(rulesText(file, rulePaths));
};

export const coverageRoute: Route = ({ cwd }) => {
  const coverage = trackedCoverage(repositoryRoot(cwd));

  return printed(coverageText(coverage));
};

function rulesText(file: string, rulePaths: string[]): string {
  if (rulePaths.length === 0) return `${file}: no rule covers it.\n`;

  return rulePaths.map((rulePath) => `${ruleName(rulePath)}\t${rulePath}\n`).join("");
}

function coverageText({ covered, uncovered }: RuleCoverage): string {
  const total = covered.length + uncovered.length;
  const summary = `${covered.length} of ${total} tracked files fall under at least one rule.\n`;

  if (uncovered.length === 0) return summary;

  return `${summary}No rule covers:\n${uncovered.map((file) => `  ${file}\n`).join("")}`;
}
