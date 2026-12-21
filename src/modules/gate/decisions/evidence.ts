const QUOTE_SPAN_LINES = 8;

/** The quote must start on its cited line; it may run onto the lines after. Whitespace is not significant. */
export function quoteProblem(content: string, line: number, quote: string): string | null {
  const lines = content.split(/\r?\n/);

  if (!Number.isInteger(line) || line < 1 || line > lines.length) {
    return `line ${line} does not exist (the file has ${lines.length})`;
  }

  if (squash(quote) === "") return "the quote is empty";

  const citedLine = squash(lines[line - 1] ?? "");
  const span = squash(lines.slice(line - 1, line - 1 + QUOTE_SPAN_LINES).join("\n"));
  const start = span.indexOf(squash(quote));
  const startsOnCitedLine = start >= 0 && start < Math.max(citedLine.length, 1);

  return startsOnCitedLine ? null : `"${quote}" is not at line ${line}`;
}

function squash(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
