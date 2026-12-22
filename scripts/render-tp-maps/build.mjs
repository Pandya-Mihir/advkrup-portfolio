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
const SCHEMES = [
  { n: 1, pdf: "reference/dholera-map/OP-FP-Plan-DTPS-1.pdf", scale: 10, rotate: -90, fullWidth: 8000,
    shareCrop: { left: 2600, top: 1900, width: 2400, height: 960 } },
  { n: 2, pdf: "reference/dholera-map/OP-FP-Plan-DTPS-2.pdf", scale: 16, rotate: -90, fullWidth: 18000, midWidth: 8000,
    shareCrop: { left: 6750, top: 5400, width: 2400, height: 960 } },
  { n: 3, pdf: "reference/dholera-map/DSIRDA_Draft_TPS-3_Plan3_OP_FP.pdf", scale: 5, rotate: 0, fullWidth: 8000,
    shareCrop: { left: 4300, top: 1900, width: 2400, height: 960 } },
  { n: 5, pdf: "reference/dholera-map/DSIRDA_Draft_TPS-5_Plan3_OP_FP.pdf", scale: 5, rotate: 0, fullWidth: 8000,
    shareCrop: { left: 2600, top: 1700, width: 2400, height: 960 } },
];

sharp.cache(false);
const big = (input) => sharp(input, { limitInputPixels: false });
const tmp = mkdtempSync(join(tmpdir(), "tp-maps-"));
mkdirSync(OUT, { recursive: true });

try {
  for (const { n, pdf, scale, rotate, fullWidth: width, midWidth, shareCrop } of SCHEMES) {
    const base = `dholera-tp-scheme-${n}-map`;
    const raw = join(tmp, `${base}.png`);
    execFileSync("swift", [join(ROOT, "scripts/render-tp-maps/render-pdf.swift"), join(ROOT, pdf), raw, String(scale)]);

    const full = await big(raw).rotate(rotate).resize({ width }).png({ compressionLevel: 1 })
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

    copyFileSync(join(ROOT, pdf), join(OUT, `dholera-draft-tp-scheme-${n}-op-fp-map.pdf`));

    await shareImage(full.data, shareCrop, `Dholera TP Scheme ${n} Map (Draft)`, join(OUT, `dholera-tp-scheme-${n}-share.jpg`));
    // The master page's link preview: TPS-2 covers Dholera village itself.
    if (n === 2) {
      await shareImage(full.data, shareCrop, "Dholera TP Scheme Maps — TPS 1, 2, 3 & 5",
        join(OUT, "dholera-tp-scheme-maps-share.jpg"));
    }

    console.log(JSON.stringify({
      scheme: n, fullWidth, fullHeight, cols, rows,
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
