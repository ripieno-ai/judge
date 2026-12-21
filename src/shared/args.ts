import { parseArgs, type ParseArgsOptionsConfig } from "node:util";

import { UsageError } from "./usage-error.js";

export function parseFlags<T extends ParseArgsOptionsConfig>(args: string[], options: T) {
  try {
    return parseArgs({ args, options, allowPositionals: true });
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}

export function onlyPositional(args: string[], usage: string): string {
  const [positional] = args;

  if (positional === undefined || positional.startsWith("-") || args.length !== 1) {
    throw new UsageError(`usage: ${usage}`);
  }

  return positional;
}
