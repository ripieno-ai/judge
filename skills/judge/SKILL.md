---
name: judge
description: Judge the written rules (judge tests) over the files you change, and record the judgements in the commit message, before every commit in a repository that has `__judges__/` folders or `*.judge.md` files. Use before every `git commit`, and when a commit is refused by `judge verify`.
---

# judge

This repository keeps rules that only reading can decide — `__judges__/<rule>.md` covers a folder
and everything below it; `<name>.judge.md` covers one sibling file. A git hook refuses a commit
unless its message carries a judgement for every changed file × every rule over it.

## Before you commit

1. Stage your changes, then run `judge pending`. It lists every judgement the commit needs.
2. Judge each item **in a fresh context** — a read-only subagent if you can start one. Give it the
   output of `judge brief <file> <rule>` (or `judge brief --calibrate <rule file>`) as its whole
   task. If you cannot start a subagent, judge it yourself from that brief, setting aside what you
   meant the code to do.
3. On **fail** or **undecided**: fix the code (or the rule, if the rule is what is wrong) and
   judge again. Never record a fail.
4. On **pass**: put the trailer line the judge gave you at the end of the commit message, after a
   blank line:

   ```
   Spread retries past the rate limit

   Judge: src/retry.ts comments-say-why pass @5 "The provider's rate limit resets every second"
   ```

   The quote must start on the cited line of the staged file. The hook checks it.

5. **Calibration**: when you add or change a rule file, judge its examples without their labels
   (`judge brief --calibrate <rule file>`), compare with the labels yourself, and add
   `Judge-Calibrated: <rule file> fails <n>/<n> passes <m>/<m>` only if every example came out as
   labelled. If one flipped, sharpen the rule first.
6. **Waivers** are the person's call, not yours: write
   `Judge: <file> <rule> waived -- <reason>` only when the user asked for that exception.

If the hook refuses the commit, read its message: it names each missing or untrue line and how to
fix it. Do not bypass it with `--no-verify`.

## Writing a rule

````md
# The rule, as one sentence

The question the judge answers, and any file that helps decide it.

## Fails

### Code that breaks the rule

```ts
...
```

### Code that looks right but breaks it

```ts
...
```

## Passes

### Code that keeps the rule

```ts
...
```

### Code that looks wrong but keeps it

```ts
...
```
````

Give each side at least two examples, one of them a near miss, and say what a file with nothing to
check gets ("a file with no comments keeps the rule"). A rule a linter, type check or unit test
could decide belongs there, not here.
