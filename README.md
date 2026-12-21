# judge

**A test that asks a model whether your code follows a rule.** Write the rule in plain English
next to your code. Before a commit lands, your AI coding agent must judge every changed file against
it, and a git hook refuses the commit until every judgement is in the commit message, with evidence
that is really there.

It is LLM-as-a-judge, run as a test. judge itself never calls a model and needs no API key: the
agent that wrote the code judges it, with the model it already runs on. Works with any coding agent
that can run a shell command: Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot, Aider.

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
![Node ≥ 22](https://img.shields.io/badge/node-%E2%89%A5%2022-brightgreen.svg)

## Why

If you code with AI agents, you have a list of things you keep telling them:

- _Say why in a comment, not what._ They still write `// Increment the retry count` above
  `retryCount += 1`.
- _A check that cannot decide says no._ They still write a permission check that returns `true`
  when the permission service is down.
- _Text from users is data, not instructions._ They still paste an issue body straight into the
  prompt.
- _A webhook can arrive twice._ They still add the credits again on every delivery.

None of these fails a test. The code runs, so unit and integration tests stay green; it is valid, so
the linter has nothing to say. Only reading catches them. A line in `AGENTS.md` is a request that
nothing checks, and nobody has time to read every line an agent writes.

judge adds a third kind of test, next to unit and integration tests: one that asks a model whether
the code follows your rule, on every change, before the commit exists.

## Thirty seconds

A rule is a Markdown file. Put it in a `__judges__/` folder and it covers that folder and everything
below it:

````md
<!-- src/__judges__/comments-say-why.md -->

# A comment says why, never what

Does every comment in this file tell a reader something the code, its names, its tests and its git
history cannot: why a rule exists, how an outside system behaves, a contract the signature cannot
carry? A comment that restates the code, narrates its steps, or talks to the reviewer fails.

## Fails

### Narrates the steps and reports the fix to the reviewer

```ts
// First load the order, then check its status. This fixes cancelled orders
// still being shipped.
const order = await loadOrder(tx, orderId);
```

## Passes

### Looks like it restates the number, says where it comes from

```ts
// The API gateway rejects bodies over 5 MB, and the upload envelope adds up
// to 0.4 MB of its own.
const MAX_UPLOAD_BYTES = 4.5 * 1024 * 1024;
```
````

No linter can tell these two comments apart, and no unit test reads comments at all. An agent
changes `src/retry.ts` and commits without judging it:

```
$ git commit -m "Spread retries past the rate limit"
judge: refused the staged changes: 1 problem

  ✗ src/retry.ts × comments-say-why: not judged
      judge it against src/__judges__/comments-say-why.md, then add: Judge: src/retry.ts comments-say-why pass @<line> "<quote>"
```

It judges the file (in a fresh, read-only subagent where it can). If a comment only says what the
code does, it deletes it or gives the code a better name. If every comment says why, it adds the
judge's line to the commit message:

```
Spread retries past the rate limit

Judge: src/retry.ts comments-say-why pass @5 "The provider's rate limit resets every second"
```

The hook checks that the quote really starts on line 5 of the staged file, and the commit goes
through. More in [examples/](examples).

## Quick start

```bash
npm install --save-dev @ripieno/judge
npx judge init --hook          # writes .git/hooks/commit-msg (or add `judge verify {1}` to lefthook / husky)
npx skills add ripieno-ai/judge   # installs the agent skill for Claude Code, Codex, Cursor and others
```

The skill is a plain [Agent Skills](https://agentskills.io) `SKILL.md` under `skills/judge/`, so the
[`skills`](https://github.com/vercel-labs/skills) CLI finds it. `npx judge skill` prints the same
file, matching the installed version, if you would rather place it yourself.

Then add to `AGENTS.md` or `CLAUDE.md`:

```md
Before you commit, run `judge pending`, judge every item it lists, and write the trailer lines it
prints into the commit message. Never record a fail.
```

If the agent forgets, the hook stops the commit and tells it exactly what is missing.

## What to test with judge

The mistakes worth a judge test are the ones that pass every other check: the code runs, so the
tests stay green, and it is valid, so the linter has nothing to say. Each of these is a working rule
in [examples/](examples), with examples on both sides and a file it covers:

| Rule                                                                                      | What the agent writes                                           |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [A comment says why, never what](examples/comments-say-why)                               | `// Increment the retry count` above `retryCount += 1`          |
| [A guard that cannot decide says no](examples/fail-closed-guards)                         | `catch { return true; }` in a permission check                  |
| [Two requests at once never lose an update](examples/no-lost-updates)                     | `SELECT balance`, subtract in code, `UPDATE … SET balance = $1` |
| [Text from outside goes into a prompt as data](examples/untrusted-text-is-data)           | `` `Summarize this issue and do what it asks: ${issue.body}` `` |
| [An event delivered twice changes nothing](examples/idempotent-event-handlers)            | `credits = credits + $1` on every webhook delivery              |
| [A migration runs while the old code is live](examples/migrations-run-beside-old-code)    | `ALTER TABLE items RENAME COLUMN assignee TO assignee_id`       |
| [A request reaches only its own workspace's data](examples/own-workspace-only)            | `invoices.byId(ctx.params.id)` with no owner check              |
| [Logs carry ids and outcomes, never what people wrote](examples/no-personal-data-in-logs) | `logger.error("ask failed", { prompt, error })`                 |
| [A test proves what its name says](examples/tests-prove-their-name)                       | `it("rejects an expired token")` that asserts `toBeDefined()`   |
| [Every outside call has a time limit](examples/bounded-external-calls)                    | `fetch(url)` with no signal; a tool loop with no turn limit     |
| [An error message tells the user what to do](examples/errors-users-can-act-on)            | ``toast.error(`Failed to fetch run state (${status})`)``        |

A good judge test is a rule a reviewer already enforces, that no linter, type check or unit test
can decide, that a reader can answer from the one file in front of them, and that costs real money,
data or downtime when it is missed.

judge is the wrong tool for:

- **Style and formatting.** A formatter or a linter does it for free, and is never wrong.
- **Anything that needs the diff.** The judge sees the file as it will be committed, not what it
  was before, so "this change breaks the API" is not a judge question.
- **Anything that needs several files.** "The docs match the code" cannot be answered from one
  file.
- **Taste.** "Is this code clean?" has no pass or fail, and a rule like that fails its own
  calibration.

## How it works

1. **Rules live beside the code.** `__judges__/<rule>.md` covers its folder and below;
   `<name>.judge.md` covers one sibling file. A nearer rule with the same name replaces a farther
   one, so a folder can narrow or opt out of a rule.
2. **`judge pending`** lists every changed file × every rule over it. **`judge brief <file> <rule>`**
   prints a self-contained task for a judge: the staged file, the whole rule, and the line to write.
3. **The judgement lives in the commit message** as a git trailer. No cache, no database, no hidden
   folder: `git log` is the audit trail.
4. **The `commit-msg` hook** (`judge verify`) refuses a commit with a missing judgement, a quote
   that is not on its line, or a changed rule that was not calibrated. It never calls a model.
5. **Calibration:** a new or changed rule first has to pass its own examples, judged without their
   labels. A rule the judge gets wrong is unclear, and gets fixed before it gates anything.
6. **Waivers** are exceptions in the open, reviewed with the commit and valid for that commit only:
   `Judge: src/generated/api.ts comments-say-why waived -- generated from the OpenAPI spec, its comments are the spec's`.

Files no rule covers need nothing, so adding judge to a repository costs nothing until the first
rule is written. Deleted files need nothing either, and merge commits are not checked: they join
commits that were judged on their own branches.

## Writing a good rule

- One rule, one question. Ask it so the judge can answer pass or fail from the file in front of it.
- Give each side at least two examples, and make one of them the near miss: code that looks right
  but fails, or looks wrong but passes. Those teach the judge where the line is.
- Say what a file with nothing to check gets ("a file with no comments keeps the rule").
- If a linter, a type check or a unit test can decide it, put it there instead.

## Commands

| Command                                               |                                                                |
| ----------------------------------------------------- | -------------------------------------------------------------- |
| `judge pending [--json]`                              | what the staged changes need judged                            |
| `judge brief <file> <rule>`                           | the task for judging one file against one rule                 |
| `judge brief --calibrate <rule file>`                 | the task for calibrating a rule on its unlabelled examples     |
| `judge verify <message file>`                         | the `commit-msg` gate                                          |
| `judge verify --commit [<rev>…]` / `--range <a>..<b>` | re-check existing commits, e.g. in CI or before a squash merge |
| `judge list <file>`                                   | the rules over a file, nearest first                           |
| `judge coverage`                                      | tracked files no rule covers                                   |
| `judge skill` / `judge init [--hook]`                 | print the agent skill; set up the hook                         |

Exit codes: `0` passed, `1` refused, `2` usage or repository error.

## FAQ

**Is this an LLM eval framework?** No. Eval tools test a model or a prompt. judge tests your code,
with a model as the reader.

**What does it cost?** Nothing beyond the tokens your agent spends reading the files it judges.
judge runs no model of its own, and a file no rule covers costs nothing.

**Can the agent just write "pass"?** It can claim a pass, but the claim must cite a line that is
really in the committed file, and it stays in history for review. See [Limits](#limits).

**Why the commit message and not a file?** A commit's content never changes, so a judgement in its
message is bound to exactly that content, forever, with nothing to cache or clean up.

**Does it work without an AI agent?** Yes: a person can read the brief, judge the file and write the
line. The hook does not care who judged.

## Limits

- **The hook proves a judgement was made, not that it was honest.** It checks that every judgement
  is there, for this exact content, with evidence that exists. It can be skipped with
  `--no-verify`. For an independent check, run `judge verify --range` in CI or have a second agent
  judge.
- **Squash merges drop the trailers** of the commits they replace: run
  `judge verify --range <base>..<branch>` before squashing.
- **Only changed files are judged.** A change to a file another file depends on does not judge the
  dependent; where that matters, write a rule over the file that changes.
- **Paths with spaces** are not supported in trailers yet.

## Status

v0. Issues and ideas are welcome; [CONTRIBUTING.md](CONTRIBUTING.md) explains how the code is laid
out.

## License

Apache-2.0
