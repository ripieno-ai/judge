import { posix } from "node:path";

const JUDGES_DIR = "__judges__";
const SIBLING_SUFFIX = ".judge.md";

/** Rule files and whatever else sits under `__judges__/`: never judged themselves. */
export function belongsToJudge(path: string): boolean {
  return path.split("/").includes(JUDGES_DIR) || path.endsWith(SIBLING_SUFFIX);
}

export function isRuleFile(path: string): boolean {
  if (path.endsWith(SIBLING_SUFFIX)) return true;

  return posix.basename(posix.dirname(path)) === JUDGES_DIR && path.endsWith(".md");
}

/** A rule's name is its file name without `.md`: `scoped-to-tenant`, `orders.judge`. */
export function ruleName(rulePath: string): string {
  return posix.basename(rulePath).replace(/\.md$/, "");
}

/** The rules over a file, nearest first: its sibling rule, then folder rules from its own folder up. */
export function rulesCovering(file: string, rulePaths: readonly string[]): string[] {
  if (belongsToJudge(file)) return [];

  const siblingRule = siblingRuleOf(file);
  const sibling = rulePaths.includes(siblingRule) ? [siblingRule] : [];

  return [...sibling, ...folderRulesCovering(file, rulePaths)];
}

/** Rule names a moved file leaves behind; a rule overridden at the new place still counts as kept. */
export function rulesLostByMove(from: string, to: string, rulePaths: readonly string[]): string[] {
  const keptNames = new Set(rulesCovering(to, rulePaths).map(ruleName));
  const namesBefore = rulesCovering(from, rulePaths).map(ruleName);

  return namesBefore.filter((name) => !keptNames.has(name));
}

function siblingRuleOf(file: string): string {
  const base = posix.basename(file);
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;

  return posix.join(posix.dirname(file), `${stem}${SIBLING_SUFFIX}`);
}

function folderRulesCovering(file: string, rulePaths: readonly string[]): string[] {
  const rulesByFolder = folderRulesByFolder(rulePaths);
  const nearestFirst = ancestorFolders(file).flatMap((folder) => rulesByFolder.get(folder) ?? []);
  const seenNames = new Set<string>();

  return nearestFirst.filter((rulePath) => {
    const name = ruleName(rulePath);
    const isShadowed = seenNames.has(name);

    seenNames.add(name);

    return !isShadowed;
  });
}

function folderRulesByFolder(rulePaths: readonly string[]): Map<string, string[]> {
  const rulesByFolder = new Map<string, string[]>();
  const folderRules = rulePaths.filter(
    (path) => !path.endsWith(SIBLING_SUFFIX) && isRuleFile(path),
  );

  for (const rulePath of [...folderRules].sort()) {
    const folder = posix.dirname(posix.dirname(rulePath));

    rulesByFolder.set(folder, [...(rulesByFolder.get(folder) ?? []), rulePath]);
  }

  return rulesByFolder;
}

function ancestorFolders(file: string): string[] {
  const folders = [posix.dirname(file)];

  while (folders.at(-1) !== ".") {
    folders.push(posix.dirname(folders.at(-1) ?? "."));
  }

  return folders;
}
