import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { hooksDirectory } from "../../shared/git.js";

export type HookWrite = { kind: "written"; path: string } | { kind: "exists"; path: string };

export function writeCommitMsgHook(root: string, script: string): HookWrite {
  const hooks = hooksDirectory(root);
  const path = join(hooks, "commit-msg");

  if (existsSync(path)) return { kind: "exists", path };

  mkdirSync(hooks, { recursive: true });
  writeFileSync(path, script);
  chmodSync(path, 0o755);

  return { kind: "written", path };
}

/** The skill ships beside `dist/` in the package, so it is found from this file, not the cwd. */
export function bundledSkill(): string {
  return readFileSync(new URL("../../../skills/judge/SKILL.md", import.meta.url), "utf8");
}
