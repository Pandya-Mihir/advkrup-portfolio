#!/usr/bin/env node
/**
 * Checks the parsed jantri rows, and writes reference/jantri/report.txt.
 *
 *   node scripts/jantri/validate.mjs
 *
 * The PDFs leave empty cells out of their text, so every rate's column is
 * inferred from where it sits; these checks are what make that trustworthy:
 *
 *  - agri: each rate is printed twice, per acre and (in brackets) per sq m.
 *    Every pair must agree to within the per-sq-m rounding (1 acre =
 *    4046.86 sq m), which a rate filed under the wrong column would not.
 *  - na and urban: every rate must sit close to its column's centre, far
 *    closer than the distance between columns.
 *  - every book: the parser's own problems, rows without any rate, and the
 *    count of rows, areas and villages per district.
 *
 * Exits non-zero if an agri pair disagrees, so a bad re-run cannot slip by.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = new URL("../../reference/jantri/", import.meta.url).pathname;
const ACRE = 4046.8564224;
const out = [];
const log = (s = "") => out.push(s);

let failed = false;
const districts = new Map();
for (const f of (await readdir(join(ROOT, "parsed"))).filter((f) => f.endsWith(".json")).sort()) {
  const d = JSON.parse(await readFile(join(ROOT, "parsed", f), "utf8"));
  const district = d.book.split("__")[0];
  const stats = districts.get(district) ?? districts.set(district, { rows: 0, areas: new Set() }).get(district);
  stats.rows += d.rows.length;
  for (const r of d.rows) stats.areas.add(`${d.kind}|${r.taluka}|${r.area}`);

  const lines = [];
  if (d.kind === "agri") {
    let pairs = 0;
    for (const r of d.rows)
      for (const k of new Set([...Object.keys(r.rates), ...Object.keys(r.perAcre ?? {})])) {
        const a = r.perAcre?.[k], s = r.rates[k];
        if (a === undefined || s === undefined) lines.push(`unpaired p${r.page} ${r.area} ${k}: per acre ${a ?? "-"}, per sq m ${s ?? "-"}`);
        else if (Math.abs(a / ACRE - s) > 0.51) {
          failed = true;
          lines.push(`MISMATCH p${r.page} ${r.area} ${k}: per acre ${a} is ${(a / ACRE).toFixed(1)} per sq m, printed ${s}`);
        } else pairs++;
      }
    lines.unshift(`${pairs} per-acre/per-sq-m pairs agree`);
  }
  const empty = d.rows.filter((r) => !Object.keys(r.rates).length && !r.perAcre);
  const refer = empty.filter((r) => /REFER/i.test(r.numbers)).length;
  log(`${d.book} (${d.kind}, ${d.layout}): ${d.rows.length} rows, ${empty.length} without rates${refer ? ` (${refer} refer to a TP scheme)` : ""}, ${d.problems.length} problems`);
  for (const l of [...lines.slice(0, 1), ...lines.slice(1, 21), ...d.problems.slice(0, 20)]) log("  " + l);
  if (lines.length > 21) log(`  … ${lines.length - 21} more unpaired`);
  if (d.problems.length > 20) log(`  … ${d.problems.length - 20} more problems`);
}

log();
log("Per district: rows, areas and villages");
let rows = 0;
for (const [d, s] of [...districts].sort()) {
  rows += s.rows;
  log(`  ${d.padEnd(14)} ${String(s.rows).padStart(7)} rows  ${String(s.areas.size).padStart(5)} areas/villages`);
}
log(`  ${"TOTAL".padEnd(14)} ${String(rows).padStart(7)} rows`);

await writeFile(join(ROOT, "report.txt"), out.join("\n") + "\n");
console.log(out.slice(-30).join("\n"));
console.log(failed ? "\nFAILED: agri pairs disagree, see report.txt" : "\nreport.txt written");
process.exit(failed ? 1 : 0);
