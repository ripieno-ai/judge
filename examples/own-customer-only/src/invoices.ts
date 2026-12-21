import { db } from "./db.js";

export function unpaidInvoices(customerId: string) {
  return db.query("SELECT * FROM invoices WHERE customer_id = $1 AND status = 'unpaid'", [
    customerId,
  ]);
}
