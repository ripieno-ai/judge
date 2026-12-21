# A missing setting stops the app; it is never covered with a default

[`src/__judges__/no-config-fallbacks.md`](src/__judges__/no-config-fallbacks.md) covers every file
under `src/`.

An agent that hits an unset variable on its own machine tends to give it a value that works there:

```ts
const apiUrl = process.env.API_URL ?? "http://localhost:3000"; // fails
```

It runs locally and in every test. In production, where someone forgot to set `API_URL`, it quietly
calls the wrong host instead of refusing to start. A default that is right everywhere, such as a
page size, is fine.

[`src/config.ts`](src/config.ts) stops when a required setting is missing, so the agent's judge
passes it and the commit message carries:

```
Judge: src/config.ts no-config-fallbacks pass @3 "if (!value) throw new Error("
```
