// Number matching: which jantri rows cover a survey / F.P. / city-survey number.
import type { DistrictData, Row } from "./types.ts";
import { asciiDigits } from "./format.ts";

export type Token =
  | { kind: "one"; norm: string }
  // prefix "" for plain integer ranges; "1033/A" for "1033/A1 TO 1033/A6". text is canonical.
  | { kind: "range"; prefix: string; from: number; to: number; text: string };
export type How = "exact" | "part" | "parent" | "range" | "others";
// parts: for a "part" match, every part token of the row that matched (to pick from).
export type Match = { row: Row; how: How; token?: string; parts?: string[] };

export function normNumber(s: string): string {
  return asciiDigits(s)
    .trim()
    .toUpperCase()
    .replace(/\.$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

const RANGE = /^(.*\D)?(\d+)TO\1?(\d+)$/;

// R8: lost separators turn "2395 TO 2413, 2415" into "2395 TO 24132415". Accept a range
// only when it is short and the end is not much longer than the start.
function plausibleRange(fromS: string, toS: string, from: number, to: number): boolean {
  return from < to && to - from <= 500 && toS.length <= fromS.length + 1;
}

export function tokens(numbers: string): Token[] {
  const out: Token[] = [];
  for (const field of numbers.split(",")) {
    const f = normNumber(field).replace(/^-\//, "").replace(/\s*TO\s*/g, "TO");
    for (const piece of f.split(" ")) {
      if (!piece) continue;
      const m = RANGE.exec(piece);
      if (m) {
        const prefix = m[1] ?? "";
        // The prefix must be repeated exactly or be absent on both sides: a lazy
        // regex miss falls through to a plain token rather than guessing.
        const from = Number(m[2]);
        const to = Number(m[3]);
        if (plausibleRange(m[2], m[3], from, to) && (prefix === "" || piece === `${prefix}${m[2]}TO${prefix}${m[3]}`)) {
          out.push({ kind: "range", prefix, from, to, text: `${prefix}${m[2]} TO ${prefix}${m[3]}` });
          continue;
        }
      }
      const norm = normNumber(piece);
      if (norm) out.push({ kind: "one", norm });
    }
  }
  return out;
}

const cache = new Map<string, Token[]>();
const tokensOf = (numbers: string): Token[] => {
  let t = cache.get(numbers);
  if (!t) cache.set(numbers, (t = tokens(numbers)));
  return t;
};

function inRange(t: Extract<Token, { kind: "range" }>, n: string): boolean {
  if (!n.startsWith(t.prefix)) return false;
  const rest = n.slice(t.prefix.length);
  if (!/^\d+$/.test(rest)) return false;
  const v = Number(rest);
  return v >= t.from && v <= t.to;
}

const ORDER: How[] = ["exact", "part", "parent", "range", "others"];

export function matchNumber(rows: Row[], input: string): Match[] {
  const n = normNumber(input);
  if (!n) return [];
  const found: Match[] = [];
  for (const row of rows) {
    for (const t of tokensOf(row.numbers)) {
      if (t.kind === "range") {
        if (inRange(t, n)) found.push({ row, how: "range", token: t.text });
      } else if (t.norm === n) found.push({ row, how: "exact", token: t.norm });
      else if (t.norm.startsWith(n + "/")) found.push({ row, how: "part", token: t.norm });
      else if (n.startsWith(t.norm + "/")) found.push({ row, how: "parent", token: t.norm });
    }
  }
  // Parent is a fallback: only without exact/part matches, and only the longest parent.
  let kept = found;
  if (found.some((m) => m.how === "exact" || m.how === "part")) {
    kept = found.filter((m) => m.how !== "parent");
  } else {
    const longest = Math.max(0, ...found.filter((m) => m.how === "parent").map((m) => m.token!.length));
    kept = found.filter((m) => m.how !== "parent" || m.token!.length === longest);
  }
  if (kept.length === 0) return rows.filter((r) => r.others).map((row) => ({ row, how: "others" as const }));
  // One Match per row: best how, first matching token.
  const byRow = new Map<Row, Match>();
  for (const m of kept) {
    const cur = byRow.get(m.row);
    if (!cur || ORDER.indexOf(m.how) < ORDER.indexOf(cur.how)) byRow.set(m.row, { ...m });
  }
  for (const m of byRow.values()) {
    if (m.how === "part") m.parts = kept.filter((k) => k.row === m.row && k.how === "part").map((k) => k.token!);
  }
  return [...byRow.values()].sort((a, b) => ORDER.indexOf(a.how) - ORDER.indexOf(b.how)); // stable
}

export function villageRows(d: DistrictData, taluka: string, area: string): {
  agri: Row[]; na: Row[]; gamtal?: { residential?: number; commercial?: number };
} {
  const here = d.rows.filter((r) => r.taluka === taluka && r.area === area);
  return {
    agri: here.filter((r) => r.book === "agri"),
    na: here.filter((r) => r.book === "na"),
    gamtal: d.gamtal[`${taluka}|${area}`],
  };
}

/** A row's rank: one rate, or several compared in order (the first that differs decides). */
export type Rank = (r: Row) => number | readonly number[];

function higher(a: number | readonly number[], b: number | readonly number[]): boolean {
  const x = typeof a === "number" ? [a] : a;
  const y = typeof b === "number" ? [b] : b;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p = x[i] ?? -Infinity, q = y[i] ?? -Infinity;
    if (p !== q) return p > q;
  }
  return false;
}

// Para 22: highest rate among the best-ranked group of matches; the first such row on a tie.
export function preselect(matches: Match[], rateOf: Rank): Match | undefined {
  if (matches.length === 0) return undefined;
  const best = Math.min(...matches.map((m) => ORDER.indexOf(m.how)));
  let pick: Match | undefined;
  for (const m of matches) {
    if (ORDER.indexOf(m.how) !== best) continue;
    if (!pick || higher(rateOf(m.row), rateOf(pick.row))) pick = m;
  }
  return pick;
}
