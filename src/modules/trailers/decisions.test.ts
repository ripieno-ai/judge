import { describe, expect, it } from "vitest";

import { messageBody, readTrailers } from "./decisions.js";

describe("readTrailers", () => {
  it("reads pass, waived and calibrated lines and ignores the rest", () => {
    const message = [
      "Bound the counts",
      "",
      'Judge: src/orders.ts scoped pass @12 "WHERE tenant_id = $1"',
      "Judge: src/admin/report.ts scoped waived -- reads every tenant on purpose",
      "Judge-Calibrated: src/__judges__/scoped.md fails 2/2 passes 1/2",
      "Co-Authored-By: someone",
    ].join("\n");

    expect(readTrailers(message)).toEqual({
      trailers: [
        {
          kind: "pass",
          file: "src/orders.ts",
          rule: "scoped",
          line: 12,
          quote: "WHERE tenant_id = $1",
        },
        {
          kind: "waived",
          file: "src/admin/report.ts",
          rule: "scoped",
          reason: "reads every tenant on purpose",
        },
        {
          kind: "calibrated",
          rulePath: "src/__judges__/scoped.md",
          fails: { right: 2, of: 2 },
          passes: { right: 1, of: 2 },
        },
      ],
      unreadable: [],
    });
  });

  it("reports a Judge line it cannot read, such as a recorded fail", () => {
    const parse = readTrailers('Judge: src/a.ts scoped fail @3 "x"');

    expect(parse.trailers).toEqual([]);
    expect(parse.unreadable).toEqual(['cannot read this line: Judge: src/a.ts scoped fail @3 "x"']);
  });

  it("keeps a quote that itself holds quotes", () => {
    const parse = readTrailers('Judge: a.ts r pass @1 "say "hi""');

    expect(parse.trailers[0]).toMatchObject({ quote: 'say "hi"' });
  });
});

describe("messageBody", () => {
  it("drops comment lines and everything below the scissors line", () => {
    const message =
      "Title\n# a comment\n\nJudge: a.ts r waived -- x\n# ------------------------ >8 ------------------------\n Judge: b.ts r waived -- y\n";

    expect(messageBody(message)).toBe("Title\n\nJudge: a.ts r waived -- x\n");
    expect(readTrailers(message).trailers).toHaveLength(1);
  });
});
