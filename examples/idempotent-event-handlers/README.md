# An event delivered twice changes nothing the second time

[`src/__judges__/idempotent-event-handlers.md`](src/__judges__/idempotent-event-handlers.md) covers every file under `src/`.

Webhook providers and queues deliver the same event more than once. An agent writing the handler adds to the account on every delivery:

```ts
await db.query("UPDATE accounts SET credits = credits + $1 WHERE id = $2", [
  event.credits,
  event.accountId,
]); // fails
```

Tests send each event once, so they stay green. Checking a processed-events table first is not enough either, if two deliveries arrive at once.

[`src/on-payment-succeeded.ts`](src/on-payment-succeeded.ts) claims the event id in the same transaction as the change, so the agent's judge passes it and the commit message carries:

```
Judge: src/on-payment-succeeded.ts idempotent-event-handlers pass @7 ""INSERT INTO processed_events (id) VALUES ($1) ON CONFLICT DO NOTHING","
```
