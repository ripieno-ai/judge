# A comment says why, never what

Does every comment in this file tell a reader something the code, its names, its tests and its git
history cannot: why a rule exists, how an outside system behaves, why a workaround that looks
removable is not, a contract the signature cannot carry (a unit, a side effect, what it throws), or
a warning? A comment that restates the code, narrates its steps, talks to the reviewer of one
change, or tells the code's history fails, even when it is accurate. A history story that also
holds a lasting reason fails too: the reason stays, the story goes. A TODO with a ticket id is
fine. A file with no comments keeps the rule.

## Fails

### Restates the line below it

```ts
// Increment the retry count
retryCount += 1;
```

### Narrates the steps and reports the fix to the reviewer

```ts
// First load the order, then check its status. This fixes cancelled orders
// still being shipped.
const order = await loadOrder(tx, orderId);
if (order.status === "cancelled") return { kind: "rejected", reason: "order_cancelled" };
```

### History and a note to the reviewer: both belong in the commit message

```ts
// Changed from re-serialising the body to hashing the raw body, as discussed
// in the review.
const signature = hmac(secret, request.rawBody);
```

### A doc comment that only repeats the function's name and types

```ts
/** Loads the customer by its id and returns the customer. */
export async function loadCustomer(db: Db, customerId: string): Promise<Customer> {
```

## Passes

### An outside system's behaviour forces the shape

```ts
// The payment provider may deliver the same event more than once, so
// applying it twice must change nothing.
await applyPaymentEventOnce(tx, event);
```

### A quirk whose removal brings a bug back

```ts
// pnpm does not pass SIGTERM on to the script it runs; signal the whole
// process group or the dev server keeps running.
process.kill(-child.pid, "SIGTERM");
```

### Looks like it restates the number, says where it comes from

```ts
// The API gateway rejects bodies over 5 MB, and the upload envelope adds up
// to 0.4 MB of its own.
const MAX_UPLOAD_BYTES = 4.5 * 1024 * 1024;
```

### A contract the signature cannot carry, and a TODO with a ticket

```ts
/** Returns the delay before the next attempt, in milliseconds. Never throws. */
export const nextRetryDelay = (attempt: number): number => Math.min(2 ** attempt * 250, 30_000);

// TODO(PAY-812): drop the legacy token format once the last client upgrades.
```
