# judge

**LLM-as-a-judge tests for your code.** Write a rule in plain English next to your code. Before a
commit lands, your AI coding agent must judge every changed file against it, and a git hook refuses
the commit until every judgement is in the commit message, with evidence that is really there.

Works with any coding agent that can run a shell command: Claude Code, Codex, Cursor, Gemini CLI,
GitHub Copilot, Aider. judge itself never calls a model and needs no API key: the agent that wrote
the code judges it, with the model it already runs on.

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
![Node ≥ 22](https://img.shields.io/badge/node-%E2%89%A5%2022-brightgreen.svg)

## Why

Every team has rules that matter and that no tool checks:

- _Logs never contain a password, token or card number._
- _Money is counted in whole cents, never in floating point._
- _Every query reads only the current customer's rows._

A linter sees text, not meaning; a unit test checks one case. These rules live in a reviewer's head,
and AI agents now write more code than reviewers can read. judge turns each rule into a test that
an agent has to answer for, on every change, before the commit exists.

## Thirty seconds

A rule is a Markdown file. Put it in a `__judges__/` folder and it covers that folder and everything
below it:

````md
<!-- src/__judges__/money-in-cents.md -->

# Money is counted in whole cents, never in floating point

Does this file keep every money amount as a whole number of cents, never as a floating-point number
such as `19.99`? Turning cents into a string only to show it is fine.

## Fails

### Looks careful, isn't: rounding a total still computed in floats

```ts
const total = Math.round(price * quantity * 100) / 100;
```

## Passes

### Looks like a float, is only shown

```ts
const label = `$${(totalInCents / 100).toFixed(2)}`;
```
````

An agent changes `src/cart.ts` and commits without judging it:

```
$ git commit -m "Add the cart total"
judge: refused the staged changes: 1 problem

  ✗ src/cart.ts × money-in-cents: not judged
      judge it against src/__judges__/money-in-cents.md, then add: Judge: src/cart.ts money-in-cents pass @<line> "<quote>"
```

It judges the file (in a fresh, read-only subagent where it can). If the code breaks the rule, it
fixes the code. If the code keeps it, it adds the judge's line to the commit message:

```
Add the cart total

Judge: src/cart.ts money-in-cents pass @8 "total + line.priceInCents * line.quantity"
```

The hook checks that the quote really starts on line 8 of the staged file, and the commit goes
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
   `Judge: src/admin/report.ts own-customer-only waived -- the operator report reads every customer`.

Files no rule covers need nothing, so adding judge to a repository costs nothing until the first
rule is written. Deleted files need nothing either, and merge commits are not checked: they join
commits that were judged on their own branches.

## Writing a good rule

- One rule, one question. Ask it so the judge can answer pass or fail from the file in front of it.
- Give each side at least two examples, and make one of them the near miss: code that looks right
  but fails, or looks wrong but passes. Those teach the judge where the line is.
- Say what a file with nothing to check gets ("a file that logs nothing keeps the rule").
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
