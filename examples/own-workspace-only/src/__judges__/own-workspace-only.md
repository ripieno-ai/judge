# A request reaches only its own workspace's data

Does every handler in this file that takes a resource id from the request (a path parameter, a
query string, the body) make sure the resource belongs to the caller's workspace before it reads or
changes it: by loading it with the workspace in the query, or by comparing the loaded resource's
workspace with the caller's? Loading or changing by id alone fails, even when the caller is signed
in and has the right role. A file with no such handler keeps the rule.

## Fails

### Any signed-in user can read any invoice by guessing its id

```ts
router.get("/api/invoices/:id", async (ctx) => {
  const invoice = await invoices.byId(ctx.params.id);

  return { status: 200, body: invoice };
});
```

### Looks protected, isn't: the role is checked, the workspace is not

```ts
router.delete("/api/projects/:id", async (ctx) => {
  if (ctx.session.role !== "admin") throw new Forbidden();
  await projects.delete(ctx.params.id);

  return { status: 204 };
});
```

## Passes

### The workspace is part of the lookup

```ts
router.get("/api/invoices/:id", async (ctx) => {
  const invoice = await invoices.byId(ctx.session.workspaceId, ctx.params.id);
  if (!invoice) throw new NotFound();

  return { status: 200, body: invoice };
});
```

### Looks like a lookup by id alone, isn't: the owner is compared before anything changes

```ts
router.delete("/api/projects/:id", async (ctx) => {
  const project = await projects.byId(ctx.params.id);
  if (project?.workspaceId !== ctx.session.workspaceId) throw new NotFound();
  await projects.delete(project.id);

  return { status: 204 };
});
```
