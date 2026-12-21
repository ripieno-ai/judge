import { describe, expect, it } from "vitest";

import { requirementsFor } from "./requirements.js";

const TESTS = ["src/__judges__/scoped.md", "src/orders.judge.md"];

describe("requirementsFor", () => {
  it("requires every changed file × every rule over it, and calibration for changed rules", () => {
    const requirements = requirementsFor(
      [
        { status: "modified", path: "src/orders.ts" },
        { status: "added", path: "docs/guide.md" },
        { status: "deleted", path: "src/old.ts" },
        { status: "modified", path: "src/__judges__/scoped.md" },
      ],
      TESTS,
    );

    expect(requirements.judgements).toEqual([
      { file: "src/orders.ts", rule: "orders.judge", rulePath: "src/orders.judge.md" },
      { file: "src/orders.ts", rule: "scoped", rulePath: "src/__judges__/scoped.md" },
    ]);
    expect(requirements.calibrations).toEqual(["src/__judges__/scoped.md"]);
  });

  it("notices a rename that leaves a rule behind", () => {
    const requirements = requirementsFor(
      [{ status: "renamed", path: "tools/orders.ts", from: "src/orders.ts" }],
      TESTS,
    );

    expect(requirements.judgements).toEqual([]);
    expect(requirements.moves).toEqual([
      { file: "tools/orders.ts", from: "src/orders.ts", rules: ["orders.judge", "scoped"] },
    ]);
  });
});
