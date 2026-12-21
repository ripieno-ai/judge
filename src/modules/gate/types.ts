import type { Requirements } from "../judgements/index.js";
import type { ParsedRule } from "../rules/index.js";
import type { Trailer } from "../trailers/index.js";

export interface Refusal {
  where: string;
  problem: string;
  fix?: string;
}

export interface Verification {
  /** Every reason the commit may not land; none lets it through. */
  refusals: Refusal[];
  notices: string[];
}

export interface CommitUnderCheck {
  requirements: Requirements;
  trailers: readonly Trailer[];
  unreadableLines: readonly string[];
  contentOf: (path: string) => string | null;
  ruleAt: (rulePath: string) => ParsedRule | null;
}

export interface CheckedCommit {
  label: string;
  verification: Verification;
}
