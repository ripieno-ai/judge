# A request reaches only its own workspace's data

[`src/__judges__/own-workspace-only.md`](src/__judges__/own-workspace-only.md) covers every file under `src/`.

An agent adding an endpoint loads the resource by the id in the URL. The user is signed in, the role is checked, and the tests pass:

```ts
const invoice = await invoices.byId(ctx.params.id); // fails: any signed-in user can read any invoice
```

Every test uses the test user's own invoice, so none of them asks for someone else's.

[`src/invoice-routes.ts`](src/invoice-routes.ts) puts the caller's workspace in the lookup, so the agent's judge passes it and the commit message carries:

```
Judge: src/invoice-routes.ts own-workspace-only pass @7 "const invoice = await invoices.byId(ctx.session.workspaceId, ctx.params.id);"
```
