# Examples

Three things coding agents keep doing however often you tell them not to. Each one makes the work
look done when it is not: the tests are green, a linter sees valid code, and only reading shows the
problem. Each folder is a tiny project: a rule in `src/__judges__/`, and a file it covers.

| Example                                          | The rule                                                            | What the agent writes                                            |
| ------------------------------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------- |
| [no-silenced-errors](no-silenced-errors)         | An error is handled or passed on, never silenced                    | `catch { return []; }`                                           |
| [no-config-fallbacks](no-config-fallbacks)       | A missing setting stops the app; it is never covered with a default | `process.env.API_URL ?? "http://localhost:3000"`                 |
| [no-mocking-the-subject](no-mocking-the-subject) | A test never mocks the code it is testing                           | `vi.mock("./cart.js", () => ({ cartTotalInCents: () => 3998 }))` |

## Try one

From a clone of this repository:

```bash
npx @ripieno/judge list examples/no-silenced-errors/src/invoices.ts
npx @ripieno/judge brief examples/no-silenced-errors/src/invoices.ts no-silenced-errors
```

`judge list` prints the rule over the file. `judge brief` prints the task an agent hands to a
judge: the file to read, the whole rule, and the line to write into the commit message on a pass.
Give that brief to any coding agent and it will judge the file.

## Write your own

Start from the thing you keep reminding your agent about. Copy a rule file next to your code,
change the title and the question, and replace the examples with code from your own codebase. The
examples matter most: give each side at least two, and make one of them the near miss — code that
looks right but fails, or looks wrong but passes. Say what a file with nothing to check gets ("a
file with no `try`/`catch` keeps the rule"), or the judge cannot decide.
