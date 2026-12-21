import { execFileSync } from "node:child_process";

export type ChangeStatus = "added" | "modified" | "renamed" | "deleted";

export interface Change {
  status: ChangeStatus;
  path: string;
  from?: string;
}

/** One version of the repository: the index of a commit being made, or a commit that exists. */
export interface Snapshot {
  label: string;
  isMerge: boolean;
  changes: Change[];
  files: string[];
  read: (path: string) => string | null;
}

export class GitError extends Error {}

export function repositoryRoot(cwd: string): string {
  return git(cwd, ["rev-parse", "--show-toplevel"]).trim();
}

export function stagedSnapshot(root: string): Snapshot {
  const base = hasCommits(root) ? [] : [emptyTree(root)];
  const nameStatus = git(root, ["diff", "--cached", "--name-status", "-M", "-z", ...base]);

  return {
    label: "the staged changes",
    isMerge: tryGit(root, ["rev-parse", "--verify", "--quiet", "MERGE_HEAD"]) !== null,
    changes: parseNameStatus(nameStatus),
    files: splitNul(git(root, ["ls-files", "-z"])),
    read: (path) => tryGit(root, ["show", `:${path}`]),
  };
}

export function commitSnapshot(root: string, rev: string): Snapshot {
  const sha = git(root, ["rev-parse", "--verify", `${rev}^{commit}`]).trim();
  const parents = git(root, ["rev-list", "--parents", "-n", "1", sha]).trim().split(" ").slice(1);
  const nameStatus = git(root, [
    "diff-tree",
    "--root",
    "--no-commit-id",
    "-r",
    "-M",
    "--name-status",
    "-z",
    sha,
  ]);

  return {
    label: `commit ${sha.slice(0, 12)}`,
    isMerge: parents.length > 1,
    changes: parseNameStatus(nameStatus),
    files: splitNul(git(root, ["ls-tree", "-r", "--name-only", "-z", sha])),
    read: (path) => tryGit(root, ["show", `${sha}:${path}`]),
  };
}

export function commitMessage(root: string, rev: string): string {
  return git(root, ["log", "-1", "--format=%B", rev]);
}

export function commitsInRange(root: string, range: string): string[] {
  return git(root, ["rev-list", "--reverse", range]).split("\n").filter(Boolean);
}

export function unstagedFiles(root: string): string[] {
  return splitNul(git(root, ["diff", "--name-only", "-z"]));
}

export function hooksDirectory(root: string): string {
  return git(root, ["rev-parse", "--path-format=absolute", "--git-path", "hooks"]).trim();
}

function parseNameStatus(output: string): Change[] {
  const fields = splitNul(output);
  const changes: Change[] = [];
  let index = 0;

  while (index < fields.length) {
    const code = fields[index] ?? "";
    const paths = code.startsWith("R") || code.startsWith("C") ? 2 : 1;
    const named = fields.slice(index + 1, index + 1 + paths);

    changes.push(changeOf(code, named));
    index += 1 + paths;
  }

  return changes;
}

function changeOf(code: string, paths: string[]): Change {
  const [first = "", second = ""] = paths;

  if (code.startsWith("R")) return { status: "renamed", path: second, from: first };

  if (code.startsWith("C")) return { status: "added", path: second };

  if (code.startsWith("A")) return { status: "added", path: first };

  if (code.startsWith("D")) return { status: "deleted", path: first };

  return { status: "modified", path: first };
}

function hasCommits(root: string): boolean {
  return tryGit(root, ["rev-parse", "--verify", "--quiet", "HEAD"]) !== null;
}

function emptyTree(root: string): string {
  return git(root, ["hash-object", "-t", "tree", "/dev/null"]).trim();
}

function splitNul(output: string): string[] {
  return output.split("\0").filter(Boolean);
}

function git(cwd: string, args: string[]): string {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    const stderr = (error as { stderr?: unknown }).stderr;
    const message =
      typeof stderr === "string" && stderr.trim() !== ""
        ? stderr.trim()
        : `git ${args.join(" ")} failed`;

    throw new GitError(message);
  }
}

function tryGit(cwd: string, args: string[]): string | null {
  try {
    return git(cwd, args);
  } catch {
    return null;
  }
}
