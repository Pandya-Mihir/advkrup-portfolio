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
const SCALE = 5; // 2384 pt × 5 ≈ 11920 px: plot numbers survive the downscale.
const FULL_WIDTH = 8000;
const TILE = 2000;
const PREVIEW_WIDTH = 1600;

const SCHEMES = [
  { n: 3, pdf: "reference/dholera-map/DSIRDA_Draft_TPS-3_Plan3_OP_FP.pdf" },
  { n: 5, pdf: "reference/dholera-map/DSIRDA_Draft_TPS-5_Plan3_OP_FP.pdf" },
];

sharp.cache(false);
const big = (input) => sharp(input, { limitInputPixels: false });
const tmp = mkdtempSync(join(tmpdir(), "tp-maps-"));
mkdirSync(OUT, { recursive: true });

try {
  for (const { n, pdf } of SCHEMES) {
    const base = `dholera-tp-scheme-${n}-map`;
    const raw = join(tmp, `${base}.png`);
    execFileSync("swift", [join(ROOT, "scripts/render-tp-maps/render-pdf.swift"), join(ROOT, pdf), raw, String(SCALE)]);

    const full = await big(raw).resize({ width: FULL_WIDTH }).png().toBuffer({ resolveWithObject: true });
    const { width: fullWidth, height: fullHeight } = full.info;

    const preview = await big(full.data).resize({ width: PREVIEW_WIDTH }).webp({ quality: 75 })
      .toFile(join(OUT, `${base}.webp`));

    const tilesDir = join(OUT, `${base}-tiles`);
    rmSync(tilesDir, { recursive: true, force: true });
    mkdirSync(tilesDir);
    const cols = Math.ceil(fullWidth / TILE);
    const rows = Math.ceil(fullHeight / TILE);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const left = col * TILE;
        const top = row * TILE;
        await big(full.data)
          .extract({ left, top, width: Math.min(TILE, fullWidth - left), height: Math.min(TILE, fullHeight - top) })
          .webp({ quality: 70 })
          .toFile(join(tilesDir, `${row}-${col}.webp`));
      }
    }

    copyFileSync(join(ROOT, pdf), join(OUT, `dholera-draft-tp-scheme-${n}-op-fp-map.pdf`));

    if (n === 3) await shareImage(full.data, join(OUT, "dholera-tp-scheme-3-share.jpg"));

    console.log(JSON.stringify({
      scheme: n, fullWidth, fullHeight, cols, rows,
      previewWidth: preview.width, previewHeight: preview.height,
    }));
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

/** 1200 × 630 crop of a dense plot area with a title band, for link previews. */
async function shareImage(fullPng, file) {
  const band = Buffer.from(`<svg width="1200" height="150" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="150" fill="#161513"/>
    <text x="48" y="70" font-family="Helvetica, Arial, sans-serif" font-size="44" font-weight="700" fill="#f6f4f0">Dholera TP Scheme Map — TPS-3 &amp; TPS-5 (Draft)</text>
    <text x="48" y="118" font-family="Helvetica, Arial, sans-serif" font-size="28" fill="#fe5545">advkrupalsavjani.in</text>
  </svg>`);
  // Centre of TPS-3 (around sub-scheme 3C-1), where the plot grid is densest.
  const crop = await big(fullPng).extract({ left: 4300, top: 1900, width: 2400, height: 960 })
    .resize({ width: 1200, height: 480 }).png().toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } })
    .composite([{ input: crop, top: 0, left: 0 }, { input: band, top: 480, left: 0 }])
    .jpeg({ quality: 80 })
    .toFile(file);
}
