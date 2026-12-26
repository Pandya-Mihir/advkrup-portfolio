// Which jantri rows a place and number land on, and which of them are in use.
// A place can be printed in an urban book (Corporation / Nagarpalika) and in the
// two rural books (agri + NA) at once. The two sides are different properties:
// city survey 25 is not revenue survey 25. So urban and rural rows are never in
// use together (ruling R23). On the rural side the agri row and the NA row pair
// up into one rate set (design, "One survey, two rural books").

import type { Book, DistrictData, NumberKind, Place, RateKey, Row } from "./types.ts";
import { matchNumber, normNumber, preselect, type Match, type Rank } from "./match.ts";
import { currentRates, type RateResult } from "./rates.ts";
import type { PropertyType } from "./value.ts";

export type Group = "urban" | "agri" | "na";
export type Side = "urban" | "rural";
export const GROUPS: Group[] = ["urban", "agri", "na"];

export const groupOf = (b: Book): Group => (b === "corp" || b === "np" ? "urban" : b);
export const sideOf = (b: Book): Side => (groupOf(b) === "urban" ? "urban" : "rural");

type Where = { taluka: string; area: string };

/**
 * The side a number kind points to (R25). A city survey, F.P. or plot number,
 * or a T.P. scheme in the query, is urban by nature. A survey or block number
 * points to no side: a Nagarpalika or Corporation book prints survey rows too
 * (zones R/0/...), so its survey rows and the rural books' rows compete on
 * equal terms, and when both sides print the number the user picks.
 */
export function sideHint(kind: NumberKind, tp = false): Side | null {
  if (kind === "city-survey" || kind === "fp" || kind === "plot" || tp) return "urban";
  return null;
}

/**
 * The place's rows, narrowed to a number kind, from any book (R25): a cs, F.P.
 * or plot kind keeps the urban rows of that kind; a survey or block kind keeps
 * the urban rows of that kind and the rural rows, which print no kind but list
 * survey (or block) numbers. A kind the place does not print keeps every row.
 */
export function rowsOf(d: DistrictData, p: Where, kind: NumberKind): Row[] {
  const here = d.rows.filter((r) => r.taluka === p.taluka && r.area === p.area);
  if (!kind) return here;
  const rural = kind === "survey" || kind === "block";
  const ofKind = here.filter((r) => (groupOf(r.book) === "urban" ? r.kind === kind : rural));
  return ofKind.length ? ofKind : here;
}

/** Matches per book group: each group falls back to its own "all other numbers" rows. */
export function matchAll(rows: Row[], number: string): Match[] {
  if (!normNumber(number)) return [];
  return GROUPS.flatMap((g) => matchNumber(rows.filter((r) => groupOf(r.book) === g), number));
}

// Para 22 picks the highest rate; before a property type is chosen, any printed rate of a row ranks it within one book.
const topRate = (r: Row) => Math.max(0, ...Object.values(r.rates).filter((v): v is number => v !== undefined));

export type AgriClass = "irr" | "nonirr" | "kharaba" | "mineral";
const AGRI_KEY: Record<AgriClass, RateKey> = { irr: "agriIrrigated", nonirr: "agriNonIrrigated", kharaba: "kharaba", mineral: "mineral" };

/** R32: the rate a property type is valued at, as the keys to look for on a row in order (the first printed one counts). */
export function rankKeys(type: PropertyType, agriClass: AgriClass = "irr"): RateKey[] {
  switch (type) {
    case "flat": return ["flat"];
    case "shop": case "bankhosp": return ["shop"];
    case "office": return ["office"];
    case "plot": case "house": case "agri2na": return ["openLand", "naResidential"];
    case "ind": return ["industrial", "naIndustrial"];
    case "agri": return [AGRI_KEY[agriClass]];
  }
}

/**
 * Para 22's rank for a property type (R32): a row ranks by the type's rate;
 * a row that prints none of the type's keys ranks below every row that does;
 * the highest rate of any column breaks ties, so a book where no row prints
 * the type's rate (the agri book for a flat) ranks as before a type is chosen.
 */
export function rankFor(type: PropertyType | null, agriClass?: AgriClass): Rank {
  if (!type) return topRate;
  const keys = rankKeys(type, agriClass);
  return (r) => {
    const k = keys.find((key) => r.rates[key] !== undefined);
    return [k ? (r.rates[k] as number) : -1, topRate(r)];
  };
}

const URBAN_KINDS = new Set<NumberKind>(["city-survey", "fp", "plot"]);

export type Preselection = { rows: Row[]; side: Side | null; pickSide: boolean };

/**
 * The rows in use to start with. First the side: the only side with matches;
 * else the only side where the number is printed (not just covered by an
 * "all other numbers" row); else the side the number kind points to; else
 * none, and the user picks (pickSide). A survey or block number gives no
 * hint (R25). The urban hint counts only when an urban row of kind city
 * survey, F.P. or plot matched: a place that prints no such rows falls back to
 * all its rows (rowsOf), and its urban survey rows must not outrank a printed
 * rural row. Then, on that side, the para 22 pick (by `rank`: the property
 * type's rate once a type is chosen, R32) in each book group: one urban row,
 * or an agri row and an NA row.
 */
export function preselected(matches: Match[], hint: Side | null, rank: Rank = topRate): Preselection {
  const urban = matches.filter((m) => sideOf(m.row.book) === "urban");
  const rural = matches.filter((m) => sideOf(m.row.book) === "rural");
  const printed = (ms: Match[]) => ms.some((m) => m.how !== "others");
  let side: Side | null;
  if (urban.length === 0 && rural.length === 0) return { rows: [], side: null, pickSide: false };
  if (rural.length === 0) side = "urban";
  else if (urban.length === 0) side = "rural";
  else if (printed(urban) !== printed(rural)) side = printed(urban) ? "urban" : "rural";
  else side = hint === "urban" && urban.some((m) => URBAN_KINDS.has(m.row.kind)) ? "urban" : null;
  if (!side) return { rows: [], side: null, pickSide: true };
  const groups: Group[] = side === "urban" ? ["urban"] : ["agri", "na"];
  const rows = groups.flatMap((g) => {
    const m = preselect(matches.filter((x) => groupOf(x.row.book) === g), rank);
    return m ? [m.row] : [];
  });
  return { rows, side, pickSide: false };
}

/**
 * The rows in use after the user picks `row`: it replaces its own book's row
 * and clears the other side. Picking a rural row when no rural row was in use
 * also brings in its partner book's para 22 pick from `matches`, so the agri
 * and NA rows stay paired.
 */
export function chooseRow(inUse: Row[], row: Row, matches: Match[] = [], rank: Rank = topRate): Row[] {
  const keep = inUse.filter((r) => sideOf(r.book) === sideOf(row.book) && groupOf(r.book) !== groupOf(row.book));
  if (sideOf(row.book) === "rural" && !inUse.some((r) => sideOf(r.book) === "rural")) {
    const partner: Group = row.book === "agri" ? "na" : "agri";
    const m = preselect(matches.filter((x) => groupOf(x.row.book) === partner), rank);
    if (m) keep.push(m.row);
  }
  return [...keep, row];
}

/** Current rates from the rows in use: one urban row, or the rural pair plus the village's gamtal rates. */
export function ratesFor(d: DistrictData, p: Where, inUse: Row[]): RateResult | null {
  if (inUse.length === 0) return null;
  const urban = inUse.find((r) => groupOf(r.book) === "urban");
  if (urban) return currentRates({ urban });
  const agri = inUse.find((r) => r.book === "agri");
  const na = inUse.find((r) => r.book === "na");
  return currentRates({ agri, na, gamtal: d.gamtal[`${p.taluka}|${p.area}`] });
}

/**
 * The NA rates come from the agri rates under para 18 because the number is
 * in the agri book but in no NA row (ruling R22). True when: the place prints
 * the NA book; no NA row holds the number, not even an "all other numbers"
 * row; an agri row prints it (exact, part, parent or range, not "others");
 * and the rural side is in use, or nothing is in use and no urban row prints
 * the number.
 */
export function notInNaBook(rows: Row[], matches: Match[], number: string, inUse: Row[]): boolean {
  const printed = (m: Match) => m.how !== "others";
  if (!normNumber(number) || !rows.some((r) => r.book === "na") || matches.some((m) => m.row.book === "na")) return false;
  if (!matches.some((m) => m.row.book === "agri" && printed(m))) return false;
  if (inUse.length > 0) return inUse.some((r) => sideOf(r.book) === "rural");
  return !matches.some((m) => sideOf(m.row.book) === "urban" && printed(m));
}

/** Places whose NA book holds only the village's gamtal rates (no rows), keyed `${district}|${taluka}|${area}`. */
export function gamtalOnlyPlaces(index: Place[]): Set<string> {
  return new Set(index.filter((p) => p.book === "na" && p.count === 0).map((p) => `${p.district}|${p.taluka}|${p.area}`));
}
