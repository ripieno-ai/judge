#!/usr/bin/env node
import { verifyRoute } from "./modules/gate/index.js";
import { briefRoute, pendingRoute } from "./modules/judgements/index.js";
import { coverageRoute, listRoute } from "./modules/rules/index.js";
import { initRoute, skillRoute } from "./modules/setup/index.js";
import { GitError } from "./shared/git.js";
import { EXIT, printed, type CliRequest, type Route, type RouteResult } from "./shared/route.js";
import { UsageError } from "./shared/usage-error.js";

const USAGE = `judge — written rules, judged by your coding agent, checked before a commit lands

  judge pending [--json]              what the staged changes need judged
  judge brief <file> <rule>           the task for judging one file against one rule
  judge brief --calibrate <rule file> the task for calibrating a rule on its own examples
  judge verify <message file>         the commit-msg gate over the staged changes
  judge verify --commit [<rev>...]    check existing commits
  judge verify --range <from>..<to>   check every commit in a range
  judge list <file>                   the rules over a file, nearest first
  judge coverage                      tracked files no rule covers
  judge skill                         print the agent skill (SKILL.md)
  judge init [--hook]                 how to set up the hook; --hook writes .git/hooks/commit-msg
`;

const ROUTES: Record<string, Route> = {
  pending: pendingRoute,
  brief: briefRoute,
  verify: verifyRoute,
  list: listRoute,
  coverage: coverageRoute,
  skill: skillRoute,
  init: initRoute,
};

const HELP = new Set(["help", "--help", "-h"]);

function run([command, ...args]: string[], cwd: string): RouteResult {
  if (command === undefined || HELP.has(command)) return printed(USAGE);

  const route = ROUTES[command];

  if (route === undefined) throw new UsageError(`unknown command "${command}"\n\n${USAGE}`);

  const request: CliRequest = { args, cwd };

  return route(request);
}

function failure(error: unknown): RouteResult {
  const isExpected = error instanceof UsageError || error instanceof GitError;
  const message = isExpected ? error.message : unexpectedDetail(error);

  return { stdout: "", stderr: `judge: ${message}\n`, exitCode: EXIT.usage };
}

function unexpectedDetail(error: unknown): string {
  return error instanceof Error ? (error.stack ?? error.message) : String(error);
}

function respond(result: RouteResult): void {
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.exitCode;
}

try {
  respond(run(process.argv.slice(2), process.cwd()));
} catch (error) {
  respond(failure(error));
}
