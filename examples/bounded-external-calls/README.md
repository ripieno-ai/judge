# Every outside call has a time limit, every loop of them an end

[`src/__judges__/bounded-external-calls.md`](src/__judges__/bounded-external-calls.md) covers every file under `src/`.

An agent calling an API or a model writes the call that works:

```ts
const response = await fetch(`${baseUrl}/v1/status`); // fails: waits as long as the other side takes
```

In an agent loop, the same habit becomes a loop that ends only when the model says it is done, and the cost has no ceiling.

[`src/status-client.ts`](src/status-client.ts) gives the request a timeout, so the agent's judge passes it and the commit message carries:

```
Judge: src/status-client.ts bounded-external-calls pass @5 "signal: AbortSignal.timeout(STATUS_TIMEOUT_MS),"
```
