# An error is handled or passed on, never silenced

[`src/__judges__/no-silenced-errors.md`](src/__judges__/no-silenced-errors.md) covers every file
under `src/`.

Asked to make a failing call stop failing, an agent often wraps it and moves on. The tests turn
green and the bug stays:

```ts
try {
  return await api.listInvoices(customerId);
} catch {
  return []; // fails: the caller cannot tell "no invoices" from "the call failed"
}
```

Logging the error first does not change that, if the code then carries on as if the call worked.

[`src/invoices.ts`](src/invoices.ts) passes the error on with context, so the agent's judge passes it
and the commit message carries:

```
Judge: src/invoices.ts no-silenced-errors pass @7 "throw new Error("
```
