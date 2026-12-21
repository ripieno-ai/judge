# A comment says why, never what

[`src/__judges__/comments-say-why.md`](src/__judges__/comments-say-why.md) covers every file under
`src/`.

Coding agents comment heavily, and the same kinds come back in every diff: a comment that repeats
the line below it, a narration of each step, a note to the reviewer, the story of how the code used
to be:

```ts
// First load the order, then check its status. This fixes cancelled orders
// still being shipped.
const order = await loadOrder(tx, orderId); // fails
```

Each reads well in the diff that adds it. Six months later it repeats the code or describes a past
nobody needs, and agents copy the habit from the code they read. A comment that says _why_ is
different: the outside system that behaves oddly, the workaround that looks removable and is not,
the number whose origin is not obvious. No linter or unit test can tell the two apart.

[`src/retry.ts`](src/retry.ts) has two comments, a contract and a reason, so the agent's judge
passes it and the commit message carries:

```
Judge: src/retry.ts comments-say-why pass @5 "The provider's rate limit resets every second"
```
