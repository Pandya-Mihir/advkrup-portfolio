// Turns the parsed GARVI books (reference/jantri/parsed/*.json) into the
// static files the calculator loads from public/jantri/:
//   index.json         every place (book, taluka, area) and how many rows it has;
//                      a place's first row is the running total of the counts
//                      before it in the same district (data.ts derives it)
//   d/<DISTRICT>.json  that district's rows and gamtal rates
//   build-report.txt   merges, odd number ranges and file sizes
// Rows are compact arrays and grouped by place, so the index can address a
// place as one contiguous slice. Plain Node, no dependencies.
//
//   node scripts/jantri/build.mjs

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PARSED = path.join(ROOT, "reference/jantri/parsed");
const OUT = path.join(ROOT, "public/jantri");
const BOOKS = ["corp", "np", "agri", "na"];

const RATE_KEYS = {
  urban: {
    openLand: "openLand", flat: "flat", office: "office", shop: "shop", industrial: "industrial",
    agriIrrigated: "agriIrrigated", agriNonIrrigated: "agriNonIrrigated",
  },
  agri: {
    irrigated: "agriIrrigated", nonIrrigated: "agriNonIrrigated",
    kharaba: "kharaba", mineral: "mineral",
  },
  na: {
    residential: "naResidential", commercial: "naCommercial",
    industrial: "naIndustrial", mineral: "naMineral",
  },
};

function bookOf(name) {
  if (name.endsWith("Rural-Non-Agriculture")) return "na";
  if (name.endsWith("Rural-Agriculture")) return "agri";
  if (name.endsWith("Nagarpalika")) return "np";
  if (/Corporation/.test(name)) return "corp";
  throw new Error(`unknown book ${name}`);
}

const tpOf = (area) => {
  const m = /T\.?\s*P\.?\s*S\.?\s*NO\.?\s*-?\s*(\d+)/i.exec(area);
  return m ? Number(m[1]) : null;
};

function mapRates(kind, rates) {
  const out = {};
  for (const [k, v] of Object.entries(rates ?? {})) {
    const key = RATE_KEYS[kind][k];
    if (!key) throw new Error(`unmapped rate key ${kind}.${k}`);
    if (typeof v === "number") out[key] = v;
  }
  return out;
}

const report = { merged: [], badTo: [], altRanges: 0, gamtalConflicts: [] };
const files = fs.readdirSync(PARSED).filter((f) => f.endsWith(".json")).sort();
const byDistrict = new Map();
for (const f of files) {
  const name = f.replace(/\.json$/, "");
  const district = name.split("__")[0];
  if (!byDistrict.has(district)) byDistrict.set(district, []);
  byDistrict.get(district).push(name);
}

fs.rmSync(path.join(OUT, "d"), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "d"), { recursive: true });

const places = [];
const sizes = [];
let total = 0;

for (const [district, names] of [...byDistrict].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const rows = [];
  const gamtal = {};
  for (const name of names) {
    const parsed = JSON.parse(fs.readFileSync(path.join(PARSED, `${name}.json`), "utf8"));
    const book = bookOf(name);
    const bi = BOOKS.indexOf(book);
    const kind = parsed.kind;
    let prev = null;
    for (const r of parsed.rows) {
      const rates = mapRates(kind, r.rates);
      // A continuation: a rate-less, category-less fragment of a number list
      // that the PDF wrapped onto its own row.
      if (r.category === null && !Object.keys(rates).length && !r.others && prev &&
          prev.bi === bi && prev.taluka === r.taluka && prev.area === r.area) {
        prev.numbers = prev.numbers ? `${prev.numbers}, ${r.numbers}` : r.numbers;
        report.merged.push(`${book} ${r.taluka}/${r.area} page ${r.page}`);
        continue;
      }
      prev = {
        bi, taluka: r.taluka, area: r.area, tp: tpOf(r.area), zone: r.zone ?? "",
        kind: r.numberKind ?? null, numbers: r.numbers ?? "", others: r.others ? 1 : 0,
        rates, category: r.category ?? null, page: r.page,
      };
      rows.push(prev);
    }
    for (const v of parsed.villages ?? []) {
      const g = {};
      if (typeof v.gamtal?.residential === "number") g.residential = v.gamtal.residential;
      if (typeof v.gamtal?.commercial === "number") g.commercial = v.gamtal.commercial;
      const key = `${v.taluka}|${v.area}`;
      const old = gamtal[key];
      if (old) {
        const same = old.g.residential === g.residential && old.g.commercial === g.commercial;
        if (!same) {
          report.gamtalConflicts.push(`${district} ${key}: ${JSON.stringify(old.g)} page ${old.page} vs ${JSON.stringify(g)} page ${v.page}; kept the higher`);
          // keep the higher pair: residential first, then commercial
          const higher = (g.residential ?? 0) > (old.g.residential ?? 0) ||
            ((g.residential ?? 0) === (old.g.residential ?? 0) && (g.commercial ?? 0) > (old.g.commercial ?? 0));
          if (!higher) continue;
        }
      }
      gamtal[key] = { g, page: v.page };
    }
  }

  // Group rows by place (book, taluka, area), in order of first appearance.
  const groups = new Map();
  for (const r of rows) {
    const key = `${r.bi}|${r.taluka}|${r.area}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const ordered = [];
  for (const g of groups.values()) {
    places.push([district, g[0].bi, g[0].taluka, g[0].area, g[0].tp, g.length]);
    ordered.push(...g);
  }
  for (const k of Object.keys(gamtal)) gamtal[k] = gamtal[k].g;
  // Villages with only a gamtal rate have no rows; they are still places, with count 0.
  for (const key of Object.keys(gamtal)) {
    const [taluka, ...rest] = key.split("|");
    const area = rest.join("|");
    if (!groups.has(`${BOOKS.indexOf("na")}|${taluka}|${area}`)) {
      places.push([district, BOOKS.indexOf("na"), taluka, area, tpOf(area), 0]);
    }
  }
  total += ordered.length;

  for (const r of ordered) {
    for (const t of r.numbers.split(", ")) {
      if (/TO/.test(t) && !/^\d+ TO \d+$/.test(t)) {
        // Ranges of lettered or sub-numbered survey numbers ("1033/A1 TO
        // 1033/A6") are common and well formed; only count them. Anything
        // else with TO in it is listed.
        // Rural books print "-/187TO190": a range with a "-/" lead and no spaces.
        const bare = t.replace(/^-\/\s*/, "");
        if (/^\d+\s*TO\s*\d+$/.test(bare) || /^\S+ TO \S+$/.test(bare)) { report.altRanges++; continue; }
        report.badTo.push(`${district} ${BOOKS[r.bi]} ${r.taluka}/${r.area} page ${r.page}: ${t}`);
      }
    }
  }

  const json = JSON.stringify({
    v: 1, district,
    rows: ordered.map((r) => [r.bi, r.taluka, r.area, r.tp, r.zone, r.kind, r.numbers,
      r.others, r.rates, r.category, r.page]),
    gamtal,
  });
  const file = path.join(OUT, "d", `${district}.json`);
  fs.writeFileSync(file, json);
  sizes.push([`d/${district}.json`, Buffer.byteLength(json), zlib.gzipSync(json).length]);
}

const indexJson = JSON.stringify({ v: 1, places });
fs.writeFileSync(path.join(OUT, "index.json"), indexJson);
sizes.unshift(["index.json", Buffer.byteLength(indexJson), zlib.gzipSync(indexJson).length]);

const lines = [
  `merged: ${report.merged.length}`,
  ...report.merged.map((m) => `  ${m}`),
  "",
  `number tokens with TO that are not "<int> TO <int>" but are ranges like "-/187TO190" or "1033/A1 TO 1033/A6" (counted only): ${report.altRanges}`,
  `number tokens with TO that are neither (listed): ${report.badTo.length}`,
  ...report.badTo.map((m) => `  ${m}`),
  "",
  `gamtal conflicts (same village printed twice with different rates): ${report.gamtalConflicts.length}`,
  ...report.gamtalConflicts.map((m) => `  ${m}`),
  "",
  `rows: ${total}   places: ${places.length}`,
  "sizes (bytes raw / gzip):",
  ...sizes.map(([n, raw, gz]) => `  ${n}  ${raw} / ${gz}`),
  "",
];
fs.writeFileSync(path.join(OUT, "build-report.txt"), lines.join("\n"));
console.log(lines.slice(0, 1).join(""), `rows ${total} places ${places.length}`);
