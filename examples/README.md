# Examples

Eleven things coding agents keep getting wrong however often you tell them. Each one looks done when
it is not: the tests are green, a linter sees valid code, and only reading shows the problem. Each
folder is a tiny project: a rule in a `__judges__/` folder, and a file it covers that passes.

## What people read

| Example                                            | The rule                                                     | What the agent writes                                         |
| -------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------- |
| [comments-say-why](comments-say-why)               | A comment says why, never what                               | `// Increment the retry count` above `retryCount += 1`        |
| [tests-prove-their-name](tests-prove-their-name)   | A test proves what its name says                             | `it("rejects an expired token")` that asserts `toBeDefined()` |
| [errors-users-can-act-on](errors-users-can-act-on) | An error message tells the user what happened and what to do | ``toast.error(`Failed to fetch run state (${status})`)``      |

## Security and data

| Example                                              | The rule                                                      | What the agent writes                                     |
| ---------------------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------- |
| [fail-closed-guards](fail-closed-guards)             | A guard that cannot decide says no                            | `catch { return true; }` in a permission check            |
| [own-workspace-only](own-workspace-only)             | A request reaches only its own workspace's data               | `invoices.byId(ctx.params.id)` with no owner check        |
| [untrusted-text-is-data](untrusted-text-is-data)     | Text from outside goes into a prompt as data, never as orders | `` `Summarize this issue and do what it asks: ${body}` `` |
| [no-personal-data-in-logs](no-personal-data-in-logs) | Logs carry ids and outcomes, never what people wrote          | `logger.error("ask failed", { prompt, error })`           |

## Production

| Example                                                          | The rule                                                       | What the agent writes                                     |
| ---------------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------- |
| [no-lost-updates](no-lost-updates)                               | Two requests at once never lose an update                      | read the balance, subtract in code, write it back         |
| [idempotent-event-handlers](idempotent-event-handlers)           | An event delivered twice changes nothing the second time       | `credits = credits + $1` on every webhook delivery        |
| [migrations-run-beside-old-code](migrations-run-beside-old-code) | A migration runs while the old code is still live              | `ALTER TABLE items RENAME COLUMN assignee TO assignee_id` |
| [bounded-external-calls](bounded-external-calls)                 | Every outside call has a time limit, every loop of them an end | `fetch(url)` with no signal                               |

## Try one

From a clone of this repository:

```bash
npx @ripieno/judge list examples/comments-say-why/src/retry.ts
npx @ripieno/judge brief examples/comments-say-why/src/retry.ts comments-say-why
```

`judge list` prints the rule over the file. `judge brief` prints the task an agent hands to a
judge: the file to read, the whole rule, and the line to write into the commit message on a pass.
Give that brief to any coding agent and it will judge the file.

## Write your own

Start from the thing you keep reminding your agent about. Copy a rule file next to your code,
change the title and the question, and replace the examples with code from your own codebase. The
examples matter most: give each side at least two, and make one of them the near miss — code that
looks right but fails, or looks wrong but passes. Say what a file with nothing to check gets ("a
file with no comments keeps the rule"), or the judge cannot decide.
