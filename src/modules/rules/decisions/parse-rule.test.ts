import { describe, expect, it } from "vitest";

import { parseRule } from "./parse-rule.js";

const RULE = `# Every query is scoped to the tenant

Does every query filter by tenant?

## Fails

### No filter
\`\`\`sql
SELECT 1
\`\`\`

### OR binds wider
\`\`\`sql
SELECT 2
\`\`\`

## Passes

### Direct
\`\`\`sql
SELECT 3
\`\`\`
`;

describe("parseRule", () => {
  it("reads the title, the question and every example", () => {
    const parsed = parseRule("r.md", RULE);

    expect(parsed.kind).toBe("rule");

    if (parsed.kind !== "rule") return;

    expect(parsed.rule.title).toBe("Every query is scoped to the tenant");
    expect(parsed.rule.question).toBe("Does every query filter by tenant?");
    expect(parsed.rule.fails.map((example) => example.name)).toEqual([
      "No filter",
      "OR binds wider",
    ]);
    expect(parsed.rule.passes[0]).toEqual({ name: "Direct", language: "sql", code: "SELECT 3" });
  });

  it("warns when a side has a single example", () => {
    const parsed = parseRule("r.md", RULE);

    expect(parsed.kind === "rule" && parsed.rule.warnings).toEqual([
      'only one "Passes" example: add one that looks wrong but is right',
    ]);
  });

  it("refuses a rule without passes, and an example without a name", () => {
    const text = "# T\n\nQ?\n\n## Fails\n\n```\nx\n```\n";
    const parsed = parseRule("r.md", text);

    expect(parsed.kind).toBe("invalid");
    expect(parsed.kind === "invalid" && parsed.problems).toEqual([
      'line 7: an example needs a "### <name>" heading',
      'needs at least one example under "## Passes"',
    ]);
  });

  it("keeps a heading inside a fenced example as code", () => {
    const text =
      "# T\n\nQ?\n\n## Fails\n\n### a\n```md\n## Passes\n```\n\n## Passes\n\n### b\n```\ny\n```\n";
    const parsed = parseRule("r.md", text);

    expect(parsed.kind === "rule" && parsed.rule.fails[0]?.code).toBe("## Passes");
  });
});
