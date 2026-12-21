# An error is handled or passed on, never silenced

Does every `catch` in this file either pass the error on (rethrow it, return a failure the caller
has to look at) or handle a case it names? A `catch` that swallows the error and carries on as if
the call had worked fails: returning an empty list, a default or `null`, or only logging it. A file
with no `try`/`catch` or `.catch` keeps the rule.

## Fails

### Swallowed into an empty list

```ts
try {
  return await api.listInvoices(customerId);
} catch {
  return [];
}
```

### Looks handled, isn't: logged, then carries on as if it worked

```ts
try {
  await payments.charge(order);
} catch (error) {
  logger.error("charge failed", error);
}
await orders.markPaid(order.id);
```

## Passes

### Passed on with context

```ts
try {
  return await api.listInvoices(customerId);
} catch (error) {
  throw new Error(`could not list invoices for ${customerId}`, { cause: error });
}
```

### Looks swallowed, isn't: one named case is the answer, the rest is passed on

```ts
try {
  return { kind: "found", user: await users.get(id) };
} catch (error) {
  if (error instanceof NotFoundError) return { kind: "missing" };
  throw error;
}
```
