import type { ParsedRule } from "../rules/index.js";

/** One file judged against one rule. */
export interface RequiredJudgement {
  file: string;
  rule: string;
  rulePath: string;
}

export interface MoveNotice {
  file: string;
  from: string;
  rules: string[];
}

export interface Requirements {
  judgements: RequiredJudgement[];
  calibrations: string[];
  moves: MoveNotice[];
}

export interface PendingCalibration {
  rulePath: string;
  rule: ParsedRule | null;
}

export interface PendingWork {
  label: string;
  judgements: RequiredJudgement[];
  calibrations: PendingCalibration[];
  unstaged: string[];
}
