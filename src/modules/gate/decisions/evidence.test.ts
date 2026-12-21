import { describe, expect, it } from "vitest";

import { quoteProblem } from "./evidence.js";

const FILE = [
  "const a = 1;",
  "db.query(",
  '  "SELECT * FROM orders WHERE tenant_id = $1",',
  ");",
].join("\n");

describe("quoteProblem", () => {
  it("accepts a quote on its cited line", () => {
    expect(quoteProblem(FILE, 3, "tenant_id = $1")).toBeNull();
  });

  it("accepts a quote that spans the lines after the cited one, whatever the whitespace", () => {
    expect(quoteProblem(FILE, 2, 'db.query( "SELECT *')).toBeNull();
  });

  it("refuses a quote that is not there", () => {
    expect(quoteProblem(FILE, 1, "tenant_id")).toBe('"tenant_id" is not at line 1');
  });

  it("refuses a line outside the file and an empty quote", () => {
    expect(quoteProblem(FILE, 9, "x")).toBe("line 9 does not exist (the file has 4)");
    expect(quoteProblem(FILE, 1, "  ")).toBe("the quote is empty");
  });
});
