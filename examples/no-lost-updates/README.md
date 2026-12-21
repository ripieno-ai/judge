# Two requests at once never lose an update

[`src/__judges__/no-lost-updates.md`](src/__judges__/no-lost-updates.md) covers every file under `src/`.

Asked to subtract from a balance, an agent reads the row, subtracts in code and writes the result back. A single-threaded test cannot see the problem:

```ts
const { rows } = await db.query("SELECT balance FROM wallets WHERE id = $1", [walletId]);
await db.query("UPDATE wallets SET balance = $1 WHERE id = $2", [
  rows[0].balance - amount,
  walletId,
]); // fails
```

Two requests at the same moment both read the old balance, and one spend disappears. Wrapping it in a transaction does not help without a lock.

[`src/wallet.ts`](src/wallet.ts) decides and writes in one statement, so the agent's judge passes it and the commit message carries:

```
Judge: src/wallet.ts no-lost-updates pass @6 ""UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1","
```
