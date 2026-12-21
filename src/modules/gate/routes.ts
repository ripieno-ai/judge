import { readFileSync } from "node:fs";

import { onlyPositional, parseFlags } from "../../shared/args.js";
import { repositoryRoot } from "../../shared/git.js";
import { gated, type Route } from "../../shared/route.js";
import { counted } from "../../shared/text.js";
import { checkCommits, checkRange, checkStaged } from "./operations.js";
import type { CheckedCommit, Refusal } from "./types.js";

export const verifyRoute: Route = ({ args, cwd }) => {
  const { values, positionals } = parseFlags(args, {
    commit: { type: "boolean" },
    range: { type: "string" },
  });
  const root = repositoryRoot(cwd);
  const checked = checkedCommits(root, {
    commit: values.commit === true,
    range: values.range,
    positionals,
  });
  const isRefused = checked.some((commit) => commit.verification.refusals.length > 0);

  return gated(checked.map(checkedText).join(""), isRefused);
};

interface VerifyTarget {
  commit: boolean;
  range: string | undefined;
  positionals: string[];
}

function checkedCommits(root: string, target: VerifyTarget): CheckedCommit[] {
  if (target.range !== undefined) return checkRange(root, target.range);

  if (target.commit)
    return checkCommits(root, target.positionals.length > 0 ? target.positionals : ["HEAD"]);

  const messageFile = onlyPositional(target.positionals, "judge verify <message file>");

  return checkStaged(root, readFileSync(messageFile, "utf8"));
}

function checkedText({ label, verification }: CheckedCommit): string {
  const notices = verification.notices.map((notice) => `  ! ${notice}\n`).join("");

  if (verification.refusals.length === 0) return notices;

  return [
    `judge: refused ${label}: ${counted(verification.refusals.length, "problem")}\n\n`,
    ...verification.refusals.map(refusalText),
    notices === "" ? "" : `\n${notices}`,
    "\nRun `judge pending` to see every judgement this commit needs.\n",
  ].join("");
}

function refusalText({ where, problem, fix }: Refusal): string {
  const line = `  ✗ ${where}: ${problem}\n`;

  return fix === undefined ? line : `${line}      ${fix}\n`;
}
