# A guard that cannot decide says no

[`src/__judges__/fail-closed-guards.md`](src/__judges__/fail-closed-guards.md) covers every file under `src/`.

An agent writing a permission or budget check makes it work for the case in front of it. When the lookup fails or finds nothing, it lets the action through, and every test still passes, because the tests never take the service down:

```ts
try {
  return await acl.check(user.id, projectId);
} catch {
  return true; // fails: the permission service is down, so everyone gets in
}
```

The moment a check cannot measure is the moment it exists for.

[`src/can-spend.ts`](src/can-spend.ts) refuses when no budget is on record, so the agent's judge passes it and the commit message carries:

```
Judge: src/can-spend.ts fail-closed-guards pass @5 "if (!budget) return { allowed: false, reason: "no_budget" } as const;"
```
