import { describe, expect, it } from "vitest";

import type { Rule } from "../../rules/index.js";
import { calibrationBrief, judgementBrief } from "./brief.js";

const RULE: Rule = {
  path: "src/__judges__/scoped.md",
  title: "Scoped",
  question: "Is every query scoped?",
  fails: [{ name: "no filter", language: "sql", code: "SELECT 1" }],
  passes: [{ name: "filtered", language: "md", code: "```\nnested\n```" }],
  warnings: [],
};

describe("briefs", () => {
  it("gives the judge the staged file, the whole rule and the trailer to write", () => {
    const brief = judgementBrief("src/orders.ts", RULE);

    expect(brief).toContain("git show :src/orders.ts");
    expect(brief).toContain("## Fails\n\n### no filter\n```sql\nSELECT 1\n```");
    expect(brief).toContain('Judge: src/orders.ts scoped pass @<line> "<quote>"');
  });

  it("fences an example with more backticks than it contains", () => {
    expect(judgementBrief("a.ts", RULE)).toContain("````md\n```\nnested\n```\n````");
  });

  it("hides the labels from a calibration judge", () => {
    const brief = calibrationBrief(RULE);

    expect(brief).toContain("### Example 1\n```sql\nSELECT 1\n```");
    expect(brief).not.toContain("no filter");
    expect(brief).not.toContain("## Fails");
    expect(brief).toContain("Judge-Calibrated: src/__judges__/scoped.md fails 1/1 passes 1/1");
  });
});
