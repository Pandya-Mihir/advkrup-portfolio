// Place search for the single search box: free text (Latin or Gujarati) over the
// place index. Words must all match; exact beats prefix beats fuzzy. Names in the
// 2011 books are spelled loosely, so words are compared in a folded form
// (doubled letters collapsed, W as V, PH as F).

import type { Book, Place } from "./types.ts";
import { BOOKS } from "./data.ts";
import { normNumber } from "./match.ts";
import { asciiDigits } from "./format.ts";
import { ALIASES } from "./aliases.ts";
import type { Alias } from "./aliases.ts";

export type Hit = {
  district: string; taluka: string; area: string; tp: number | null;
  books: Book[]; score: number; alias?: string; note?: "dholera" | "sodhi";
};
export type Query = { words: string[]; tp?: number; fp?: string; cs?: string; number?: string };

const MAX_HITS = 50;
const EXACT = 100;
const PREFIX = 70;
const FUZZY = 40;
const TALUKA_WEIGHT = 0.9;
const DISTRICT_WEIGHT = 0.8;
const ALIAS_BONUS = 0.5;

// ---------- parsing ----------

const TP_WORD = /^(TPS?|T\.P\.?S?\.?)$/;
const FP_WORD = /^(FP|F\.P\.?)$/;
const CS_WORD = /^(CS|C\.S\.?)$/;
const NUMBER_LIKE = /^\d[0-9A-Z]*(\/[0-9A-Z]+)*$/;

export function parseQuery(q: string): Query {
  const toks = q.toUpperCase().split(/\s+/).filter(Boolean);
  const out: Query = { words: [] };
  let lastWord = -1; // token index of the last token left in words
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const next = toks[i + 1] === undefined ? undefined : normNumber(toks[i + 1]);
    if (TP_WORD.test(t) && next !== undefined && /^\d+$/.test(next)) {
      out.tp = Number(next); i++;
    } else if (FP_WORD.test(t) && next) {
      out.fp = next; i++;
    } else if (CS_WORD.test(t) && next) {
      out.cs = next; i++;
    } else {
      out.words.push(t); lastWord = i;
    }
  }
  if (lastWord === toks.length - 1 && out.words.length > 0) {
    const n = normNumber(out.words[out.words.length - 1]);
    if (NUMBER_LIKE.test(n)) { out.number = n; out.words.pop(); }
  }
  return out;
}

// ---------- Gujarati ----------

const VOWELS: Record<string, string> = {
  "અ": "a", "આ": "aa", "ઇ": "i", "ઈ": "i", "ઉ": "u", "ઊ": "u", "ઋ": "ru", "એ": "e", "ઐ": "ai",
  "ઓ": "o", "ઔ": "au", "ઍ": "e", "ઑ": "o",
};
const MATRAS: Record<string, string> = {
  "ા": "aa", "િ": "i", "ી": "i", "ુ": "u", "ૂ": "u", "ૃ": "ru", "ે": "e", "ૈ": "ai",
  "ો": "o", "ૌ": "au", "ૅ": "e", "ૉ": "o",
};
const CONSONANTS: Record<string, string> = {
  "ક": "k", "ખ": "kh", "ગ": "g", "ઘ": "gh", "ઙ": "n", "ચ": "ch", "છ": "chh", "જ": "j", "ઝ": "jh",
  "ઞ": "n", "ટ": "t", "ઠ": "th", "ડ": "d", "ઢ": "dh", "ણ": "n", "ત": "t", "થ": "th", "દ": "d",
  "ધ": "dh", "ન": "n", "પ": "p", "ફ": "f", "બ": "b", "ભ": "bh", "મ": "m", "ય": "y", "ર": "r",
  "લ": "l", "ળ": "l", "વ": "v", "શ": "sh", "ષ": "sh", "સ": "s", "હ": "h",
};
const VIRAMA = "્";
const ANUSVARA = "ં";
const NASAL = "\u0001"; // anusvara marker: m before b/p/m, else n
const isGujaratiLetter = (c: string | undefined) =>
  c !== undefined && (c in VOWELS || c in CONSONANTS || c === ANUSVARA || c === "ઁ" || c === "ઃ");

// One-way and rough: enough to fuzzy-match a Latin place name, not a real romanisation.
export function guToLatin(text: string): string {
  const s = asciiDigits(text);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c in CONSONANTS) {
      out += CONSONANTS[c];
      const n = s[i + 1];
      // Inherent "a" unless a matra or virama follows, or the word ends here.
      if (!(n in MATRAS) && n !== VIRAMA && isGujaratiLetter(n)) out += "a";
    } else if (c in VOWELS) out += VOWELS[c];
    else if (c in MATRAS) out += MATRAS[c];
    else if (c === ANUSVARA || c === "ઁ") out += NASAL;
    else if (c === "ઃ") out += "h";
    else if (c === "ૐ") out += "om";
    else if (c === VIRAMA || c === "઼" || c === "ઽ") continue;
    else out += c;
  }
  return out.replace(/\u0001(?=[bpm])/g, "m").replace(/\u0001/g, "n");
}

// ---------- word matching ----------

const fold = (w: string) =>
  w.toUpperCase().replace(/PH/g, "F").replace(/W/g, "V").replace(/([A-Z])\1+/g, "$1");

function words(s: string): string[] {
  return (/[઀-૿]/.test(s) ? guToLatin(s) : s).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean).map(fold);
}

// Levenshtein distance, giving up (returning max + 1) once it must exceed max.
function within(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur.push(v);
      if (v < low) low = v;
    }
    if (low > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

// 0 = no match. Typos: one edit for words of 4+ letters, two for 8+.
function scoreWord(q: string, w: string): number {
  if (q === w) return EXACT;
  if (w.startsWith(q)) return PREFIX;
  if (q.length < 4 || /\d/.test(q)) return 0;
  const max = q.length >= 8 ? 2 : 1;
  const d = within(q, w, max);
  return d <= max ? FUZZY - 5 * (d - 1) : 0;
}

// ---------- prepared index (built lazily per places array) ----------

type Group = {
  district: string; taluka: string; area: string; tp: number | null; books: Book[];
  area_w: number[]; taluka_w: number[]; district_w: number[];
};
type Prepared = { vocab: string[]; groups: Group[]; byKey: Map<string, Group> };
const prepared = new WeakMap<Place[], Prepared>();
const keyOf = (district: string, taluka: string, area: string) => `${district}|${taluka}|${area}`;

function prepare(places: Place[]): Prepared {
  let p = prepared.get(places);
  if (p) return p;
  const ids = new Map<string, number>();
  const vocab: string[] = [];
  const idsOf = (s: string) => words(s).map((w) => {
    let id = ids.get(w);
    if (id === undefined) { id = vocab.length; ids.set(w, id); vocab.push(w); }
    return id;
  });
  const wordCache = new Map<string, number[]>();
  const cached = (s: string) => {
    let r = wordCache.get(s);
    if (!r) wordCache.set(s, (r = idsOf(s)));
    return r;
  };
  const byKey = new Map<string, Group>();
  const groups: Group[] = [];
  for (const pl of places) {
    const k = keyOf(pl.district, pl.taluka, pl.area);
    let g = byKey.get(k);
    if (!g) {
      g = { district: pl.district, taluka: pl.taluka, area: pl.area, tp: pl.tp, books: [],
        area_w: cached(pl.area), taluka_w: cached(pl.taluka), district_w: cached(pl.district) };
      byKey.set(k, g);
      groups.push(g);
    }
    if (!g.books.includes(pl.book)) g.books.push(pl.book);
  }
  for (const g of groups) g.books.sort((a, b) => BOOKS.indexOf(a) - BOOKS.indexOf(b));
  p = { vocab, groups, byKey };
  prepared.set(places, p);
  return p;
}

const penalty = (extraWords: number) => Math.min(5, 0.3 * extraWords);

// ---------- search ----------

function aliasWords(a: Alias): string[][] {
  return [a.name, ...(a.also ?? [])].map((n) => words(n));
}

function aliasHit(a: Alias, byKey: Map<string, Group>, score: number): Hit {
  const g = a.area === null ? undefined : byKey.get(keyOf(a.district, a.taluka ?? "", a.area));
  const area = a.area ?? "SODHI";
  const hit: Hit = {
    district: a.district, taluka: a.taluka ?? "", area, tp: g?.tp ?? null,
    books: g ? [...g.books] : [], score,
  };
  if (a.name !== area) hit.alias = a.name;
  if (a.note) hit.note = a.note;
  return hit;
}

export function searchPlaces(places: Place[], q: string): Hit[] {
  const parsed = parseQuery(q);
  const qw = parsed.words.flatMap(words);
  if (qw.length === 0 && parsed.tp === undefined) return [];
  const { vocab, groups, byKey } = prepare(places);

  // "dholera" and "dholera taluka": the whole taluka, whatever else the books hold.
  if (parsed.tp === undefined && (qw.join(" ") === "DHOLERA" || qw.join(" ") === "DHOLERA TALUKA")) {
    return ALIASES
      .map((a) => aliasHit(a, byKey, EXACT))
      .sort((x, y) => Number(y.area === "DHOLERA") - Number(x.area === "DHOLERA"));
  }

  const found = new Map<string, Hit>();
  const weights = [1, TALUKA_WEIGHT, DISTRICT_WEIGHT];
  // Per query word, the score of every distinct word in the index.
  const tables = qw.map((w) => Float32Array.from(vocab, (v) => scoreWord(w, v)));
  for (const g of groups) {
    if (parsed.tp !== undefined && g.tp !== parsed.tp) continue;
    let total = 0;
    let matchedInArea = 0;
    let ok = true;
    for (const table of tables) {
      let best = 0;
      let inArea = false;
      [g.area_w, g.taluka_w, g.district_w].forEach((ws, level) => {
        for (const id of ws) {
          const s = table[id] * weights[level];
          if (s > best) { best = s; inArea = level === 0; }
        }
      });
      if (best === 0) { ok = false; break; }
      total += best;
      if (inArea) matchedInArea++;
    }
    if (!ok) continue;
    const score = qw.length ? total / qw.length - penalty(g.area_w.length - matchedInArea) : EXACT / 2;
    found.set(keyOf(g.district, g.taluka, g.area), {
      district: g.district, taluka: g.taluka, area: g.area, tp: g.tp, books: [...g.books], score,
    });
  }

  // Aliases rank with exact hits; where one covers a place it replaces the plain hit.
  if (parsed.tp === undefined) {
    for (const a of ALIASES) {
      let best = 0;
      for (const aw of aliasWords(a)) {
        let total = 0;
        for (const w of qw) {
          const s = Math.max(0, ...aw.map((x) => scoreWord(w, x)));
          if (s === 0) { total = 0; break; }
          total += s;
        }
        best = Math.max(best, total / qw.length);
      }
      if (best === 0) continue;
      const h = aliasHit(a, byKey, best + ALIAS_BONUS);
      const k = keyOf(h.district, h.taluka, h.area);
      const cur = found.get(k);
      if (!cur || (cur.alias === undefined && cur.note === undefined ? h.score >= cur.score : h.score > cur.score)) {
        found.set(k, h);
      }
    }
  }

  return [...found.values()].sort((a, b) => b.score - a.score).slice(0, MAX_HITS);
}
