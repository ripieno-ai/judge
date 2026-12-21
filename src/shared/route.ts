export interface CliRequest {
  args: string[];
  cwd: string;
}

export interface RouteResult {
  stdout: string;
  stderr: string;
  exitCode: ExitCode;
}

export type Route = (request: CliRequest) => RouteResult;

export const EXIT = { passed: 0, refused: 1, usage: 2 } as const;

type ExitCode = (typeof EXIT)[keyof typeof EXIT];

export function printed(stdout: string): RouteResult {
  return { stdout, stderr: "", exitCode: EXIT.passed };
}

export function gated(report: string, refused: boolean): RouteResult {
  return { stdout: "", stderr: report, exitCode: refused ? EXIT.refused : EXIT.passed };
}
