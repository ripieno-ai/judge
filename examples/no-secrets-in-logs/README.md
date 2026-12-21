# Logs never contain a password, token or card number

[`src/__judges__/no-secrets-in-logs.md`](src/__judges__/no-secrets-in-logs.md) covers every file
under `src/`.

A linter can flag the word `password` in a log call. It cannot see that `req.body` holds one:

```ts
logger.debug("signup request", req.body); // fails: the body carries the password
```

[`src/login.ts`](src/login.ts) logs who tried to sign in, never with what, so the agent's judge
passes it and the commit message carries:

```
Judge: src/login.ts no-secrets-in-logs pass @8 "{ userId: user?.id, succeeded }"
```
