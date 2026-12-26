// A Dholera final plot's original survey numbers, each looked up in the
// village's rural rows with the location step's logic (match, para 22 pick,
// agri + NA pairing) and turned into current rates for valueDholeraFP.
import type { Line } from "./types.ts";
import type { RateResult } from "./rates.ts";
import type { DistrictData } from "./types.ts";
import { normNumber, type How, type Match } from "./match.ts";
import { groupOf, matchAll, preselected, ratesFor, rowsOf } from "./lookup.ts";

export type SurveyLookup = {
  number: string;
  /**
   * How the number matched, as the row cards word it: exact, range or parent
   * (the row prints a number yours is part of); part (rows print only parts
   * of it: not valued until the exact part is picked); others (only an "all
   * other numbers" row covers it); none (no row at all).
   */
  status: How | "none";
  /** The printed token (range, parent). */
  token?: string;
  /** The printed parts to pick from (part). */
  parts?: string[];
  /** Rows at the best match in one book; above 1, para 22 takes the highest. */
  rows: number;
  rates: RateResult | null;
};

const ORDER: How[] = ["exact", "part", "parent", "range", "others"];
const bestOf = (ms: Match[]) => ms.reduce<How | null>((b, m) => (b === null || ORDER.indexOf(m.how) < ORDER.indexOf(b) ? m.how : b), null);

/** A survey whose rate goes into the F.P. value: it has rates and is not waiting for its exact part. */
export const valued = (l: SurveyLookup): boolean => l.rates !== null && l.status !== "part" && l.status !== "none";

/**
 * The surveys to value the F.P. from (R30): every entered survey, or none. One
 * that is printed only as parts, or has no row, leaves the F.P. without a
 * value: "highest" over a partial set could miss the highest rate.
 */
export function readySurveys(lookups: SurveyLookup[]):
  | { ready: true; surveys: { number: string; rates: RateResult }[] }
  | { ready: false; unresolved: string[] } {
  const unresolved = lookups.filter((l) => !valued(l)).map((l) => l.number);
  if (unresolved.length) return { ready: false, unresolved };
  return { ready: true, surveys: lookups.map((l) => ({ number: l.number, rates: l.rates! })) };
}

/** Survey numbers as typed, separated by commas or semicolons; normalised, blanks and repeats dropped. */
export function splitSurveys(text: string): string[] {
  const out: string[] = [];
  for (const part of text.split(/[,;]/)) {
    const n = normNumber(part);
    if (n && !out.includes(n)) out.push(n);
  }
  return out;
}

/** The survey list with `number` replaced by the part the user picked. */
export function replaceSurvey(text: string, number: string, part: string): string {
  return splitSurveys(text).map((n) => (n === number ? part : n)).join(", ");
}

export function resolveSurveys(d: DistrictData, p: { taluka: string; area: string }, text: string): SurveyLookup[] {
  const rural = rowsOf(d, p, "survey").filter((r) => groupOf(r.book) !== "urban");
  return splitSurveys(text).map((number): SurveyLookup => {
    const found = matchAll(rural, number);
    if (found.length === 0) return { number, status: "none", rows: 0, rates: null };
    const books = (["agri", "na"] as const).map((g) => found.filter((m) => groupOf(m.row.book) === g)).filter((ms) => ms.length);
    const rows = Math.max(...books.map((ms) => ms.filter((m) => m.how === bestOf(ms)).length));
    const rates = ratesFor(d, p, preselected(found, "rural").rows);
    // A book whose best match is only parts of the number: which part is the user's decides the row.
    const partOnly = books.filter((ms) => bestOf(ms) === "part").flat();
    if (partOnly.length) {
      const parts = [...new Set(partOnly.flatMap((m) => m.parts ?? []))];
      return { number, status: "part", parts, rows, rates };
    }
    const status = bestOf(found)!;
    const token = found.find((m) => m.how === status)?.token;
    return { number, status, ...(token && (status === "range" || status === "parent") ? { token } : {}), rows, rates };
  });
}

/** The 2011-rate working (rate × multiplier, derived rates) of the valued surveys, once per set of rows. */
export function fpRateLines(lookups: SurveyLookup[]): Line[] {
  const seen = new Set<string>();
  const out: Line[] = [];
  for (const l of lookups) {
    if (!valued(l) || !l.rates) continue;
    const key = l.rates.sources.map((r) => r.id).sort((a, b) => a - b).join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(...l.rates.lines);
  }
  return out;
}
