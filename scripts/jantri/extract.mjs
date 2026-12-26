#!/usr/bin/env node
/**
 * Pulls every text item out of the jantri PDFs with its position and font.
 *
 *   node scripts/jantri/extract.mjs [file.pdf ...]   (default: every PDF)
 *
 * Writes reference/jantri/items/<name>.jsonl, one line per page:
 *   {"page":1,"w":612,"h":792,"items":[[str, font, x, y, width, size], ...]}
 * x and y are the item's left edge and baseline in points from the top-left.
 *
 * In most books the strings are plain ASCII (the Gujarati headings in a
 * legacy font's ASCII codes). The Ahmedabad AMC/AUDA book instead embeds
 * per-page font subsets whose codes mean nothing on their own; each font's
 * /Encoding /Differences names the glyph behind every code, as `/g36` or as
 * `/;` followed by that many `#` signs. Either form is the TrueType glyph
 * number in the standard Mac glyph order, where glyph n is ASCII n + 29
 * (3 is space, 19 is "0", 36 is "A"). Those codes are decoded here, so every
 * book comes out as the same kind of text; verify.mjs checks the AMC result
 * against an OCR of the pages.
 *
 * The headings are drawn four times over to fake bold; repeats of an item
 * within half a point are dropped.
 */
import { mkdir, writeFile, readdir } from "node:fs/promises";
import { basename, join } from "node:path";
import { getDocument, OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

const ROOT = new URL("../../reference/jantri/", import.meta.url).pathname;
const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : (await readdir(join(ROOT, "pdf"))).filter((f) => f.endsWith(".pdf")).map((f) => join(ROOT, "pdf", f));

await mkdir(join(ROOT, "items"), { recursive: true });
const r1 = (n) => Math.round(n * 10) / 10;

/** Glyph number behind a Differences name, or null if it is not one of ours. */
function glyphNumber(name) {
  if (typeof name !== "string") return null;
  if (/^g\d+$/.test(name)) return Number(name.slice(1));
  if (/^;#+$/.test(name)) return name.length - 1;
  return null;
}

const hasGlyphNames = (font) => !!font?.differences?.some((n) => glyphNumber(n) !== null);

/**
 * Text runs read straight from the page's drawing commands, for books whose
 * fonts use glyph-number names. pdf.js's text layer cannot be used there: it
 * turns code 32 into a space whatever glyph it names, and adds spaces of its
 * own at gaps, so neither survives decoding. Each show-text command becomes
 * one item, its position tracked through the text and line matrices.
 */
function itemsFromOps(ops, page, height) {
  const items = [];
  let font = null, fontName = "", size = 0;
  let tm = [1, 0, 0, 1, 0, 0], lm = tm, cs = 0, ws = 0, hs = 1, leading = 0;
  const move = (tx, ty) => {
    tm = lm = [lm[0], lm[1], lm[2], lm[3], lm[4] + tx * lm[0] + ty * lm[2], lm[5] + tx * lm[1] + ty * lm[3]];
  };
  for (let i = 0; i < ops.fnArray.length; i++) {
    const fn = ops.fnArray[i], a = ops.argsArray[i];
    if (fn === OPS.beginText) tm = lm = [1, 0, 0, 1, 0, 0];
    else if (fn === OPS.setFont) {
      fontName = a[0];
      size = a[1];
      font = page.commonObjs.has(fontName) ? page.commonObjs.get(fontName) : null;
    } else if (fn === OPS.setTextMatrix) tm = lm = a.slice(0, 6);
    else if (fn === OPS.moveText) move(a[0], a[1]);
    else if (fn === OPS.setLeadingMoveText) { leading = -a[1]; move(a[0], a[1]); }
    else if (fn === OPS.setLeading) leading = a[0];
    else if (fn === OPS.nextLine) move(0, -leading);
    else if (fn === OPS.setCharSpacing) cs = a[0];
    else if (fn === OPS.setWordSpacing) ws = a[0];
    else if (fn === OPS.setHScale) hs = a[0] / 100;
    else if (fn === OPS.showText || fn === OPS.nextLineShowText || fn === OPS.nextLineSetSpacingShowText) {
      let glyphs = a[0];
      if (fn === OPS.nextLineSetSpacingShowText) { ws = a[0]; cs = a[1]; glyphs = a[2]; }
      if (fn !== OPS.showText) move(0, -leading);
      // A wide gap inside one run separates table cells: each becomes an item.
      let x0 = tm[4], start = 0, adv = 0, str = "";
      const flush = () => {
        if (str.trim()) items.push({ str, fontName, x: x0 + start * tm[0], y: height - tm[5], width: (adv - start) * tm[0], size: size * Math.abs(tm[3]) });
        str = "";
        start = adv;
      };
      for (const g of glyphs) {
        if (typeof g === "number") {
          const gap = -(g / 1000) * size * hs;
          if (gap > size * 0.8) { flush(); start = adv + gap; }
          adv += gap;
          continue;
        }
        const n = glyphNumber(font?.differences?.[g.originalCharCode]);
        const ch = hasGlyphNames(font) ? (n === null ? "\uFFFD" : String.fromCharCode(n + 29)) : (g.unicode ?? "");
        str += ch;
        adv += ((g.width / 1000) * size + cs + (ch === " " ? ws : 0)) * hs;
      }
      flush();
      tm = [tm[0], tm[1], tm[2], tm[3], x0 + adv * tm[0], tm[5] + adv * tm[1]];
    }
  }
  return items;
}

for (const file of files) {
  const doc = await getDocument({ url: file, verbosity: 0, fontExtraProperties: true }).promise;
  const lines = [];
  let unknown = 0;
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const ops = await page.getOperatorList(); // also loads the page's fonts
    const fonts = new Set(ops.fnArray.flatMap((fn, i) => (fn === OPS.setFont ? [ops.argsArray[i][0]] : [])));
    const raw = [...fonts].some((f) => page.commonObjs.has(f) && hasGlyphNames(page.commonObjs.get(f)))
      ? itemsFromOps(ops, page, vp.height)
      : (await page.getTextContent({ disableNormalization: true })).items.map((it) => ({
          str: it.str,
          fontName: it.fontName,
          x: it.transform[4],
          y: vp.height - it.transform[5],
          width: it.width,
          size: Math.abs(it.transform[3]),
        }));
    const seen = [];
    const items = [];
    for (const it of raw) {
      if (!it.str || !it.str.trim()) continue;
      unknown += (it.str.match(/\uFFFD/g) ?? []).length;
      if (seen.some((s) => s.str === it.str && Math.abs(s.x - it.x) < 0.6 && Math.abs(s.y - it.y) < 0.6)) continue;
      seen.push(it);
      items.push([it.str, it.fontName.replace(/^g_d\d+_/, ""), r1(it.x), r1(it.y), r1(it.width), r1(it.size)]);
    }
    lines.push(JSON.stringify({ page: p, w: Math.round(vp.width), h: Math.round(vp.height), items }));
    page.cleanup();
  }
  await doc.destroy();
  const out = join(ROOT, "items", basename(file, ".pdf") + ".jsonl");
  await writeFile(out, lines.join("\n") + "\n");
  console.log(`${basename(file)}: ${lines.length} pages${unknown ? `, ${unknown} undecodable characters` : ""}`);
}
