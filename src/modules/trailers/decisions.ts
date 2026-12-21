import type { Score, Trailer, TrailerParse } from "./types.js";

const PASS = /^Judge:\s+(\S+)\s+(\S+)\s+pass\s+@(\d+)\s+(.+)$/;
const WAIVED = /^Judge:\s+(\S+)\s+(\S+)\s+waived\s+--\s+(.+)$/;
const CALIBRATED = /^Judge-Calibrated:\s+(\S+)\s+fails\s+(\d+)\/(\d+)\s+passes\s+(\d+)\/(\d+)\s*$/;
const SCISSORS = /^# -+ >8 -+$/m;

export function readTrailers(message: string): TrailerParse {
  const judgeLines = messageBody(message)
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line.startsWith("Judge:") || line.startsWith("Judge-Calibrated:"));
  const parsed = judgeLines.map((line) => ({ line, trailer: trailerOf(line) }));

  return {
    trailers: parsed.flatMap(({ trailer }) => (trailer === null ? [] : [trailer])),
    unreadable: parsed
      .filter(({ trailer }) => trailer === null)
      .map(({ line }) => `cannot read this line: ${line}`),
  };
}

/** The message as git stores it: no `#` comment lines, nothing below the `commit -v` scissors line. */
export function messageBody(message: string): string {
  const scissors = SCISSORS.exec(message);
  const kept = scissors === null ? message : message.slice(0, scissors.index);

  return kept
    .split(/\r?\n/)
    .filter((line) => !line.startsWith("#"))
    .join("\n");
}

export function passLineTemplate(file: string, rule: string): string {
  return `Judge: ${file} ${rule} pass @<line> "<quote>"`;
}

export function calibrationLine(rulePath: string, fails: number, passes: number): string {
  return `Judge-Calibrated: ${rulePath} fails ${fails}/${fails} passes ${passes}/${passes}`;
}

function trailerOf(line: string): Trailer | null {
  const pass = PASS.exec(line);
  const waived = WAIVED.exec(line);
  const calibrated = CALIBRATED.exec(line);

  if (pass !== null) return passTrailer(pass);

  if (waived !== null)
    return {
      kind: "waived",
      file: at(waived, 1),
      rule: at(waived, 2),
      reason: at(waived, 3).trim(),
    };

  if (calibrated !== null) return calibratedTrailer(calibrated);

  return null;
}

function passTrailer(match: RegExpExecArray): Trailer {
  return {
    kind: "pass",
    file: at(match, 1),
    rule: at(match, 2),
    line: Number(at(match, 3)),
    quote: unquoted(at(match, 4)),
  };
}

function calibratedTrailer(match: RegExpExecArray): Trailer {
  const fails: Score = { right: Number(at(match, 2)), of: Number(at(match, 3)) };
  const passes: Score = { right: Number(at(match, 4)), of: Number(at(match, 5)) };

  return { kind: "calibrated", rulePath: at(match, 1), fails, passes };
}

function unquoted(text: string): string {
  const trimmed = text.trim();
  const isQuoted = trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"');

  return isQuoted ? trimmed.slice(1, -1) : trimmed;
}

function at(match: RegExpExecArray, group: number): string {
  return match[group] ?? "";
}
