/**
 * Renders the DSIRDA TP scheme PDFs into the web assets under
 * public/maps/dholera/. macOS only (CoreGraphics via swift); run by hand
 * when a map changes — the site build never runs it. See README.md.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(ROOT, "public/maps/dholera");
const TILE = 2000;
const PREVIEW_WIDTH = 1600;

/*
 * Per plan: render scale (PDF points → px), rotation (DTPS-1 and DTPS-2 are
 * drawn sideways on portrait sheets), the width the render is cut at, and a
 * dense plot area for the share image (in fullWidth pixels). Scale and width
 * were chosen by checking that plot numbers stay legible: the A1 sheets need
 * 8000 px, the A4 DTPS-1 sheet 8000 px from a 10× render, and the denser A3
 * DTPS-2 sheet 18000 px.
 */
const R = "reference/dholera-map";
const tp = (n, variant = "") => ({
  base: `dholera-tp-scheme-${n}${variant ? `-${variant}` : ""}-map`,
  pdfOut: `dholera-draft-tp-scheme-${n}-${variant || "op-fp"}-map.pdf`,
});
// The larger DSIRDA sheets (TPS 3–6 from the 2012 publication, ~3700 pt
// wide once turned) need 12000 px for plot numbers to stay legible; a 6000
// px mid level keeps middle zooms to a few tiles.
const WIDE = { scale: 4, fullWidth: 12000, midWidth: 6000 };

const SCHEMES = [
  { id: "1", ...tp(1), pdf: `${R}/OP-FP-Plan-DTPS-1.pdf`, scale: 10, rotate: -90, fullWidth: 8000,
    share: "Dholera TP Scheme 1 Map (Draft)", shareCrop: { left: 2600, top: 1900, width: 2400, height: 960 } },
  { id: "2", ...tp(2), pdf: `${R}/OP-FP-Plan-DTPS-2.pdf`, scale: 16, rotate: -90, fullWidth: 18000, midWidth: 8000,
    share: "Dholera TP Scheme 2 Map (Draft)", shareCrop: { left: 6750, top: 5400, width: 2400, height: 960 },
    // The TP master page's link preview: TPS-2 covers Dholera village itself.
    masterShare: "Dholera TP Scheme Maps — TPS 1 to 6" },
  { id: "3", ...tp(3), pdf: `${R}/DSIRDA_Draft_TPS-3_Plan3_OP_FP.pdf`, scale: 5, rotate: 0, fullWidth: 8000,
    share: "Dholera TP Scheme 3 Map (Draft)", shareCrop: { left: 4300, top: 1900, width: 2400, height: 960 } },
  { id: "4", ...tp(4), pdf: `${R}/03_Draft_TP_Schemes_DTPS-3-4/DTPS-4-OP-FP-PLAN.pdf`, rotate: -90, ...WIDE,
    share: "Dholera TP Scheme 4 Map (Draft)" },
  { id: "5", ...tp(5), pdf: `${R}/DSIRDA_Draft_TPS-5_Plan3_OP_FP.pdf`, scale: 5, rotate: 0, fullWidth: 8000,
    share: "Dholera TP Scheme 5 Map (Draft)", shareCrop: { left: 2600, top: 1700, width: 2400, height: 960 } },
  { id: "6", ...tp(6), pdf: `${R}/04_Draft_TP_Schemes_DTPS-5-6/DTPS-6-OP-FP-PLAN.pdf`, rotate: 90, ...WIDE,
    share: "Dholera TP Scheme 6 Map (Draft)" },
  // The separate original plot (OP) and final plot (FP) plans.
  { id: "1-fp", ...tp(1, "fp"), pdf: `${R}/05_Sanctioned_DTPS_1-2-3/FP-Plan-DTPS-1.pdf`, scale: 10, rotate: 90, fullWidth: 8000 },
  { id: "3-op", ...tp(3, "op"), pdf: `${R}/03_Draft_TP_Schemes_DTPS-3-4/DTPS-3-OP-PLAN.pdf`, rotate: -90, ...WIDE },
  { id: "3-fp", ...tp(3, "fp"), pdf: `${R}/03_Draft_TP_Schemes_DTPS-3-4/DTPS-3-FP-PLAN.pdf`, rotate: -90, ...WIDE },
  { id: "4-fp", ...tp(4, "fp"), pdf: `${R}/03_Draft_TP_Schemes_DTPS-3-4/DTPS-4-FP-PLAN.pdf`, rotate: -90, ...WIDE },
  { id: "5-op", ...tp(5, "op"), pdf: `${R}/04_Draft_TP_Schemes_DTPS-5-6/DTPS-5-OP-PLAN.pdf`, rotate: -90, ...WIDE },
  { id: "5-fp", ...tp(5, "fp"), pdf: `${R}/04_Draft_TP_Schemes_DTPS-5-6/DTPS-5-FP-PLAN.pdf`, rotate: -90, ...WIDE },
  { id: "6-op", ...tp(6, "op"), pdf: `${R}/04_Draft_TP_Schemes_DTPS-5-6/DTPS-6-OP-PLAN.pdf`, rotate: 90, ...WIDE },
  { id: "6-fp", ...tp(6, "fp"), pdf: `${R}/04_Draft_TP_Schemes_DTPS-5-6/DTPS-6-FP-PLAN.pdf`, rotate: -90, ...WIDE },
  // The Development Plan's proposed land-use map, cut to the drawing so
  // most of the border stamp falls away (crop in fractions of the turned
  // render).
  { id: "dp", base: "dholera-development-plan-land-use-map", pdfOut: "dholera-development-plan-land-use-map.pdf",
    pdf: `${R}/02_Final_Development_Plan/Final_Proposed_Land_Use_Plan.pdf`, scale: 10, rotate: -90,
    fullWidth: 10000, midWidth: 6000, crop: { left: 0.045, top: 0.036, width: 0.93, height: 0.925 }, share: "Dholera Development Plan — Land Use Map" },
];

// `node build.mjs 4 6 dp` renders only those; no arguments renders all.
const only = process.argv.slice(2);
const selected = only.length ? SCHEMES.filter((s) => only.includes(s.id)) : SCHEMES;
if (only.length && selected.length !== only.length) throw new Error(`unknown id in ${only.join(" ")}`);

sharp.cache(false);
const big = (input) => sharp(input, { limitInputPixels: false });
const tmp = mkdtempSync(join(tmpdir(), "tp-maps-"));
mkdirSync(OUT, { recursive: true });

try {
  for (const { id, base, pdfOut, pdf, scale, rotate, fullWidth: width, midWidth, share, shareCrop, masterShare, crop } of selected) {
    const raw = join(tmp, `${base}.png`);
    execFileSync("swift", [join(ROOT, "scripts/render-tp-maps/render-pdf.swift"), join(ROOT, pdf), raw, String(scale)]);

    let turned = big(await big(raw).rotate(rotate).png({ compressionLevel: 1 }).toBuffer());
    if (crop) {
      const { width: w, height: h } = await turned.metadata();
      turned = big(await turned.extract({
        left: Math.round(crop.left * w), top: Math.round(crop.top * h),
        width: Math.round(crop.width * w), height: Math.round(crop.height * h),
      }).png({ compressionLevel: 1 }).toBuffer());
    }
    const full = await turned.resize({ width }).png({ compressionLevel: 1 })
      .toBuffer({ resolveWithObject: true });
    const { width: fullWidth, height: fullHeight } = full.info;

    const preview = await big(full.data).resize({ width: PREVIEW_WIDTH }).webp({ quality: 75 })
      .toFile(join(OUT, `${base}.webp`));

    const { cols, rows } = await writeTiles(full.data, fullWidth, fullHeight, join(OUT, `${base}-tiles`));

    // A coarser level for dense renders, so middle zooms never mount dozens
    // of full-size tiles (see pickLevel in lib/tp-map/tiles.ts).
    let mid = null;
    if (midWidth) {
      const m = await big(full.data).resize({ width: midWidth }).png({ compressionLevel: 1 })
        .toBuffer({ resolveWithObject: true });
      mid = { fullWidth: m.info.width, fullHeight: m.info.height,
        ...(await writeTiles(m.data, m.info.width, m.info.height, join(OUT, `${base}-tiles-${midWidth}`))) };
    }

    copyFileSync(join(ROOT, pdf), join(OUT, pdfOut));

    if (share) {
      // Without a chosen crop, the middle of the sheet at the same 2.5 : 1.
      const cropBox = shareCrop ?? (() => {
        const w = Math.round(fullWidth * 0.3);
        const h = Math.round(w * 0.4);
        return { left: Math.round((fullWidth - w) / 2), top: Math.round((fullHeight - h) / 2), width: w, height: h };
      })();
      await shareImage(full.data, cropBox, share, join(OUT, `${base.replace(/-map$/, "")}-share.jpg`));
      if (masterShare) await shareImage(full.data, cropBox, masterShare, join(OUT, "dholera-tp-scheme-maps-share.jpg"));
    }

    console.log(JSON.stringify({
      id, fullWidth, fullHeight, cols, rows,
      previewWidth: preview.width, previewHeight: preview.height, mid,
    }));
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

/** Cuts a render into TILE-px WebP tiles named `<row>-<col>.webp`. */
async function writeTiles(png, width, height, dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  const cols = Math.ceil(width / TILE);
  const rows = Math.ceil(height / TILE);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const left = col * TILE;
      const top = row * TILE;
      await big(png)
        .extract({ left, top, width: Math.min(TILE, width - left), height: Math.min(TILE, height - top) })
        .webp({ quality: 70 })
        .toFile(join(dir, `${row}-${col}.webp`));
    }
  }
  return { cols, rows };
}

/** 1200 × 630 crop of a dense plot area with a title band, for link previews. */
async function shareImage(fullPng, crop, title, file) {
  const band = Buffer.from(`<svg width="1200" height="150" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="150" fill="#161513"/>
    <text x="48" y="70" font-family="Helvetica, Arial, sans-serif" font-size="44" font-weight="700" fill="#f6f4f0">${title.replace(/&/g, "&amp;")}</text>
    <text x="48" y="118" font-family="Helvetica, Arial, sans-serif" font-size="28" fill="#fe5545">advkrupalsavjani.in</text>
  </svg>`);
  const image = await big(fullPng).extract(crop).resize({ width: 1200, height: 480 }).png().toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } })
    .composite([{ input: image, top: 0, left: 0 }, { input: band, top: 480, left: 0 }])
    .jpeg({ quality: 80 })
    .toFile(file);
}
