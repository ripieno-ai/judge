import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const CLI = join(dirname(fileURLToPath(import.meta.url)), "..", "dist", "cli.js");

const RULE = `# Every query is scoped to the tenant

Does every query filter by tenant_id?

## Fails

### No filter
\`\`\`ts
db.query("SELECT * FROM orders");
\`\`\`

## Passes

### Filtered
\`\`\`ts
db.query("SELECT * FROM orders WHERE tenant_id = $1");
\`\`\`
`;

const ORDERS = `export const openOrders = (tenantId: string) =>
  db.query("SELECT * FROM orders WHERE tenant_id = $1", [tenantId]);
`;

let repo = "";

function git(...args: string[]): string {
  return execFileSync("git", args, { cwd: repo, encoding: "utf8" });
}

function judge(...args: string[]) {
  const result = spawnSync("node", [CLI, ...args], { cwd: repo, encoding: "utf8" });

  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function put(path: string, content: string): void {
  mkdirSync(dirname(join(repo, path)), { recursive: true });
  writeFileSync(join(repo, path), content);
  git("add", path);
}

function commit(message: string) {
  const result = spawnSync("git", ["commit", "-q", "-m", message], { cwd: repo, encoding: "utf8" });

  return { status: result.status, stderr: result.stderr };
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "judge-e2e-"));
  git("init", "-q", "-b", "main");
  git("config", "user.email", "e2e@example.com");
  git("config", "user.name", "e2e");
  git("config", "commit.gpgsign", "false");
  writeFileSync(join(repo, ".git/hooks/commit-msg"), `#!/bin/sh\nexec node "${CLI}" verify "$1"\n`);
  chmodSync(join(repo, ".git/hooks/commit-msg"), 0o755);
  put("src/__judges__/scoped.md", RULE);
  expect(
    commit("Add the rule\n\nJudge-Calibrated: src/__judges__/scoped.md fails 1/1 passes 1/1")
      .status,
  ).toBe(0);
});

afterEach(() => {
  // A git process detached by the commit (auto gc, a user's global hook) can still be writing
  // into .git; rmSync retries ENOTEMPTY only when asked to.
  rmSync(repo, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

describe("the commit-msg gate", () => {
  it("refuses a change to a covered file that carries no judgement", () => {
    put("src/orders.ts", ORDERS);

    const refused = commit("Add orders");

    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain("✗ src/orders.ts × scoped: not judged");
  });

  it("accepts the change once the judgement and its evidence are in the message", () => {
    put("src/orders.ts", ORDERS);

    const accepted = commit(
      'Add orders\n\nJudge: src/orders.ts scoped pass @2 "WHERE tenant_id = $1"',
    );

    expect(accepted.status).toBe(0);
    expect(git("log", "-1", "--format=%B")).toContain("Judge: src/orders.ts scoped pass @2");
  });

  it("refuses evidence that is not on the cited line", () => {
    put("src/orders.ts", ORDERS);

    const refused = commit(
      'Add orders\n\nJudge: src/orders.ts scoped pass @1 "WHERE tenant_id = $1"',
    );

    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain('evidence: "WHERE tenant_id = $1" is not at line 1');
  });

  it("lets a file no rule covers through", () => {
    put("docs/guide.md", "# Guide\n");

    expect(commit("Add a guide").status).toBe(0);
  });

  it("refuses a changed rule until it is calibrated", () => {
    put("src/__judges__/scoped.md", RULE.replace("tenant_id?", "tenant_id, always?"));

    const refused = commit("Sharpen the rule");

    expect(refused.status).not.toBe(0);
    expect(refused.stderr).toContain("changed rule is not calibrated");
  });
});

describe("the commands around it", () => {
  it("lists what the staged changes need, with the line to write", () => {
    put("src/orders.ts", ORDERS);

    const pending = judge("pending");

    expect(pending.status).toBe(0);
    expect(pending.stdout).toContain("1. src/orders.ts × scoped");
    expect(pending.stdout).toContain('on pass: Judge: src/orders.ts scoped pass @<line> "<quote>"');
  });

  it("gives a judge a brief with the staged file and the whole rule", () => {
    put("src/orders.ts", ORDERS);

    const brief = judge("brief", "src/orders.ts", "scoped");

    expect(brief.stdout).toContain("git show :src/orders.ts");
    expect(brief.stdout).toContain("### No filter");
  });

  it("re-checks a range of commits with no model", () => {
    put("src/orders.ts", ORDERS);
    commit('Add orders\n\nJudge: src/orders.ts scoped pass @2 "tenant_id = $1"');

    expect(judge("verify", "--range", "HEAD~1..HEAD").status).toBe(0);
    expect(judge("verify", "--commit", "HEAD~1").status).toBe(0);
  });

  it("refuses an unknown command with the usage exit code", () => {
    const unknown = judge("frobnicate");

    expect(unknown.status).toBe(2);
    expect(unknown.stderr).toContain('unknown command "frobnicate"');
  });

  it("prints the bundled skill and writes the hook only where none exists", () => {
    expect(judge("skill").stdout).toBe(
      readFileSync(join(dirname(CLI), "..", "skills/judge/SKILL.md"), "utf8"),
    );
    expect(judge("init", "--hook").status).toBe(2);
  });
});
