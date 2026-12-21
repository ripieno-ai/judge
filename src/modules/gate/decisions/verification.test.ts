import { describe, expect, it } from "vitest";

import { requirementsFor } from "../../judgements/index.js";
import { parseRule } from "../../rules/index.js";
import { readTrailers } from "../../trailers/index.js";
import { verifyCommit } from "./verification.js";

const RULE_PATH = "src/__judges__/scoped.md";
const RULE =
  "# T\n\nQ?\n\n## Fails\n\n### a\n```\nx\n```\n\n## Passes\n\n### b\n```\ny\n```\n\n### c\n```\nz\n```\n";
const ORDERS =
  'export const open = () =>\n  db.query("SELECT * FROM orders WHERE tenant_id = $1");\n';

function check(message: string, changed: string[] = ["src/orders.ts"]) {
  const files: Record<string, string> = { "src/orders.ts": ORDERS, [RULE_PATH]: RULE };
  const changes = changed.map((path) => ({ status: "modified" as const, path }));

  const trailers = readTrailers(message);

  return verifyCommit({
    requirements: requirementsFor(changes, [RULE_PATH]),
    trailers: trailers.trailers,
    unreadableLines: trailers.unreadable,
    contentOf: (path) => files[path] ?? null,
    ruleAt: (path) => (files[path] === undefined ? null : parseRule(path, files[path])),
  }).refusals;
}

describe("verifyCommit", () => {
  it("lets a commit through when every judgement is there and its evidence is real", () => {
    expect(check('x\n\nJudge: src/orders.ts scoped pass @2 "tenant_id = $1"')).toEqual([]);
  });

  it("accepts a waiver in place of a pass", () => {
    expect(check("x\n\nJudge: src/orders.ts scoped waived -- reason")).toEqual([]);
  });

  it("refuses a commit with no judgement", () => {
    expect(check("x")).toEqual([
      {
        where: "src/orders.ts × scoped",
        problem: "not judged",
        fix: `judge it against ${RULE_PATH}, then add: Judge: src/orders.ts scoped pass @<line> "<quote>"`,
      },
    ]);
  });

  it("refuses evidence that is not in the file", () => {
    const refusals = check('x\n\nJudge: src/orders.ts scoped pass @1 "user_id"');

    expect(refusals.map((refusal) => refusal.problem)).toEqual([
      'evidence: "user_id" is not at line 1',
    ]);
  });

  it("refuses a recorded fail", () => {
    const refusals = check('x\n\nJudge: src/orders.ts scoped fail @2 "tenant_id"');

    expect(refusals.map((refusal) => refusal.problem)).toEqual([
      'cannot read this line: Judge: src/orders.ts scoped fail @2 "tenant_id"',
      "not judged",
    ]);
  });

  it("refuses a changed rule until it is fully calibrated", () => {
    const changed = [RULE_PATH];

    expect(check("x", changed).map((refusal) => refusal.problem)).toEqual([
      "changed rule is not calibrated",
    ]);
    expect(check(`x\n\nJudge-Calibrated: ${RULE_PATH} fails 1/1 passes 1/2`, changed)).toHaveLength(
      1,
    );
    expect(check(`x\n\nJudge-Calibrated: ${RULE_PATH} fails 1/1 passes 2/2`, changed)).toEqual([]);
  });

  it("refuses an invalid rule file", () => {
    const { refusals } = verifyCommit({
      requirements: { judgements: [], calibrations: [RULE_PATH], moves: [] },
      trailers: [],
      unreadableLines: [],
      contentOf: () => null,
      ruleAt: (path) => parseRule(path, "# T\n"),
    });

    expect(refusals.map((refusal) => refusal.problem)).toContain(
      "invalid rule: missing the question under the title",
    );
  });
});

describe("verifyCommit notices", () => {
  it("notes a line that judges a file the commit does not change, without refusing", () => {
    const verification = verifyCommit({
      requirements: { judgements: [], calibrations: [], moves: [] },
      trailers: readTrailers("x\n\nJudge: src/other.ts scoped waived -- r").trailers,
      unreadableLines: [],
      contentOf: () => null,
      ruleAt: () => null,
    });

    expect(verification).toEqual({
      refusals: [],
      notices: [
        "src/other.ts × scoped: not changed by this commit, or covered by no rule; the line checks nothing",
      ],
    });
  });
});
