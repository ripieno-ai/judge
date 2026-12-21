# An event delivered twice changes nothing the second time

Does every handler in this file for an event that can arrive more than once (a webhook, a queue
message, a retried job) leave things as they were after the first delivery when the same event
comes again: by recording the event id under a unique constraint in the same transaction as the
change, by upserting, or by setting a state rather than adding to it? Adding, inserting or sending
once per delivery fails. A file that handles no such event keeps the rule.

## Fails

### Every delivery adds the credits again

```ts
export async function onPaymentSucceeded(event: PaymentEvent) {
  await db.query("UPDATE accounts SET credits = credits + $1 WHERE id = $2", [
    event.credits,
    event.accountId,
  ]);
}
```

### Looks deduplicated, isn't: two deliveries at once both pass the check

```ts
const seen = await db.query("SELECT 1 FROM processed_events WHERE id = $1", [event.id]);
if (seen.rowCount > 0) return;

await grantCredits(event.accountId, event.credits);
await db.query("INSERT INTO processed_events (id) VALUES ($1)", [event.id]);
```

## Passes

### The event id is claimed in the same transaction as the change

```ts
await db.transaction(async (tx) => {
  const claimed = await tx.query(
    "INSERT INTO processed_events (id) VALUES ($1) ON CONFLICT DO NOTHING",
    [event.id],
  );
  if (claimed.rowCount === 0) return;

  await tx.query("UPDATE accounts SET credits = credits + $1 WHERE id = $2", [
    event.credits,
    event.accountId,
  ]);
});
```

### Looks unguarded, isn't: setting a state twice gives the same state

```ts
await db.query("UPDATE subscriptions SET status = 'active', renews_at = $1 WHERE id = $2", [
  event.renewsAt,
  event.subscriptionId,
]);
```
