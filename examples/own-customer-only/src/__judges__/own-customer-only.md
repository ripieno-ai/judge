# Every query reads only the current customer's rows

This app serves many customers from one database, and every table carries a `customer_id`. Does
every query in this file filter by the current customer's `customer_id`, directly or through a
join? A query without that filter shows one customer another customer's data. A file with no query
keeps the rule.

## Fails

### No customer filter

```ts
db.query("SELECT * FROM invoices WHERE status = 'unpaid'");
```

### Looks filtered, isn't: OR lets every customer's late invoices through

```ts
db.query("SELECT * FROM invoices WHERE status = 'late' OR status = 'unpaid' AND customer_id = $1", [
  customerId,
]);
```

## Passes

### Filtered by customer

```ts
db.query("SELECT * FROM invoices WHERE customer_id = $1 AND status = 'unpaid'", [customerId]);
```

### The table has no customer_id; the join filters it

```ts
db.query(
  "SELECT l.* FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id WHERE i.customer_id = $1",
  [customerId],
);
```
