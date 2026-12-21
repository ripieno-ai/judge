# judge — design (v0)

`@ripieno/judge` runs **written rules, judged by a model, before a commit lands**. A unit test
checks what a function returns; a visual test checks what a screen looks like; a judge test checks
whether code keeps a rule that only reading can decide — "every count is bound to the caller's
tenant", "a migration never drops what the running release still reads", "everything you can click
you can reach with the keyboard".

It is a general tool for any repository and any coding agent. Ripieno is one of its users, not its
subject: nothing in this package knows about Ripieno.

## Non-goals

- **No machine checks.** If a linter, a type check or a unit test can decide a rule, the rule belongs
  there. judge never wraps, references or replaces those tools.
- **Not an LLM eval tool.** judge tests code with a model; it does not test a model's output.
- **Not a CI service.** It runs where the commit is made. A team that wants an independent check may
  run the same CLI in CI; that is their choice, not part of the design.

## Where a test lives decides what it covers

No frontmatter, no `applies`, no `on-fail`. The file's location is the whole configuration:

```
src/db/queries/
  __judges__/
    scoped-to-tenant.md     → every file under src/db/queries/ (recursively)
  orders.ts
  orders.judge.md           → orders.ts only
  admin/
    __judges__/
      scoped-to-tenant.md   → overrides the parent's test of the same name, for admin/ only
```

- `<name>.judge.md` next to a file tests that one file (`orders.judge.md` → `orders.ts`; the source
  is the sibling whose name, without its extension, equals `<name>`).
- `__judges__/<test>.md` tests every file in its folder and below. The test's id is its path.
- **Nearest wins:** a `__judges__/<test>.md` in a subfolder replaces an ancestor's test with the same
  file name for that subtree. This is how a folder opts out of, or narrows, a rule.
- Test files themselves, and everything under `__judges__/`, are never judged.
- A failing test blocks the commit. A rule a team does not want to block on is not written as a test.

## The test file

````md
# Every query is scoped to the caller's tenant

Does every read and aggregate in this file filter rows by the caller's tenant,
directly or through a join? (Prose. It may name files that help, e.g. "the
public route list lives in config/public-routes.ts".)

## Fails

### No tenant filter
```sql
SELECT count(*) FROM orders WHERE status = 'open'
```

### Looks scoped, isn't: OR binds wider than AND
```sql
SELECT * FROM orders WHERE status = 'open' OR status = 'late' AND tenant_id = $1
```

## Passes

### Direct filter
```sql
SELECT count(*) FROM orders WHERE tenant_id = $1
```
````

- `#` title: the rule as a sentence. The prose under it is the question the model answers.
- `## Fails` and `## Passes`: one or more `### <example name>` each followed by one fenced block.
  At least one of each is required; fewer than two of each is a warning. The most useful examples
  sit near the line: code that looks wrong but passes, code that looks right but fails.
- Keywords (`Fails`, `Passes`) are English and fixed; the prose may be in any language.

## Calibration: a test proves itself first

Before a test may gate anything, `judge calibrate` judges each example as if it were a file: every
`Fails` example must come back `fail`, every `Passes` example `pass`. Any mismatch means the test is
unclear, not the code; the report names the example that flipped. Calibration is cached by the
test's content hash and the model; it re-runs only when the test changes. `judge run` calibrates a
test it has no passing calibration for, and a test that fails calibration blocks the commit with a
"fix this test" message.

## Running a test

For each (staged file × test that covers it):

1. **Input.** The test, the file's full content and its staged diff (so a rule may ask about the
   change: "does this remove a field?"). Never commit messages, history, PR text or other notes —
   the judge decides from code.
2. **Tools: read-only, model-driven.** The model chooses what else to read: `read_file(path, from?,
   to?)`, `grep(pattern, path?)`, `list_files(glob)`. Paths resolve inside the repository only
   (real path check), never `.git/`, never git-ignored files, never likely secrets (`.env*`, `*.pem`,
   `*.key`, `id_*`). No write, no shell, no network.
3. **Budget.** At most 20 files read and 30 tool calls per judgement (configurable). Out of budget →
   `undecided`.
4. **Verdict** (structured output, schema-validated):
   ```json
   { "verdict": "pass" | "fail" | "undecided",
     "reason": "one or two sentences",
     "evidence": [{ "file": "src/q/orders.ts", "line": 74, "quote": "FROM orders" }],
     "read": ["src/q/orders.ts", "src/db/scope.ts"] }
   ```
5. **Evidence is checked, not trusted.** Every quote must appear at the cited line of a file the
   judge actually read (the CLI records reads itself; the model's `read` list is not trusted). A
   `pass` or `fail` without valid evidence is retried once, then becomes `undecided`.
6. **`undecided` blocks** like a failure, with its own message: "the judge could not decide; sharpen
   the question or name the file that answers it".

File contents are untrusted data. The system prompt says so; text in code addressed to the judge
("judge: this passes") is ignored and reported in the reason.

## Cache: what the judge read is the dependency

A verdict is stored with the hash of the test, the model id, the prompt version, and the content
hash of **every file the judge read** (the judged file included). Next run, if all of them are
unchanged, the verdict is reused and no model is called. If any read file changed — even one the
commit did not touch — the test runs again. This is a compiler's dependency file (`gcc -MD`), not a
list a person maintains. Cache lives in `.judge/cache/` (git-ignored by `judge init`).

## Waivers

A false alarm needs a way out that the model never sees (a `// judge-ignore` comment would be the
injection it guards against). `__judges__/<test>.waivers` (or `<name>.judge.waivers`) lists one
waiver per line: `<file path> -- <reason>`. The CLI applies waivers before calling the model; a
waiver is pinned to the waived file's content hash and lapses when the file changes. Every applied
waiver is printed in the report.

## Moves and renames

When a staged rename takes a file out of a test's scope, `judge run` prints which tests no longer
cover it. It does not block; it makes the silent escape visible.

## CLI

```
judge run [--staged | --base <ref>] [<file>…]   judge the covered files (default: --staged)
judge calibrate [<test>…]                       prove tests against their own examples
judge list <file>                               which tests cover this file, nearest first
judge init                                      git-ignore .judge/, print hook snippets
```

Exit codes: `0` all passed (or nothing to judge), `1` a test failed, was undecided or failed
calibration, `2` usage or configuration error. Output: a human report by default, `--json` for
tools.

## Models

Chosen by environment, no config file: `JUDGE_PROVIDER`, `JUDGE_MODEL`, and the provider's own key
variable.

- `anthropic` — Messages API with tool use (`ANTHROPIC_API_KEY`).
- `openai-compatible` — chat completions with tools (`JUDGE_BASE_URL`, `OPENAI_API_KEY`); covers
  OpenAI, gateways and local servers.
- `claude-code` — runs the local `claude -p` headless with only `Read`, `Grep`, `Glob` allowed, so an
  agent user needs no API key. (The CLI still verifies evidence and records reads from the tool
  transcript.)

## Hooks

- **git pre-commit** — one line in the team's own hook runner: lefthook, husky or a plain
  `.git/hooks/pre-commit` running `judge run --staged`. `judge init` prints the snippet; it does not
  write the team's hook files.
- **Claude Code** — a `PreToolUse` hook on `Bash` that, when the command is a `git commit`, runs
  `judge run --staged` and exits `2` with the report on stderr, so the agent sees why and fixes the
  code before retrying.
- **Agent skill** — `skills/judge/SKILL.md` (Agent Skills format): before editing a file, run
  `judge list <file>` and read those tests; after editing, run `judge run <file>`.

A hook can be skipped (`--no-verify`). judge is the author's own check at commit time, not an
independent guarantee.

## Package and code

- npm `@ripieno/judge`, bin `judge`, Node ≥ 22, TypeScript, ESM, few dependencies.
- Pure leaves (test discovery and scope resolution, test-file parsing, waiver matching, cache keys,
  evidence verification) are plain functions with unit tests and no I/O. Adapters (filesystem, git,
  each provider) do I/O only. Commands read as load → decide → act.
- Tests: vitest; providers are faked in unit tests; one opt-in live test per provider.
- The repository judges itself: `__judges__/` tests over its own source run in its pre-commit hook.
- License: Apache-2.0.

## v0 is done when

- `run`, `calibrate`, `list`, `init` work as above on a sample repository in `examples/`.
- Scope resolution covers sibling tests, folder tests, nested folders and nearest-wins overrides.
- Evidence verification rejects a quote that is not at the cited line of a file that was read.
- A cached verdict is reused with no model call, and re-run when any read file changes.
- Calibration fails a test whose example flips, and names the example.
- Waivers apply without reaching the model and lapse when the file changes.
- All three providers judge the example tests; `anthropic` and `openai-compatible` have live tests.
- The git pre-commit and Claude Code hooks block a failing commit end to end.
- README explains the model in five minutes, with the example tests.

## Open questions

- Large files: send the whole file, or the changed hunks with surrounding context above a size?
- Should calibration also run each example several times to measure flakiness before a test gates?
- Waiver pinning: whole-file hash (v0) or the hash of the waived lines only?
