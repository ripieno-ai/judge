# Shared code knows nothing about rules, trailers or judgements

`src/shared/` may be imported from every module, so it must stay general: running git, parsing
command-line flags, shaping a command's result, small text helpers. Does this file stay free of
what judge itself is about — rule files and `__judges__/` folders, trailer lines, judgements,
calibration, evidence — so that it would make sense in any other command-line tool?

## Fails

### Knows where rules live

```ts
export function stagedRuleFiles(root: string): string[] {
  return git(root, ["ls-files", "-z"])
    .split("\0")
    .filter((path) => path.includes("__judges__/"));
}
```

### Looks general, but formats a trailer

```ts
export function quoted(file: string, line: number, text: string): string {
  return `Judge: ${file} pass @${line} "${text}"`;
}
```

## Passes

### Runs git and nothing more

```ts
export function trackedFiles(root: string): string[] {
  return git(root, ["ls-files", "-z"]).split("\0").filter(Boolean);
}
```

### Mentions a commit, but only as git's own idea

```ts
export function commitMessage(root: string, rev: string): string {
  return git(root, ["log", "-1", "--format=%B", rev]);
}
```
