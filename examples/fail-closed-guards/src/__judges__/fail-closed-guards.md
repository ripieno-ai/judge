# A guard that cannot decide says no

Does every check in this file that allows or denies an action (a permission, a quota, a budget, a
feature gate) deny it when it cannot decide: when the lookup finds nothing, throws, or times out?
Letting the error propagate is fine, because the action does not happen. A guard that allows on an
error or on a missing value fails. A file with no such check keeps the rule.

## Fails

### Allows when the permission service is down

```ts
export async function canAccess(user: User, projectId: string) {
  try {
    return await acl.check(user.id, projectId);
  } catch {
    return true;
  }
}
```

### Looks like a limit, isn't: no budget on record means unlimited

```ts
const budget = await budgets.find(workspaceId);
if (!budget) return { allowed: true };

return { allowed: budget.spentInCents + costInCents <= budget.limitInCents };
```

## Passes

### The error propagates, so nothing is allowed

```ts
export async function canAccess(user: User, projectId: string) {
  return acl.check(user.id, projectId);
}
```

### Looks like it allows by default, isn't: unlimited is a plan someone chose

```ts
const budget = await budgets.find(workspaceId);
if (!budget) return { allowed: false, reason: "no_budget" };
if (budget.kind === "unlimited") return { allowed: true };

return { allowed: budget.spentInCents + costInCents <= budget.limitInCents };
```
