# Every query reads only the current customer's rows

[`src/__judges__/own-customer-only.md`](src/__judges__/own-customer-only.md) covers every file under
`src/`. Many customers share one database, so a query without the customer filter shows one
customer another customer's invoices.

The filter can be there and still not work, because `AND` binds tighter than `OR`:

```ts
// fails: every customer's late invoices come back
db.query("SELECT * FROM invoices WHERE status = 'late' OR status = 'unpaid' AND customer_id = $1", [
  customerId,
]);
```

[`src/invoices.ts`](src/invoices.ts) filters by `customer_id` first, so the agent's judge passes it
and the commit message carries:

```
Judge: src/invoices.ts own-customer-only pass @4 "WHERE customer_id = $1"
```

A folder can replace a rule for itself: an `src/admin/__judges__/own-customer-only.md` would apply
to `src/admin/` instead of this one, for an operator screen that must see every customer.
