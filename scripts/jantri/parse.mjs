#!/usr/bin/env node
/**
 * Turns the extracted jantri books into rate rows.
 *
 *   node scripts/jantri/parse.mjs [BOOK ...]   (default: every book)
 *
 * Reads reference/jantri/items/<book>.jsonl (from extract.mjs) and writes
 * reference/jantri/parsed/<book>.json: { book, kind, rows, problems }.
 *
 * Three table layouts, one per kind of book:
 *
 *  - urban (Corporation, AMC/AUDA, Nagarpalika): per area, zones. A zone row
 *    has the zone code at the left margin and up to seven rates; under it a
 *    number-type label ("FP. No", "City Survey No"…) and the list of numbers
 *    in the zone. Rates, Rs per sq m: open plot; land + construction for a
 *    residential flat, an office, a shop; open industrial plot; agricultural
 *    land irrigated and non-irrigated.
 *  - agri (Rural - Agriculture): per village, rows of survey numbers with
 *    rates per acre (per sq m in brackets) for non-irrigated, irrigated,
 *    uncultivable (kharaba) and mineral-bearing land, and a road category.
 *  - na (Rural - Non Agriculture): per village, the gamtal (village site)
 *    residential and commercial rates, then rows of survey numbers with
 *    residential, commercial, industrial and mineral NA rates per sq m and a
 *    road category.
 *
 * Empty cells are not in the PDFs' text at all, so a rate's column is told
 * from where it sits: each layout has fixed column centres (two variants for
 * urban books: the AMC/AUDA book is set differently), and every number goes
 * to the nearest one. Anything that does not fit is reported in `problems`
 * rather than guessed.
 *
 * Rates are the 2011 base rates as printed. The 2023 multipliers belong to
 * the calculator, not the data.
 */
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = new URL("../../reference/jantri/", import.meta.url).pathname;

const URBAN_COLUMNS = ["openLand", "flat", "office", "shop", "industrial", "agriIrrigated", "agriNonIrrigated"];
const LAYOUTS = {
  urban: [
    { name: "standard", centres: [190, 256, 323, 384, 439, 500, 552] },
    { name: "amc", centres: [203, 263, 321, 375, 430, 488, 536] },
  ],
  agri: [{ name: "standard", centres: [266, 344, 419, 490] }],
  na: [{ name: "standard", centres: [282, 354, 426, 498] }],
};
const AGRI_COLUMNS = ["nonIrrigated", "irrigated", "kharaba", "mineral"];
const NA_COLUMNS = ["residential", "commercial", "industrial", "mineral"];
const SNAP = 24; // farthest a number may sit from its column centre, in points

const NUMBER_KINDS = [
  [/^city\s*survey\s*no\.?|^c\.?\s*s\.?\s*no\.?|^city\s*survey/i, "city-survey"],
  [/^f\.?\s*p\.?\s*no\.?/i, "fp"],
  [/^block\.?\s*no\.?/i, "block"],
  [/^plot\.?\s*no\.?/i, "plot"],
  [/^survey\s*no\.?/i, "survey"],
];
const OTHERS = /,?\s*and all other plots included in the zone boundary\.?/i;

const kindOf = (book) =>
  /Rural-Agriculture/.test(book) ? "agri" : /Rural-Non-Agriculture/.test(book) ? "na" : "urban";
const centre = (it) => it[2] + it[4] / 2;
const isNumber = (s) => /^\(?\d+(\/-)?\)?$/.test(s.trim());
const value = (s) => Number(s.replace(/[^\d]/g, ""));

/** Groups items into lines by baseline, top to bottom. */
function linesOf(items, tolerance = 3) {
  const sorted = [...items].sort((a, b) => a[3] - b[3] || a[2] - b[2]);
  const lines = [];
  for (const it of sorted) {
    const last = lines.at(-1);
    if (last && Math.abs(last.y - it[3]) <= tolerance) last.items.push(it);
    else lines.push({ y: it[3], items: [it] });
  }
  for (const l of lines) l.items.sort((a, b) => a[2] - b[2]);
  return lines;
}

/** The font the page's Gujarati headings are set in. */
function gujaratiFont(items) {
  const counts = new Map();
  for (const it of items)
    if (/EFJ|HDLG|TF,|HL<|G\\AZ|;FDFgI/.test(it[0])) counts.set(it[1], (counts.get(it[1]) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

const HEADER_NOISE = /^(ASR\s*-?\s*2011\s*Final|CORPORATION\s*\/\s*AUTHORITY|NAGARPALIKA|Rs\.?\s*per.*|\(Rs\..*|Page\s*\d+.*|\d+\s*of\s*\d+|:)$/i;

/** District, taluka and area/village from the page's heading. */
function heading(items, gu, bodyTop) {
  const words = items.filter(
    (it) => it[1] !== gu && it[3] < bodyTop && /[A-Za-z]{2}/.test(it[0]) && !HEADER_NOISE.test(it[0].trim())
  );
  const left = words.filter((it) => it[2] < 250).sort((a, b) => a[3] - b[3]);
  const right = words.filter((it) => it[2] >= 250).sort((a, b) => a[3] - b[3]);
  // Some books print names in mixed case ("Bharuch", "Ward-1"); names are
  // kept upper case, as most books print them.
  const clean = (it) => it?.[0].replace(/^[:\s]+/, "").trim().toUpperCase() ?? null;
  return { district: clean(left[0]), taluka: clean(right[0]), area: clean(left[1]) };
}

/** Nearest column for a number, or null if it is not near any. */
function columnFor(it, centres) {
  const c = centre(it);
  let best = -1, dist = Infinity;
  centres.forEach((x, i) => {
    if (Math.abs(c - x) < dist) { dist = Math.abs(c - x); best = i; }
  });
  return dist <= SNAP ? best : null;
}

/** Picks the urban column template that fits a book's numbers best. */
function pickLayout(kind, pages, gu) {
  const options = LAYOUTS[kind];
  if (options.length === 1) return options[0];
  const scores = options.map((o) => {
    let total = 0, n = 0;
    for (const p of pages)
      for (const it of p.items)
        if (it[1] !== gu[p.page] && it[3] > 190 && it[2] > 140 && isNumber(it[0])) {
          total += Math.min(...o.centres.map((x) => Math.abs(centre(it) - x)));
          n++;
        }
    return n ? total / n : Infinity;
  });
  return options[scores.indexOf(Math.min(...scores))];
}

const splitKind = (text) => {
  for (const [re, kind] of NUMBER_KINDS) {
    const m = text.match(re);
    if (m) return { kind, rest: text.slice(m[0].length).trim() };
  }
  return null;
};

const tidyNumbers = (text) => {
  const others = OTHERS.test(text);
  const numbers = text
    .replace(OTHERS, "")
    .replace(/\s+/g, " ")
    .replace(/\s*,\s*/g, ", ")
    .replace(/^[,\s.]+|[,\s.]+$/g, "")
    .trim();
  return { numbers, others };
};

/**
 * The centres of a page's rate columns, from its row of column numbers.
 * Urban tables number their columns 1 to 8 (zone, then the seven rates) in
 * a row of single Gujarati digits under the headings; reading them per page
 * fits every book's own setting.
 */
function markerCentres(items, gu) {
  const marks = items.filter((it) => it[1] === gu && it[0].trim().length === 1 && it[3] > 140 && it[3] < 215);
  if (marks.length < 6) return null;
  const xs = [...new Set(marks.map((it) => Math.round(centre(it))))].sort((a, b) => a - b);
  const cols = [];
  for (const x of xs) if (!cols.length || x - cols.at(-1) > 20) cols.push(x);
  return cols.length === 8 ? cols.slice(1) : null;
}

function parseUrban(pages, layout, gus) {
  const rows = [], problems = [];
  let current = null, centres = layout.centres, lastArea = null;
  for (const page of pages) {
    const gu = gus[page.page];
    const guItems = page.items.filter((it) => it[1] === gu && it[3] < 215);
    const bodyTop = guItems.length ? Math.max(...guItems.map((it) => it[3])) + 3 : 195;
    const head = heading(page.items, gu, bodyTop);
    centres = markerCentres(page.items, gu) ?? centres;
    // A lone "@" marks the zones of a TP scheme whose rates the book does
    // not print ("-/REFER T.P.S NO-…"); the rows themselves say so.
    const body = page.items.filter((it) => it[3] > bodyTop && it[1] !== gu && it[0].trim() !== "@");
    const area = `${head.district}|${head.taluka}|${head.area}`;
    if (area !== lastArea) current = null; // a new area: a list cannot run on into it
    lastArea = area;
    let lastZoneY = -Infinity;
    for (const line of linesOf(body)) {
      const first = line.items[0];
      const margin = first[2] < 110;
      const nums = line.items.filter((it) => it[2] > 140 && isNumber(it[0]));
      const label = margin ? splitKind(first[0].trim()) : null;
      // A zone name set on two lines ("GAMTAL" / "AMRAIWADI"): the second
      // line has no rates and comes straight under the first.
      if (margin && !label && !nums.length && current && !current.numberKind && !current.numbers.trim() && line.y - lastZoneY < 16 && /^[A-Z][A-Z .\-]*$/.test(first[0].trim())) {
        current.zone += " " + first[0].trim();
        continue;
      }
      if (margin && !label && (nums.length || isZoneCode(first[0].replace(/^@\s*/, "")))) {
        lastZoneY = line.y;
        current = {
          ...head,
          book: null,
          zone: first[0].replace(/^@\s*/, "").trim(),
          numberKind: null,
          numbers: "",
          others: false,
          rates: {},
          page: page.page,
        };
        for (const it of nums) {
          const col = columnFor(it, centres);
          if (col === null) problems.push(`p${page.page} zone ${current.zone}: rate ${it[0]} at x=${centre(it).toFixed(0)} fits no column`);
          else if (current.rates[URBAN_COLUMNS[col]] !== undefined) problems.push(`p${page.page} zone ${current.zone}: two rates in ${URBAN_COLUMNS[col]}`);
          else current.rates[URBAN_COLUMNS[col]] = value(it[0]);
        }
        rows.push(current);
        continue;
      }
      if (!current) {
        if (line.items.some((it) => /\d/.test(it[0]))) problems.push(`p${page.page}: text before any zone: ${line.items.map((i) => i[0]).join(" ").slice(0, 80)}`);
        continue;
      }
      let text = line.items.map((it) => it[0]).join(" ");
      if (label) {
        current.numberKind ??= label.kind;
        text = label.rest + " " + line.items.slice(1).map((it) => it[0]).join(" ");
      }
      current.numbers += " " + text;
    }
  }
  for (const r of rows) Object.assign(r, tidyNumbers(r.numbers));
  return { rows, problems };
}

/** A zone code: short, no spaces inside, digits or a known word. */
function isZoneCode(s) {
  const t = s.trim();
  return t.length <= 24 && !/\s{2}/.test(t) && !/,/.test(t) && (/\d/.test(t) || /^(GAMTAL|ROAD|[A-Z]+\/?)$/.test(t));
}

const CATEGORY = (text) =>
  /nMZLDFU|ZFQ8LI/.test(text) ? "highway" : /HL<,F/.test(text) ? "district-road" : /;FDFgI/.test(text) ? "general" : null;

function parseRural(pages, kind, layout, gus) {
  const columns = kind === "agri" ? AGRI_COLUMNS : NA_COLUMNS;
  const rows = [], problems = [], villages = [];
  let current = null, lastVillage = null;
  for (const page of pages) {
    const gu = gus[page.page];
    const labels = page.items.filter((it) => it[1] === gu && it[2] < 470 && it[3] < 200);
    const bodyTop = labels.length ? Math.max(...labels.map((it) => it[3])) + 3 : 150;
    const head = heading(page.items, gu, bodyTop);
    const village = `${head.district}|${head.taluka}|${head.area}`;
    if (village !== lastVillage) current = null;
    lastVillage = village;

    if (kind === "na") {
      // The gamtal rates sit in the heading, between the labels.
      const gamtal = page.items.filter((it) => it[3] < bodyTop && it[3] > 80 && isNumber(it[0]));
      const res = gamtal.find((it) => it[2] < 250), com = gamtal.find((it) => it[2] >= 250);
      if (res || com) villages.push({ ...head, gamtal: { residential: res ? value(res[0]) : null, commercial: com ? value(com[0]) : null }, page: page.page });
    }

    const body = page.items.filter((it) => it[3] > bodyTop && !/^\*/.test(it[0].trim()));
    for (const line of linesOf(body)) {
      const list = line.items.filter((it) => it[2] < 200 && it[1] !== gu);
      const nums = line.items.filter((it) => it[2] >= 200 && it[1] !== gu && isNumber(it[0]) && !/^\(/.test(it[0].trim()));
      const perSqm = line.items.filter((it) => it[2] >= 200 && /^\(\d+\/-\)$/.test(it[0].trim()));
      const cat = line.items.filter((it) => it[1] === gu && it[2] > 470);
      // The bracketed per-sq-m line belongs to the row above it, whatever
      // else shares its line.
      // A number list runs on until its closing "." ("…, 139," then
      // "140, 141, ."); the road-category label beside a wrapped line does
      // not start a new row.
      const open = current && current.numbers.trim() !== "" && !/\.\s*$/.test(current.numbers.trim());
      const starts = !(perSqm.length && !nums.length) && (nums.length || cat.length) && (list.length || !current || nums.length);
      if (starts && !(current && !list.length && !nums.length && cat.length) && !(open && !nums.length)) {
        current = { ...head, numbers: "", others: false, rates: {}, perAcre: kind === "agri" ? {} : undefined, category: "", page: page.page };
        rows.push(current);
      }
      if (!current) {
        if (list.length) problems.push(`p${page.page}: numbers before any row: ${list.map((i) => i[0]).join(" ").slice(0, 80)}`);
        continue;
      }
      for (const it of nums) {
        const col = columnFor(it, layout.centres);
        const key = col === null ? null : columns[col];
        if (key === null) problems.push(`p${page.page} ${head.area}: rate ${it[0]} at x=${centre(it).toFixed(0)} fits no column`);
        else if (kind === "agri") current.perAcre[key] = value(it[0]);
        else current.rates[key] = value(it[0]);
      }
      for (const it of perSqm) {
        const col = columnFor(it, layout.centres);
        if (col === null) problems.push(`p${page.page} ${head.area}: per-sq-m ${it[0]} fits no column`);
        else current.rates[columns[col]] = value(it[0]);
      }
      current.category += cat.map((it) => it[0]).join(" ");
      current.numbers += " " + list.map((it) => it[0]).join(" ");
    }
  }
  for (const r of rows) {
    Object.assign(r, tidyNumbers(r.numbers));
    r.category = CATEGORY(r.category);
    if (r.perAcre && !Object.keys(r.perAcre).length) delete r.perAcre;
    if (r.perAcre === undefined) delete r.perAcre;
  }
  // A village that prints only gamtal rates still shows a bare category
  // label under the headings; it is no row. Its gamtal rates are kept in
  // `villages`.
  const real = rows.filter((r) => r.numbers || r.others || Object.keys(r.rates).length || r.perAcre);
  return { rows: real, problems, villages };
}

const books = process.argv.slice(2).length
  ? process.argv.slice(2)
  : (await readdir(join(ROOT, "items"))).filter((f) => f.endsWith(".jsonl")).map((f) => f.slice(0, -6));
await mkdir(join(ROOT, "parsed"), { recursive: true });

for (const book of books) {
  const pages = (await readFile(join(ROOT, "items", `${book}.jsonl`), "utf8")).trim().split("\n").map((l) => JSON.parse(l));
  const kind = kindOf(book);
  const gus = Object.fromEntries(pages.map((p) => [p.page, gujaratiFont(p.items)]));
  const layout = pickLayout(kind, pages, gus);
  const result = kind === "urban" ? parseUrban(pages, layout, gus) : parseRural(pages, kind, layout, gus);
  for (const r of result.rows) r.book = book;
  await writeFile(join(ROOT, "parsed", `${book}.json`), JSON.stringify({ book, kind, layout: layout.name, ...result }, null, 1));
  const empty = result.rows.filter((r) => !Object.keys(r.rates).length && !r.perAcre).length;
  console.log(`${book.padEnd(46)} ${kind.padEnd(5)} ${layout.name.padEnd(8)} rows ${String(result.rows.length).padStart(6)}  no-rate ${String(empty).padStart(5)}  problems ${result.problems.length}`);
}
