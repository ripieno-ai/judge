import { db } from "./db.js";
import type { PaymentEvent } from "./events.js";

export async function onPaymentSucceeded(event: PaymentEvent) {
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
}
