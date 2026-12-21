import type { Snapshot } from "../../shared/git.js";
import { isRuleFile, parseRule } from "./decisions/index.js";
import type { ParsedRule } from "./types.js";

export function rulePathsIn(snapshot: Snapshot): string[] {
  return snapshot.files.filter(isRuleFile);
}

export function ruleIn(snapshot: Snapshot, rulePath: string): ParsedRule | null {
  const text = snapshot.read(rulePath);

  return text === null ? null : parseRule(rulePath, text);
}
