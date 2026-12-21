# Two requests at once never lose an update

Does every change in this file that reads a stored value, decides or computes in code, and writes
the result back do it atomically: in one statement (`SET balance = balance - $1`), under a row lock
(`SELECT … FOR UPDATE`) inside a transaction, or with a version check on the write? A read followed
by a write of a value computed from it, with none of these, fails: two requests at the same moment
both read the old value, and one update is lost. A file that writes nothing it has read keeps the
rule.

## Fails

### Read, subtract in code, write back

```ts
const { rows } = await db.query("SELECT balance FROM wallets WHERE id = $1", [walletId]);
await db.query("UPDATE wallets SET balance = $1 WHERE id = $2", [
  rows[0].balance - amount,
  walletId,
]);
```

### Looks safe, isn't: a transaction without a lock still lets both requests read the same balance

```ts
await db.transaction(async (tx) => {
  const wallet = await tx.one("SELECT balance FROM wallets WHERE id = $1", [walletId]);
  if (wallet.balance < amount) throw new InsufficientFunds();
  await tx.query("UPDATE wallets SET balance = $1 WHERE id = $2", [
    wallet.balance - amount,
    walletId,
  ]);
});
```

## Passes

### One statement decides and writes

```ts
const { rowCount } = await db.query(
  "UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1",
  [amount, walletId],
);
if (rowCount === 0) throw new InsufficientFunds();
```

### Looks like a read-then-write, isn't racy: the row is locked until the transaction ends

```ts
await db.transaction(async (tx) => {
  const wallet = await tx.one("SELECT balance FROM wallets WHERE id = $1 FOR UPDATE", [walletId]);
  if (wallet.balance < amount) throw new InsufficientFunds();
  await tx.query("UPDATE wallets SET balance = $1 WHERE id = $2", [
    wallet.balance - amount,
    walletId,
  ]);
});
```
