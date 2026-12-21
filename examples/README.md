# Examples

Three rules most teams already hold, and that no linter can check for you. Each folder is a tiny
project: a rule in `src/__judges__/`, and a file it covers.

| Example                                  | The rule                                                 | What breaking it looks like                                       |
| ---------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------- |
| [no-secrets-in-logs](no-secrets-in-logs) | Logs never contain a password, token or card number      | `logger.debug("signup request", req.body)`                        |
| [money-in-cents](money-in-cents)         | Money is counted in whole cents, never in floating point | `Math.round(price * quantity * 100) / 100`                        |
| [own-customer-only](own-customer-only)   | Every query reads only the current customer's rows       | `WHERE status = 'late' OR status = 'unpaid' AND customer_id = $1` |

The second column is the whole rule; the third is the kind of code it exists for: it looks fine at a
glance, a linter passes it, and it is wrong.

## Try one

From a clone of this repository:

```bash
npx @ripieno/judge list examples/money-in-cents/src/cart.ts
npx @ripieno/judge brief examples/money-in-cents/src/cart.ts money-in-cents
```

`judge list` prints the rule over the file. `judge brief` prints the task an agent hands to a
judge: the file to read, the whole rule, and the line to write into the commit message on a pass.
Give that brief to any coding agent and it will judge the file.

## Write your own

Copy a rule file next to your code, change the title and the question, and replace the examples
with code from your own codebase. The examples matter most: give each side at least two, and make
one of them the near miss — code that looks right but fails, or looks wrong but passes. Say what a
file with nothing to check gets ("a file that logs nothing keeps the rule"), or the judge cannot
decide.
