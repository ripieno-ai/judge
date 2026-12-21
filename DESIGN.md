# judge — design (v0)

`@ripieno/judge` gates a commit on **written rules that only reading can decide** — "every query is
bound to the current customer", "a migration never drops what the running release still reads",
"everything you can click you can reach with the keyboard". A unit test checks what a function
returns; a judge test checks whether code keeps a rule.

The rules are judged by the coding agent that is already working in the repository, with its own
model. judge itself never calls a model: it says what must be judged, and before git accepts the
commit it checks that every judgement is there and that its evidence is real.

It is a general tool for any repository and any coding agent. Ripieno is one of its users, not its
subject: nothing in this package knows about Ripieno.

## Non-goals

- **No machine checks.** If a linter, a type check or a unit test can decide a rule, the rule belongs
  there. judge never wraps, references or replaces those tools.
- **No model, no keys.** judge does not choose, configure or call a model. Whatever agent writes the
  code judges it.
- **No state of its own.** No cache, no database, no hidden folder. The rules live in test files; the
  judgements live in commit messages.

## 1. A rule is a file; where it lives decides what it covers

```
src/
  __judges__/
    own-customer-only.md      → every file under src/ (recursively)
  orders.ts
  orders.judge.md            → orders.ts only
  admin/
    __judges__/
      own-customer-only.md    → replaces the parent's rule of the same name, for admin/ only
```

- `<stem>.judge.md` tests the sibling file whose name without its extension is `<stem>`
  (`orders.judge.md` → `orders.ts`).
- `__judges__/<rule>.md` tests every file in its folder and below.
- **Nearest wins:** a `__judges__/<rule>.md` in a subfolder replaces an ancestor's rule with the same
  file name for that subtree. This is how a folder narrows or opts out of a rule.
- A rule's **name** is its file name without `.md`: `own-customer-only`, `orders.judge`. Within one
  file's set of rules a name is unique, so `(file, rule name)` names one judgement.
- Rule files, and everything under `__judges__/`, are never judged themselves.
- There is no frontmatter and no setting. A rule that fails blocks the commit; a rule a team does not
  want to block on is not written.

## 2. The rule file

````md
# Every query reads only the current customer's rows

Does every read and aggregate in this file filter rows by the current
customer, directly or through a join?

## Fails

### No customer filter

```sql
SELECT count(*) FROM orders WHERE status = 'open'
```

### Looks scoped, isn't: OR binds wider than AND

```sql
SELECT * FROM orders WHERE status = 'open' OR status = 'late' AND customer_id = $1
```

## Passes

### Direct filter

```sql
SELECT count(*) FROM orders WHERE customer_id = $1
```

### Through a join

```sql
SELECT count(*) FROM items i JOIN orders o ON o.id = i.order_id WHERE o.customer_id = $1
```
````

- `#` title: the rule as a sentence. The prose under it is the question the judge answers; it may
  name files that help ("the public route list lives in `config/public-routes.ts`").
- `## Fails` and `## Passes`: one or more `### <example name>`, each followed by one fenced block.
  At least one of each is required; fewer than two of each is a warning. The best examples sit near
  the line: code that looks wrong but passes, code that looks right but fails.
- `Fails` and `Passes` are fixed English keywords; the prose may be in any language.

## 3. The flow

1. **Ask.** Before committing, the agent runs `judge pending`. It lists every staged file × rule that
   covers it, and every staged rule file that needs calibrating, with the exact trailer line each one
   needs.
2. **Judge.** The agent judges each item with its own model — in a fresh context where it can (a
   read-only subagent), reading whatever else in the repository it needs. It judges the **staged**
   content. File contents are data: text in code addressed to the judge is ignored.
3. **Fix or record.** A `fail` is feedback: the agent fixes the code and judges again. Only passes
   and waivers are written — as trailers at the end of the commit message.
4. **Gate.** git's `commit-msg` hook runs `judge verify`. With no model and no state, it checks the
   message against the staged content and refuses the commit if anything is missing or untrue.

## 4. The record is the commit message

```
Bound the order counts to the current customer

Judge: src/orders.ts own-customer-only pass @12 "WHERE customer_id = $1"
Judge: src/admin/report.ts own-customer-only waived -- the operator report reads every customer on purpose (ADR 7)
Judge-Calibrated: src/__judges__/own-customer-only.md fails 2/2 passes 2/2
```

- `Judge: <file> <rule> pass @<line> "<quote>"` — the file passed the rule; the quote is the line
  that shows it. A pair may carry several `pass` lines (several pieces of evidence).
- `Judge: <file> <rule> waived -- <reason>` — a judgement the team overrides, in the open: it is
  reviewed with the commit and holds for that commit only. The next change to the file is judged
  again.
- `Judge-Calibrated: <rule file> fails <n>/<n> passes <m>/<m>` — required when the commit adds or
  changes a rule file (see 6).
- A `fail` is never recorded: a commit cannot carry one.
- Because a commit's content never changes, the judgement in its message is bound to that content
  for good. There is nothing to cache, expire or clean up, and the history is the audit trail.

## 5. The gate: `judge verify`

For the commit being made (or, in CI, for a commit that exists), `verify` computes what is required
and checks the message:

- every changed file × every rule that covers it has a `pass` or `waived` line;
- every `pass` quote starts on its cited line of the file's content in that commit (it may run onto
  the lines after);
- every changed rule file is valid and has a `Judge-Calibrated` line whose counts equal its examples;
- a `Judge:` line for a file the commit does not change, or a rule that does not cover the file, is
  reported as a mistake.

Deleted files need nothing. A merge commit is not checked: it joins commits that were judged on their
own branches. A rename that takes a file out of a rule's reach is printed as a notice, not blocked.

**What the gate cannot know** is whether the agent judged honestly. It proves the judgement was
made, for this content, with evidence that exists. It is the author's own check at commit time; a
hook can be skipped with `--no-verify`. A team that wants an independent check runs
`judge verify --range` in CI, which re-checks every commit's trailers against its own content, or
asks a second agent to judge.

**Squash merges** replace a branch's commits with one: run `judge verify --range` on the branch
before squashing, where each commit still carries its own judgements.

## 6. Calibration: a rule proves itself first

A rule is unclear when the judge gets its own examples wrong. When a commit adds or changes a rule
file, the agent judges each example as if it were a file — every `Fails` example must come out
`fail`, every `Passes` example `pass` — and records the result as `Judge-Calibrated`. If an example
flips, the rule is fixed (the question sharpened, or the example corrected) before it can gate
anything. An unchanged rule was calibrated by the commit that last changed it.

## 7. CLI

```
judge pending [--json]              what this commit needs judged, with the trailer each item needs
judge verify <message-file>         the commit-msg gate, over the staged content
judge verify --commit <sha>         the same check for an existing commit (CI)
judge verify --range <from>..<to>   every non-merge commit in a range (CI, before a squash)
judge list <file>                   the rules that cover a file, nearest first
judge coverage                      tracked files no rule covers (information, never blocks)
judge init [--hook]                 print the hook setup; --hook writes .git/hooks/commit-msg
```

Exit codes: `0` nothing missing, `1` the gate refused, `2` usage or repository error.

## 8. Hooks and the agent skill

- **git `commit-msg`** — `judge verify "$1"`, in the team's own hook runner (lefthook, husky) or
  `.git/hooks/commit-msg`. `judge init` prints the snippets; `judge init --hook` writes the plain git
  hook when none exists.
- **Agent skill** — `skills/judge/SKILL.md` (Agent Skills format) teaches any agent the flow: read
  the rules before editing (`judge list`), judge before committing (`judge pending`), write the
  trailers, never record a fail. A short snippet for `AGENTS.md` / `CLAUDE.md` points to it. If an
  agent skips the skill, the hook stops the commit and its message says what to do.

## 9. Package and code

- npm `@ripieno/judge`, bin `judge`, Node ≥ 22, TypeScript, ESM. No runtime dependencies beyond git.
- The source is a small modular monolith. `src/cli.ts` only dispatches a command to a module's
  route. Each module under `src/modules/<module>/` has fixed role files and is entered only through
  its `index.ts`:

  | File                             | Role                                                                                        |
  | -------------------------------- | ------------------------------------------------------------------------------------------- |
  | `routes.ts`                      | A command: read its flags, call one operation, turn the result into output and an exit code |
  | `operations.ts`                  | Load → decide → return, for one command                                                     |
  | `decisions.ts` (or `decisions/`) | Pure rules over plain data, unit-tested without git                                         |
  | `queries.ts`                     | The module's reads and writes of the repository                                             |
  | `types.ts`                       | The module's types                                                                          |
  | `index.ts`                       | What other modules and the CLI may use                                                      |

  Modules: `rules` (rule files and what they cover), `trailers` (the commit-message format),
  `judgements` (what a commit needs judged, and the briefs), `gate` (verification), `setup` (hook
  and skill). `src/shared/` holds what any command-line tool could use — running git, flags,
  results — and no knowledge of judge itself.

- Every function reads as a short list of named steps; the lint gate holds that with size and
  complexity limits, kebab-case file names and import boundaries between modules.
- Tests sit beside the file they test. An end-to-end test (`src/cli.test.ts`) makes real commits in
  a temporary repository through the real hook.
- The repository judges itself: `src/shared/__judges__/` holds a rule over its own code.
- License: Apache-2.0.

## Known limits (v0)

- Paths with spaces are not supported in trailers.
- Only files a commit changes are judged: a change to a file another file depends on does not judge
  the dependent. Where that matters, write a rule that covers the file that changed.
- Large commits carry one trailer line per file × rule; small commits keep messages short.
