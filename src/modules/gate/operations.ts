import {
  commitMessage,
  commitsInRange,
  commitSnapshot,
  stagedSnapshot,
  type Snapshot,
} from "../../shared/git.js";
import { requirementsFor } from "../judgements/index.js";
import { ruleIn, rulePathsIn } from "../rules/index.js";
import { readTrailers } from "../trailers/index.js";
import { verifyCommit } from "./decisions/index.js";
import type { CheckedCommit } from "./types.js";

export function checkStaged(root: string, message: string): CheckedCommit[] {
  return [checkSnapshot(stagedSnapshot(root), message)];
}

export function checkCommits(root: string, revs: readonly string[]): CheckedCommit[] {
  return revs.map((rev) => checkSnapshot(commitSnapshot(root, rev), commitMessage(root, rev)));
}

export function checkRange(root: string, range: string): CheckedCommit[] {
  return checkCommits(root, commitsInRange(root, range));
}

/** A merge joins commits that were judged on their own branches, so it needs nothing of its own. */
function checkSnapshot(snapshot: Snapshot, message: string): CheckedCommit {
  if (snapshot.isMerge)
    return { label: snapshot.label, verification: { refusals: [], notices: [] } };

  const trailers = readTrailers(message);
  const requirements = requirementsFor(snapshot.changes, rulePathsIn(snapshot));
  const verification = verifyCommit({
    requirements,
    trailers: trailers.trailers,
    unreadableLines: trailers.unreadable,
    contentOf: snapshot.read,
    ruleAt: (rulePath) => ruleIn(snapshot, rulePath),
  });

  return { label: snapshot.label, verification };
}
