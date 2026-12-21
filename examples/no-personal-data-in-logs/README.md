# Logs carry ids and outcomes, never what people wrote

[`src/__judges__/no-personal-data-in-logs.md`](src/__judges__/no-personal-data-in-logs.md) covers every file under `src/`.

Debugging a failure, an agent logs everything it has at hand:

```ts
logger.error("ask failed", { prompt, error }); // fails: the user's prompt is now in the log store
```

A secret scanner catches tokens, not meaning: a prompt, an email address or a whole request body passes it.

[`src/ask.ts`](src/ask.ts) logs the conversation id and the error's name, so the agent's judge passes it and the commit message carries:

```
Judge: src/ask.ts no-personal-data-in-logs pass @8 "logger.error("ask failed", { conversationId, error: (error as Error).name });"
```
