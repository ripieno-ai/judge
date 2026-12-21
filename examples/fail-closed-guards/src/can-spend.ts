import { budgets } from "./budgets.js";

export async function canSpend(workspaceId: string, costInCents: number) {
  const budget = await budgets.find(workspaceId);
  if (!budget) return { allowed: false, reason: "no_budget" } as const;
  if (budget.kind === "unlimited") return { allowed: true } as const;

  return { allowed: budget.spentInCents + costInCents <= budget.limitInCents } as const;
}
