export interface Score {
  right: number;
  of: number;
}

export type Trailer =
  | { kind: "pass"; file: string; rule: string; line: number; quote: string }
  | { kind: "waived"; file: string; rule: string; reason: string }
  | { kind: "calibrated"; rulePath: string; fails: Score; passes: Score };

export interface TrailerParse {
  trailers: Trailer[];
  unreadable: string[];
}
