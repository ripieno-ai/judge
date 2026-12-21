import { describe, expect, it } from "vitest";

import { coverageOf } from "./coverage.js";

describe("coverageOf", () => {
  it("splits code into covered and uncovered, leaving rule files out", () => {
    const coverage = coverageOf(
      ["src/a.ts", "scripts/seed.ts", "src/__judges__/r.md"],
      ["src/__judges__/r.md"],
    );

    expect(coverage).toEqual({ covered: ["src/a.ts"], uncovered: ["scripts/seed.ts"] });
  });
});
