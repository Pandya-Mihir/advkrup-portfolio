/**
 * Turns the Government of Gujarat village maps in reference/dholera-map/
 * into the web assets under public/maps/dholera/villages/. The maps are
 * small JPEGs (1587 × 1123), so there is no PDF render and no tiling: each
 * gets a WebP for the viewer, a thumbnail, the original JPEG as the
 * download and a link-preview image. Run by hand; the output is committed.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const SRC = join(ROOT, "reference/dholera-map");
const OUT = join(ROOT, "public/maps/dholera/villages");

// slug → page name, source file name (the source site's spelling).
const VILLAGES = [
  ["ambli", "Ambli", "Ambali"],
  ["bavaliyari", "Bavaliyari", "Bavliyari"],
  ["bhadiyad", "Bhadiyad", "Bhadiyad"],
  ["bhangadh", "Bhangadh", "Bhangadh"],
  ["bhimtalav", "Bhimtalav", "Bhimtalav"],
  ["cher", "Cher", "Cher"],
  ["dholera", "Dholera", "Dholera"],
  ["gogla", "Gogla", "Gogla"],
  ["gorasu", "Gorasu", "Gorasu"],
  ["hebatpur", "Hebatpur", "Hebatpur"],
  ["kadipur", "Kadipur", "Kadipur"],
  ["khun", "Khun", "Khun"],
  ["mahadevpura", "Mahadevpura", "Mahadevpura"],
  ["mingalpur", "Mingalpur", "Mingalpur"],
  ["mundi", "Mundi", "Mundi"],
  ["otariya", "Otariya", "Ottariya"],
];

// The drawing area: right of the header, left of the index map and above
// the footer note, and left of the scale bar (whose height varies by map).
// The share crop is searched for inside it.
const AREA = { left: 120, top: 110, right: 1150, bottom: 1000 };
const CROP = { width: 900, height: 360 };

mkdirSync(OUT, { recursive: true });

for (const [slug, name, file] of VILLAGES) {
  const src = join(SRC, `Dholera_SIR_Village_Map_${file}.jpg`);
  const base = join(OUT, `dholera-${slug}-village-map`);
  const info = await sharp(src).webp({ quality: 85 }).toFile(`${base}.webp`);
  await sharp(src).resize({ width: 480 }).webp({ quality: 80 }).toFile(`${base}-thumb.webp`);
  writeFileSync(`${base}.jpg`, withoutApp11(readFileSync(src)));
  const crop = await densest(src);
  await shareImage(src, crop, `${name} Village Map — Dholera SIR`, `${base}-share.jpg`);
  if (slug === "dholera") {
    await shareImage(src, crop, "Dholera SIR Village Maps", join(OUT, "dholera-village-maps-share.jpg"));
  }
  console.log(JSON.stringify({ slug, width: info.width, height: info.height, crop }));
}

/**
 * The JPEG with its APP11 segments dropped and nothing else touched. The
 * copies we were given carry a C2PA content-credentials manifest (APP11)
 * from the tool that downloaded them; served as-is, a credentials checker
 * would report the Government map as possibly AI-modified.
 */
function withoutApp11(jpeg) {
  const parts = [jpeg.subarray(0, 2)];
  let i = 2;
  while (i < jpeg.length && jpeg[i] === 0xff) {
    const marker = jpeg[i + 1];
    // Start of scan: the rest is image data.
    if (marker === 0xda) return Buffer.concat([...parts, jpeg.subarray(i)]);
    const end = i + 2 + jpeg.readUInt16BE(i + 2);
    if (marker !== 0xeb) parts.push(jpeg.subarray(i, end));
    i = end;
  }
  throw new Error("not a baseline JPEG: no start-of-scan marker");
}

/** The CROP-sized window inside AREA with the most ink: parcels, not blank land. */
async function densest(src) {
  const { data, info } = await sharp(src).greyscale().raw().toBuffer({ resolveWithObject: true });
  const step = 20;
  let best = { left: AREA.left, top: AREA.top, ink: -1 };
  for (let top = AREA.top; top + CROP.height <= AREA.bottom; top += step) {
    for (let left = AREA.left; left + CROP.width <= AREA.right; left += step) {
      let ink = 0;
      for (let y = top; y < top + CROP.height; y += 4) {
        for (let x = left; x < left + CROP.width; x += 4) if (data[y * info.width + x] < 128) ink++;
      }
      if (ink > best.ink) best = { left, top, ink };
    }
  }
  return { left: best.left, top: best.top, ...CROP };
}

/** 1200 × 630 link preview: the crop above a title band (as build.mjs). */
async function shareImage(src, crop, title, file) {
  const band = Buffer.from(`<svg width="1200" height="150" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="150" fill="#161513"/>
    <text x="48" y="70" font-family="Helvetica, Arial, sans-serif" font-size="44" font-weight="700" fill="#f6f4f0">${title.replace(/&/g, "&amp;")}</text>
    <text x="48" y="118" font-family="Helvetica, Arial, sans-serif" font-size="28" fill="#fe5545">advkrupalsavjani.in</text>
  </svg>`);
  const image = await sharp(src).extract(crop).resize({ width: 1200, height: 480 }).png().toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } })
    .composite([{ input: image, top: 0, left: 0 }, { input: band, top: 480, left: 0 }])
    .jpeg({ quality: 80 })
    .toFile(file);
}
