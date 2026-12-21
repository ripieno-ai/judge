export interface Example {
  name: string;
  language: string;
  code: string;
}

export interface Rule {
  path: string;
  title: string;
  question: string;
  fails: Example[];
  passes: Example[];
  warnings: string[];
}

export type ParsedRule =
  { kind: "rule"; rule: Rule } | { kind: "invalid"; path: string; problems: string[] };

export interface RuleCoverage {
  covered: string[];
  uncovered: string[];
}
