import { db } from "./db.js";
import { InsufficientFunds } from "./errors.js";

export async function spend(walletId: string, amountInCents: number) {
  const { rowCount } = await db.query(
    "UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1",
    [amountInCents, walletId],
  );
  if (rowCount === 0) throw new InsufficientFunds(walletId);
}
