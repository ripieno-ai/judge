# Contributing

```bash
pnpm install
pnpm typecheck && pnpm lint && pnpm test
```

`pnpm test` builds first: the end-to-end test makes real commits in a temporary repository through
the real hook, using `dist/cli.js`.

## How the code is laid out

`src/cli.ts` only dispatches a command to a module's route. Each module under `src/modules/<module>/`
has fixed role files and is entered only through its `index.ts`:

| File                             | Role                                                                                          |
| -------------------------------- | --------------------------------------------------------------------------------------------- |
| `routes.ts`                      | One command: read its flags, call one operation, turn the result into output and an exit code |
| `operations.ts`                  | Load → decide → return, for one command                                                       |
| `decisions.ts` (or `decisions/`) | Pure rules over plain data, unit-tested without git                                           |
| `queries.ts`                     | The module's reads and writes of the repository                                               |
| `types.ts`                       | The module's types                                                                            |
| `index.ts`                       | What other modules and the CLI may use                                                        |

| Module       | Owns                                          |
| ------------ | --------------------------------------------- |
| `rules`      | rule files, their format, and what they cover |
| `trailers`   | the commit-message format                     |
| `judgements` | what a commit needs judged, and the briefs    |
| `gate`       | `judge verify`                                |
| `setup`      | the hook and the agent skill                  |

`src/shared/` holds what any command-line tool could use (running git, flags, results) and nothing
about judge itself. The repository judges itself on that: `src/shared/__judges__/` holds the rule,
so a change there needs a judgement in its commit message. Install the hook once with
`node dist/cli.js init --hook`.

## Conventions

- Every function reads as a short list of named steps; lint holds size and complexity limits,
  kebab-case file names and the import boundaries between modules.
- Tests sit beside the file they test.
- A comment says why, never what.
- No runtime dependencies beyond git and Node ≥ 22.
