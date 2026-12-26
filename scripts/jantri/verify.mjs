#!/usr/bin/env node
/**
 * Cross-checks a book's extracted text against an OCR of the same pages.
 *
 *   node scripts/jantri/verify.mjs AHMEDABAD__AMC-Corporation-AUDA-REVENUEandTP
 *
 * The Ahmedabad AMC/AUDA book is decoded from glyph names (extract.mjs); an
 * error in that decoding would show here as OCR lines that read differently.
 * Only lines of English text, digits and punctuation are compared, since the
 * OCR reads no Gujarati. Prints the agreement rate and every disagreement.
 *
 * Reads reference/jantri/items/<name>.jsonl and reference/jantri/ocr/<name>.jsonl.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = new URL("../../reference/jantri/", import.meta.url).pathname;
const name = process.argv[2];
const read = async (dir) =>
  (await readFile(join(ROOT, dir, `${name}.jsonl`), "utf8")).trim().split("\n").map((l) => JSON.parse(l));
const pages = new Map((await read("items")).map((p) => [p.page, p]));
const ocr = await read("ocr");

// Vision sometimes reads Latin capitals as their Cyrillic or Greek twins.
const twins = { А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X", Α: "A", Β: "B", Ε: "E", Μ: "M", Ο: "O" };
const norm = (s) => [...s].map((c) => twins[c] ?? c).join("");

// Compared per page as multisets of tokens (runs of letters or digits), so
// a line the OCR splits or joins differently from the PDF still matches.
// Only the table body is compared: everything below the row of column
// numbers. Above it are the Gujarati headings, which the OCR reads as noise.
const tokens = (s) => norm(s).toUpperCase().match(/[A-Z]+|[0-9]+/g) ?? [];
const count = (list) => list.reduce((m, t) => m.set(t, (m.get(t) ?? 0) + 1), new Map());
const bodyTop = (page) => {
  const marks = page.items.filter((it) => /^[!Z#$5&*(]$/.test(it[0].trim()));
  return marks.length >= 4 ? Math.max(...marks.map((it) => it[3])) + 4 : 195;
};

let pdfTotal = 0, ocrTotal = 0, missing = 0, extra = 0;
const diffs = [];
for (const o of ocr) {
  const page = pages.get(o.page);
  const top = bodyTop(page);
  const pdf = count(page.items.filter((it) => it[3] > top).flatMap((it) => tokens(it[0])));
  const seen = count(o.lines.filter((l) => l[4] > top + 2 && l[5] >= 0.3).flatMap(([t]) => tokens(t)));
  const onlyPdf = [], onlyOcr = [];
  for (const [t, n] of pdf) { pdfTotal += n; const d = n - (seen.get(t) ?? 0); if (d > 0) onlyPdf.push(d > 1 ? `${t}×${d}` : t); }
  for (const [t, n] of seen) { ocrTotal += n; const d = n - (pdf.get(t) ?? 0); if (d > 0) onlyOcr.push(d > 1 ? `${t}×${d}` : t); }
  missing += onlyPdf.length;
  extra += onlyOcr.length;
  if (onlyPdf.length || onlyOcr.length) diffs.push(`p${o.page}: PDF only [${onlyPdf.join(" ")}] OCR only [${onlyOcr.join(" ")}]`);
}
console.log(`${name}: ${pdfTotal} PDF tokens, ${ocrTotal} OCR tokens; ${diffs.length} pages differ (${missing} PDF-only and ${extra} OCR-only entries)`);
for (const d of diffs) console.log("  " + d);
