import { describe, expect, it } from "vitest";

import { isRuleFile, ruleName, rulesCovering, rulesLostByMove } from "./scope.js";

const TESTS = [
  "src/__judges__/scoped.md",
  "src/__judges__/keyboard.md",
  "src/admin/__judges__/scoped.md",
  "src/orders.judge.md",
  "__judges__/license-header.md",
];

describe("rulesCovering", () => {
  it("lists the sibling test first, then folder tests from nearest up", () => {
    expect(rulesCovering("src/orders.ts", TESTS)).toEqual([
      "src/orders.judge.md",
      "src/__judges__/keyboard.md",
      "src/__judges__/scoped.md",
      "__judges__/license-header.md",
    ]);
  });

  it("lets a nearer rule replace an ancestor rule of the same name", () => {
    expect(rulesCovering("src/admin/report.ts", TESTS)).toEqual([
      "src/admin/__judges__/scoped.md",
      "src/__judges__/keyboard.md",
      "__judges__/license-header.md",
    ]);
  });

  it("never judges rule files", () => {
    expect(rulesCovering("src/__judges__/scoped.md", TESTS)).toEqual([]);
    expect(rulesCovering("src/orders.judge.md", TESTS)).toEqual([]);
  });

  it("covers a file at the repository root only by root rules", () => {
    expect(rulesCovering("README.md", TESTS)).toEqual(["__judges__/license-header.md"]);
  });
});

describe("rule names and paths", () => {
  it("names a rule by its file name", () => {
    expect(ruleName("src/__judges__/scoped.md")).toBe("scoped");
    expect(ruleName("src/orders.judge.md")).toBe("orders.judge");
  });

  it("recognises rule files only directly under __judges__ or as siblings", () => {
    expect(isRuleFile("src/__judges__/scoped.md")).toBe(true);
    expect(isRuleFile("src/__judges__/fixtures/a.md")).toBe(false);
    expect(isRuleFile("src/orders.judge.md")).toBe(true);
  });
});

describe("rulesLostByMove", () => {
  it("reports rules the new place does not have", () => {
    expect(rulesLostByMove("src/orders.ts", "tools/orders.ts", TESTS)).toEqual([
      "orders.judge",
      "keyboard",
      "scoped",
    ]);
  });

  it("does not report a rule overridden at the new place", () => {
    expect(rulesLostByMove("src/report.ts", "src/admin/report.ts", TESTS)).toEqual([]);
  });
});
