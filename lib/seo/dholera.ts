import type { SiteFaq } from "./faqs";
import type { TileGrid } from "../tp-map/tiles";

/**
 * The Dholera TP scheme map pages — the master page `/dholera-tp-scheme-map`
 * and one page per hosted scheme at `/dholera-tp-scheme-map/<slug>`.
 *
 * One record per DSIRDA town planning scheme we host a plan for. The maps
 * are rendered from DSIRDA's own OP/FP plan PDFs by
 * `scripts/render-tp-maps/build.mjs`; `grid` and `preview` hold the sizes
 * that script prints. Adding a scheme is a new record plus a re-run of the
 * script — the pages, sitemap and viewer pick it up with no other change.
 *
 * Every fact here comes from the plans' title blocks and legends or the
 * sanction notifications on dholera.gujarat.gov.in. Nothing is stated that
 * those do not say: these pages are read by buyers deciding whether to pay
 * for land. (No deduction figure or notification number is given for TPS-1
 * and TPS-2 — we have not seen those notifications.)
 *
 * Kept free of `@/` imports (type-only imports are erased) so
 * `node --test` can load it directly.
 */

/**
 * What the zoom viewer needs to show a map: a preview, the full render's
 * size, and optionally detail tiles. A map with no `tileBase` (a village
 * map, small enough to ship whole) shows its preview at every zoom.
 */
export type ZoomMap = {
  name: string;
  alt: string;
  preview: { src: string; width: number; height: number };
  grid: TileGrid;
  tileBase?: string;
  midTiles?: { grid: TileGrid; base: string };
  maxZoom?: number;
};

/** A scheme's separate original plot (OP) or final plot (FP) plan. */
export type TpPlan = { kind: "op" | "fp"; label: string; map: ZoomMap; pdf: string };

export type TpScheme = {
  id: string;
  /** URL segment of the scheme's own page; same as `id`. */
  slug: string;
  number: number;
  /** The scheme's page on the official DSIRDA site. */
  sourceUrl: string;
  name: string;
  /** <title> of the scheme's page — ≤ 60 characters. */
  title: string;
  /** The keyword-bearing H1 of the scheme's page. */
  h1: string;
  /** Meta description of the scheme's page — ≤ 160 characters. */
  description: string;
  keywords: string[];
  /** Short label shown on the map — never omitted. */
  status: string;
  statusDetail: string;
  /** Human date the draft was sanctioned. */
  sanctioned: string;
  subSchemes: string[];
  villages: { name: string; areaSqKm?: number }[];
  totalAreaSqKm?: number;
  plan: string;
  /** What the plan's own legend and drawing show, in words. */
  legendNotes: string[];
  faqs: SiteFaq[];
  preview: { src: string; width: number; height: number };
  /** The finest tile level (the full render). */
  grid: TileGrid;
  /** Folder of `<row>-<col>.webp` detail tiles for `grid`. */
  tileBase: string;
  /**
   * A coarser tile level for dense renders, mounted at middle zooms so the
   * viewer never mounts dozens of full-size tiles at once.
   */
  midTiles?: { grid: TileGrid; base: string };
  /** Overrides the width-derived zoom limit where the plan's print is small. */
  maxZoom?: number;
  /** The scheme's separate original plot and final plot plans, where we have them. */
  plans?: TpPlan[];
  pdf: string;
  /** 1200 × 630 link-preview image for the scheme's page. */
  share: string;
  alt: string;
  caption: string;
};

const MAPS = "/maps/dholera";
export const DHOLERA_PATH = "/dholera-tp-scheme-map";

/** The A1 plans (TPS-3, TPS-5) render to the same sheet size. */
const A1_GRID: TileGrid = { fullWidth: 8000, fullHeight: 5651, tileSize: 2000, cols: 4, rows: 3 };
const A1_PREVIEW = { width: 1600, height: 1130 };

const files = (n: number) => ({
  preview: `${MAPS}/dholera-tp-scheme-${n}-map.webp`,
  tileBase: `${MAPS}/dholera-tp-scheme-${n}-map-tiles`,
  pdf: `${MAPS}/dholera-draft-tp-scheme-${n}-op-fp-map.pdf`,
  share: `${MAPS}/dholera-tp-scheme-${n}-share.jpg`,
});

/** The 2012-publication sheets (TPS 3–6 plans from the gazette set), rendered 12000 px wide. */
const wide = (fullHeight: number) => ({
  grid: { fullWidth: 12000, fullHeight, tileSize: 2000, cols: 6, rows: 5 },
  mid: { fullWidth: 6000, fullHeight: Math.floor(fullHeight / 2), tileSize: 2000, cols: 3, rows: 3 },
  preview: { width: 1600, height: Math.round((1600 * fullHeight) / 12000) },
});
const WIDE_A = wide(8402); // TPS-3 and TPS-4 sheets
const WIDE_B = wide(8674); // TPS-5 and TPS-6 sheets

function tpPlan(n: number, kind: "op" | "fp", size: ReturnType<typeof wide> | null, villages: string): TpPlan {
  const base = `${MAPS}/dholera-tp-scheme-${n}-${kind}-map`;
  const what = kind === "op" ? "original plot plan (OP)" : "final plot plan (FP)";
  return {
    kind,
    label: kind === "op" ? "Original plots (OP)" : "Final plots (FP)",
    pdf: `${MAPS}/dholera-draft-tp-scheme-${n}-${kind}-map.pdf`,
    map: {
      name: `Dholera Draft TP Scheme ${n} ${what}`,
      alt: `Dholera Draft TP Scheme ${n} ${what} (DSIRDA) covering ${villages}`,
      ...(size
        ? {
            preview: { src: `${base}.webp`, ...size.preview },
            grid: size.grid,
            midTiles: { grid: size.mid, base: `${base}-tiles-6000` },
          }
        : {
            preview: { src: `${base}.webp`, width: 1600, height: 1131 },
            grid: { fullWidth: 8000, fullHeight: 5653, tileSize: 2000, cols: 4, rows: 3 },
          }),
      tileBase: `${base}-tiles`,
    },
  };
}

const FIND_YOUR_FP =
  "On the plan each holding carries three numbers: the survey number in black, the original plot (OP) number in green, and the final plot (FP) number in red. Zoom in to your village, find your survey number and read the OP and FP beside it. A survey number marked \"paiki\" or \"/P\" has been split, so it can appear in more than one place. Confirm the FP and its area against the scheme documents with DSIRDA before relying on it.";

const SANCTIONED_2012 =
  "Draft sanctioned by the Apex Authority (GIDB) on 03-10-2012 under s.48(2), GTP&UD Act 1976 and s.17(2), GSIR Act 2009.";

export const DHOLERA_SCHEMES: TpScheme[] = [
  {
    id: "tps-1",
    slug: "tps-1",
    number: 1,
    sourceUrl: "https://dholera.gujarat.gov.in/dtps1/16",
    name: "Dholera Draft TP Scheme 1",
    title: "Dholera TP Scheme 1 Map — Ambli, Kadipur, Gogla (OP/FP)",
    h1: "Dholera TP Scheme 1 Map — Ambli, Kadipur, Bhadiyad and Gogla",
    description:
      "DSIRDA's Draft TP Scheme 1 plan for Dholera: Ambli, Kadipur, Bhadiyad and Gogla, 51.41 sq km, zoomable to the final plot number.",
    keywords: [
      "dholera tp 1 map",
      "dholera tp scheme 1",
      "ambli tp scheme map",
      "kadipur dholera map",
      "gogla dholera map",
      "dholera airport tp scheme",
    ],
    status: "Draft (sanctioned)",
    statusDetail: SANCTIONED_2012,
    sanctioned: "3 October 2012",
    subSchemes: [],
    villages: [
      { name: "Ambli", areaSqKm: 35.18 },
      { name: "Kadipur", areaSqKm: 8.64 },
      { name: "Bhadiyad", areaSqKm: 0.03 },
      { name: "Gogla", areaSqKm: 7.55 },
    ],
    totalAreaSqKm: 51.41,
    plan: "Plan 3 — Original Plot & Final Plot plan (OP-FP)",
    legendNotes: [
      "A 250 m expressway corridor crosses the scheme, marked on the plan as \"250 MT. EXPRESS WAY\".",
      "An arrow marks the direction \"To Airport\", and the key map shows the proposed airport beside the scheme.",
      "The existing State Highway No. 6 and the existing Naliya road are shown.",
      "Plots marked D-N are public purpose plots allotted to DSIRDA.",
      "Drawn at 1 cm = 150 m, but marked as not to be used for measurements.",
    ],
    faqs: [
      {
        q: "Which villages does Dholera TP Scheme 1 cover?",
        a: "Parts of four villages: Ambli (35.18 sq km, about 68% of the scheme), Kadipur (8.64 sq km), Gogla (7.55 sq km) and a sliver of Bhadiyad (0.03 sq km) — 51.41 sq km in all.",
      },
      {
        q: "Is Dholera TP Scheme 1 sanctioned?",
        a: "The draft was submitted under section 48(1) of the Gujarat Town Planning and Urban Development Act, 1976 and section 17 of the Gujarat Special Investment Region Act, 2009, and the Apex Authority (GIDB) sanctioned it on 3 October 2012. The preliminary and final schemes follow the draft, and a final plot can change between stages, so check the current stage on DSIRDA's TP Scheme 1 page before relying on an FP.",
      },
      {
        q: "Where is the airport on the TP Scheme 1 map?",
        a: "The plan marks the direction \"To Airport\" with an arrow, and its key map shows the proposed airport beside the scheme. The scheme is also crossed by a 250 m expressway corridor.",
      },
      { q: "How do I find my final plot on the TP Scheme 1 map?", a: FIND_YOUR_FP },
    ],
    preview: { src: files(1).preview, width: 1600, height: 1131 },
    grid: { fullWidth: 8000, fullHeight: 5653, tileSize: 2000, cols: 4, rows: 3 },
    tileBase: files(1).tileBase,
    pdf: files(1).pdf,
    share: files(1).share,
    plans: [tpPlan(1, "fp", null, "Ambli, Kadipur, Bhadiyad and Gogla")],
    alt: "Dholera Draft TP Scheme 1 map (DSIRDA) — original plot and final plot plan covering Ambli, Kadipur, Bhadiyad and Gogla",
    caption: "Draft TP Scheme 1, Plan 3 (OP-FP). Source: DSIRDA, Gandhinagar. Not for measurement.",
  },
  {
    id: "tps-2",
    slug: "tps-2",
    number: 2,
    sourceUrl: "https://dholera.gujarat.gov.in/dtps2/17",
    name: "Dholera Draft TP Scheme 2",
    title: "Dholera TP Scheme 2 Map — Dholera, Khun, Gorasu (OP/FP)",
    h1: "Dholera TP Scheme 2 Map — Dholera, Gorasu, Khun, Rahatalav and six more villages",
    description:
      "DSIRDA's Draft TP Scheme 2 plan: 102.34 sq km across ten villages including Dholera, Gorasu, Khun and Rahatalav, zoomable to the final plot.",
    keywords: [
      "dholera tp 2 map",
      "dholera tp scheme 2",
      "dholera village tp map",
      "khun dholera map",
      "gorasu dholera map",
    ],
    status: "Draft (sanctioned)",
    statusDetail: SANCTIONED_2012,
    sanctioned: "3 October 2012",
    subSchemes: [],
    villages: [
      { name: "Kadipur", areaSqKm: 2.34 },
      { name: "Bhadiyad", areaSqKm: 9.62 },
      { name: "Gorasu", areaSqKm: 11.62 },
      { name: "Otariya", areaSqKm: 6.64 },
      { name: "Dholera", areaSqKm: 40.94 },
      { name: "Khun", areaSqKm: 10.84 },
      { name: "Bhimtalav", areaSqKm: 6.41 },
      { name: "Rahatalav", areaSqKm: 11.17 },
      { name: "Mundi", areaSqKm: 1.33 },
      { name: "Sandhida", areaSqKm: 1.43 },
    ],
    totalAreaSqKm: 102.34,
    plan: "Plan 3 — Original Plot & Final Plot plan (OP & FP)",
    legendNotes: [
      "Dholera village itself makes up 40.94 sq km — about 40% — of the scheme.",
      "The existing State Highways No. 20 and 6 and the existing Naliya road are shown.",
      "Plots marked D-N are public purpose plots.",
      "Drawn at 1 cm = 200 m, but marked as not to be used for measurements.",
    ],
    faqs: [
      {
        q: "Which villages does Dholera TP Scheme 2 cover?",
        a: "Parts of ten villages, 102.34 sq km in all: Dholera (40.94 sq km), Gorasu (11.62), Rahatalav (11.17), Khun (10.84), Bhadiyad (9.62), Otariya (6.64), Bhimtalav (6.41), Kadipur (2.34), Sandhida (1.43) and Mundi (1.33).",
      },
      {
        q: "Is Dholera TP Scheme 2 sanctioned?",
        a: "The draft was submitted under section 48(1) of the Gujarat Town Planning and Urban Development Act, 1976 and section 17 of the Gujarat Special Investment Region Act, 2009, and the Apex Authority (GIDB) sanctioned it on 3 October 2012. The preliminary and final schemes follow the draft, and a final plot can change between stages, so check the current stage on DSIRDA's TP Scheme 2 page before relying on an FP.",
      },
      {
        q: "Which roads does the TP Scheme 2 plan show?",
        a: "Its legend shows the existing State Highways No. 20 and 6 and the existing Naliya road, alongside the draft DP and TP roads the scheme lays out, each marked with its width in metres.",
      },
      { q: "How do I find my final plot on the TP Scheme 2 map?", a: FIND_YOUR_FP },
    ],
    preview: { src: files(2).preview, width: 1600, height: 1131 },
    grid: { fullWidth: 18000, fullHeight: 12725, tileSize: 2000, cols: 9, rows: 7 },
    tileBase: files(2).tileBase,
    midTiles: {
      grid: { fullWidth: 8000, fullHeight: 5656, tileSize: 2000, cols: 4, rows: 3 },
      base: `${files(2).tileBase}-8000`,
    },
    // Its plot numbers are about 60% the size of the other plans' at the
    // same render width, so it needs half as much zoom again to read.
    maxZoom: 40,
    pdf: files(2).pdf,
    share: files(2).share,
    alt: "Dholera Draft TP Scheme 2 map (DSIRDA) — original plot and final plot plan covering Dholera, Gorasu, Khun, Rahatalav, Bhadiyad, Otariya, Bhimtalav, Kadipur, Sandhida and Mundi",
    caption: "Draft TP Scheme 2, Plan 3 (OP & FP). Source: DSIRDA, Gandhinagar. Not for measurement.",
  },
  {
    id: "tps-3",
    slug: "tps-3",
    number: 3,
    sourceUrl: "https://dholera.gujarat.gov.in/dtps3/18",
    name: "Dholera Draft TP Scheme 3",
    title: "Dholera TP Scheme 3 Map — Sodhi, Sangasar, Otariya (OP/FP)",
    h1: "Dholera TP Scheme 3 Map — Sodhi, Sangasar, Otariya and five more villages",
    description:
      "DSIRDA's Draft TP Scheme 3 plan (3A, 3B, 3C-1, 3C-2): Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi and Dholera, zoomable to the plot.",
    keywords: [
      "dholera tp 3 map",
      "dholera tp scheme 3",
      "sodhi dholera map",
      "sangasar tp map",
      "otariya dholera map",
      "dholera tp 3c map",
    ],
    status: "Draft (sanctioned)",
    statusDetail:
      "Draft sanctioned by the Apex Authority (GIDB) on 24-10-2013, notification no. SIRAA/06/2013/439, subject to the modifications in its Schedule. The plan shown is the OP/FP plan as submitted under s.48(1).",
    sanctioned: "24 October 2013",
    subSchemes: ["3A", "3B", "3C-1", "3C-2"],
    // Areas from the area table of the 2012 draft plans (hectares ÷ 100).
    villages: [
      { name: "Sodhi", areaSqKm: 19.1 },
      { name: "Sangasar", areaSqKm: 22.81 },
      { name: "Otariya", areaSqKm: 7.65 },
      { name: "Cher", areaSqKm: 0.57 },
      { name: "Panchi", areaSqKm: 1.38 },
      { name: "Sandhida", areaSqKm: 13.15 },
      { name: "Mundi", areaSqKm: 1.14 },
      { name: "Dholera", areaSqKm: 0.8 },
    ],
    totalAreaSqKm: 66.6,
    plan: "Plan 3 — Original Plot & Final Plot plan (OP & FP)",
    legendNotes: [
      "Divided into sub-schemes 3A, 3B, 3C-1 and 3C-2, each labelled on the plan.",
      "A river and its branches run through the scheme, and a railway track is shown.",
      "Plots marked D-N are public purpose plots.",
      "Marked \"not to scale\" and not to be used for measurements.",
    ],
    faqs: [
      {
        q: "Which villages does Dholera TP Scheme 3 cover?",
        a: "Parts of eight villages — Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi and Dholera — divided into sub-schemes 3A, 3B, 3C-1 and 3C-2.",
      },
      {
        q: "Is Dholera TP Scheme 3 sanctioned?",
        a: "DSIRDA declared its intention to make the scheme on 5 January 2012 and submitted the draft on 13 December 2012. The Apex Authority (GIDB) sanctioned the draft on 24 October 2013 (notification SIRAA/06/2013/439), subject to the modifications listed in the notification. Preliminary schemes are being published sub-scheme by sub-scheme, so check the current stage of yours on DSIRDA's TP Scheme 3 page before relying on an FP.",
      },
      {
        q: "How much land is deducted in TP Scheme 3?",
        a: "The sanction notification directs an average deduction of 50%, except for gauchar, water bodies, religious places, burial grounds and crematoria. The deduction for a particular plot is set out in the scheme documents.",
      },
      { q: "How do I find my final plot on the TP Scheme 3 map?", a: FIND_YOUR_FP },
    ],
    preview: { src: files(3).preview, ...A1_PREVIEW },
    grid: A1_GRID,
    tileBase: files(3).tileBase,
    pdf: files(3).pdf,
    share: files(3).share,
    plans: (["op", "fp"] as const).map((k) => tpPlan(3, k, WIDE_A, "Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi and Dholera")),
    alt: "Dholera Draft TP Scheme 3 map (DSIRDA) — original plot and final plot plan covering Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi and Dholera",
    caption:
      "Draft TP Scheme 3, Plan 3 (OP & FP), sub-schemes 3A, 3B, 3C-1 and 3C-2. Source: DSIRDA, Gandhinagar. Not to scale.",
  },
  {
    id: "tps-4",
    slug: "tps-4",
    number: 4,
    sourceUrl: "https://dholera.gujarat.gov.in/dtps4/19",
    name: "Dholera Draft TP Scheme 4",
    title: "Dholera TP Scheme 4 Map — Mundi, Panchi, Bhangadh (OP/FP)",
    h1: "Dholera TP Scheme 4 Map — Mundi, Panchi, Bhangadh and five more villages",
    description:
      "DSIRDA's Draft TP Scheme 4 plan: Mundi, Panchi, Bhangadh, Mahadevpura, Dholera, Sandhida, Zankhi and Hebatpur, zoomable to the plot.",
    keywords: [
      "dholera tp 4 map",
      "dholera tp scheme 4",
      "mundi dholera map",
      "panchi tp map",
      "bhangadh dholera map",
      "mahadevpura tp map",
    ],
    status: "Draft (sanctioned)",
    statusDetail:
      "Draft sanctioned by the Apex Authority (GIDB) on 24-10-2013, notification no. SIRAA/07/2013/440, subject to the modifications in its Schedule. The plan shown is the draft OP-FP plan as published under s.42(1) in 2012.",
    sanctioned: "24 October 2013",
    subSchemes: [],
    // Areas from the plan's own area table (hectares ÷ 100).
    villages: [
      { name: "Dholera", areaSqKm: 4.51 },
      { name: "Mundi", areaSqKm: 15.29 },
      { name: "Panchi", areaSqKm: 14.94 },
      { name: "Sandhida", areaSqKm: 4.17 },
      { name: "Hebatpur", areaSqKm: 0.87 },
      { name: "Zankhi", areaSqKm: 1.77 },
      { name: "Bhangadh", areaSqKm: 10.12 },
      { name: "Mahadevpura", areaSqKm: 8.33 },
    ],
    totalAreaSqKm: 60.0,
    plan: "Plan 3 — Original Plot & Final Plot plan (OP-FP)",
    legendNotes: [
      "Covers parts of eight villages; the plan's table gives each village's area.",
      "The Coastal Regulation Zone boundary is drawn on the plan.",
      "Plots marked D-N are public purpose plots.",
      "Marked \"not to scale\" and not to be used for measurements.",
    ],
    faqs: [
      {
        q: "Which villages does Dholera TP Scheme 4 cover?",
        a: "Parts of 8 villages — Dholera, Mundi, Panchi, Sandhida, Hebatpur, Zankhi, Bhangadh and Mahadevpura — 60.00 sq km in all, according to the area table on the plan.",
      },
      {
        q: "Is Dholera TP Scheme 4 sanctioned?",
        a: "DSIRDA declared its intention to make the scheme on 5 January 2012 and published the draft proposals for objections on 15 September 2012. The Apex Authority (GIDB) sanctioned the draft on 24 October 2013 (notification SIRAA/07/2013/440), subject to the modifications listed in the notification. Check the current stage of the scheme with DSIRDA before relying on an FP.",
      },
      { q: "How do I find my final plot on the TP Scheme 4 map?", a: FIND_YOUR_FP },
    ],
    preview: { src: files(4).preview, ...WIDE_A.preview },
    grid: WIDE_A.grid,
    midTiles: { grid: WIDE_A.mid, base: `${files(4).tileBase}-6000` },
    tileBase: files(4).tileBase,
    pdf: files(4).pdf,
    share: files(4).share,
    plans: [tpPlan(4, "fp", WIDE_A, "Dholera, Mundi, Panchi, Sandhida, Hebatpur, Zankhi, Bhangadh and Mahadevpura")],
    alt: "Dholera Draft TP Scheme 4 map (DSIRDA) — original plot and final plot plan covering Dholera, Mundi, Panchi, Sandhida, Hebatpur, Zankhi, Bhangadh and Mahadevpura",
    caption:
      "Draft TP Scheme 4, Plan 3 (OP & FP), as published in 2012. Source: DSIRDA, Gandhinagar. Not to scale.",
  },
  {
    id: "tps-5",
    slug: "tps-5",
    number: 5,
    sourceUrl: "https://dholera.gujarat.gov.in/dtps5/20",
    name: "Dholera Draft TP Scheme 5",
    title: "Dholera TP Scheme 5 Map — Hebatpur, Bavaliyari, Sodhi",
    h1: "Dholera TP Scheme 5 Map — Hebatpur, Bavaliyari, Sangasar, Sodhi and Panchi",
    description:
      "DSIRDA's Draft TP Scheme 5 plan: 74.75 sq km across Hebatpur, Bavaliyari, Sangasar, Sodhi and Panchi, zoomable to the final plot number.",
    keywords: [
      "dholera tp 5 map",
      "dholera tp scheme 5",
      "hebatpur dholera map",
      "bavaliyari tp map",
      "dholera tp 5a map",
    ],
    status: "Draft (sanctioned)",
    statusDetail:
      "Draft sanctioned by the Apex Authority (GIDB) on 24-10-2013, notification no. SIRAA/08/2013/441, subject to the modifications in its Schedule.",
    sanctioned: "24 October 2013",
    subSchemes: ["5A", "5B", "5C-1", "5C-2"],
    villages: [
      { name: "Panchi", areaSqKm: 4.53 },
      { name: "Bavaliyari", areaSqKm: 12.54 },
      { name: "Sodhi", areaSqKm: 5.88 },
      { name: "Sangasar", areaSqKm: 10.29 },
      { name: "Hebatpur", areaSqKm: 41.51 },
    ],
    totalAreaSqKm: 74.75,
    plan: "Plan 3 — Original Plot & Final Plot plan (OP & FP)",
    legendNotes: [
      "Divided into sub-schemes 5A, 5B, 5C-1 and 5C-2, each labelled on the plan.",
      "Hebatpur makes up 41.51 sq km — 56% — of the scheme.",
      "The existing State Highway No. 6 and the existing Naliya roads are shown.",
      "Plots marked D-N are public purpose plots.",
      "Marked \"not to scale\" and not to be used for measurements.",
    ],
    faqs: [
      {
        q: "Which villages does Dholera TP Scheme 5 cover?",
        a: "Parts of five villages, 74.75 sq km in all: Hebatpur (41.51 sq km), Bavaliyari (12.54), Sangasar (10.29), Sodhi (5.88) and Panchi (4.53). It is divided into sub-schemes 5A, 5B, 5C-1 and 5C-2.",
      },
      {
        q: "Is Dholera TP Scheme 5 sanctioned?",
        a: "The Apex Authority (GIDB) sanctioned the draft on 24 October 2013 (notification SIRAA/08/2013/441), subject to the modifications listed in the notification. Preliminary schemes are being published sub-scheme by sub-scheme, so check the current stage of yours on DSIRDA's TP Scheme 5 page before relying on an FP.",
      },
      {
        q: "How much land is deducted in TP Scheme 5?",
        a: "The sanction notification directs an average deduction of 50%, except for gauchar, water bodies, religious places, burial grounds and crematoria. The deduction for a particular plot is set out in the scheme documents.",
      },
      { q: "How do I find my final plot on the TP Scheme 5 map?", a: FIND_YOUR_FP },
    ],
    preview: { src: files(5).preview, ...A1_PREVIEW },
    grid: A1_GRID,
    tileBase: files(5).tileBase,
    pdf: files(5).pdf,
    share: files(5).share,
    plans: (["op", "fp"] as const).map((k) => tpPlan(5, k, WIDE_B, "Hebatpur, Bavaliyari, Sangasar, Sodhi and Panchi")),
    alt: "Dholera Draft TP Scheme 5 map (DSIRDA) — original plot and final plot plan covering Panchi, Bavaliyari, Sodhi, Sangasar and Hebatpur",
    caption:
      "Draft TP Scheme 5, Plan 3 (OP & FP), sub-schemes 5A, 5B, 5C-1 and 5C-2. Source: DSIRDA, Gandhinagar. Not to scale.",
  },
  {
    id: "tps-6",
    slug: "tps-6",
    number: 6,
    sourceUrl: "https://dholera.gujarat.gov.in/dtps6/21",
    name: "Dholera Draft TP Scheme 6",
    title: "Dholera TP Scheme 6 Map — Zankhi, Bavaliyari, Mingalpur",
    h1: "Dholera TP Scheme 6 Map — Zankhi, Bavaliyari, Bhangadh, Mingalpur and Hebatpur",
    description:
      "DSIRDA's Draft TP Scheme 6 plan: Zankhi, Bavaliyari, Bhangadh, Mingalpur and Hebatpur, zoomable to the original and final plot.",
    keywords: [
      "dholera tp 6 map",
      "dholera tp scheme 6",
      "zankhi dholera map",
      "bavaliyari tp map",
      "mingalpur dholera map",
      "bhangadh tp 6 map",
    ],
    status: "Draft (sanctioned)",
    statusDetail:
      "Draft sanctioned by the Apex Authority (GIDB) on 24-10-2013, notification no. SIRAA/09/2013/442, subject to the modifications in its Schedule. The plan shown is the draft OP-FP plan as published under s.42(1) in 2012.",
    sanctioned: "24 October 2013",
    subSchemes: [],
    // Areas from the plan's own area table (hectares ÷ 100).
    villages: [
      { name: "Zankhi", areaSqKm: 18.63 },
      { name: "Bavaliyari", areaSqKm: 17.46 },
      { name: "Bhangadh", areaSqKm: 12.59 },
      { name: "Mingalpur", areaSqKm: 5.89 },
      { name: "Hebatpur", areaSqKm: 12.77 },
    ],
    totalAreaSqKm: 67.33,
    plan: "Plan 3 — Original Plot & Final Plot plan (OP-FP)",
    legendNotes: [
      "Covers parts of five villages across Dhandhuka and Barwala talukas; the taluka boundary is drawn.",
      "The existing State Highway is shown.",
      "Plots marked D-N are public purpose plots.",
      "Marked \"not to scale\" and not to be used for measurements.",
    ],
    faqs: [
      {
        q: "Which villages does Dholera TP Scheme 6 cover?",
        a: "Parts of 5 villages — Zankhi, Bavaliyari, Bhangadh, Mingalpur and Hebatpur — 67.33 sq km in all, according to the area table on the plan.",
      },
      {
        q: "Is Dholera TP Scheme 6 sanctioned?",
        a: "DSIRDA declared its intention to make the scheme on 5 January 2012 and published the draft proposals for objections on 15 September 2012. The Apex Authority (GIDB) sanctioned the draft on 24 October 2013 (notification SIRAA/09/2013/442), subject to the modifications listed in the notification. Check the current stage of the scheme with DSIRDA before relying on an FP.",
      },
      { q: "How do I find my final plot on the TP Scheme 6 map?", a: FIND_YOUR_FP },
    ],
    preview: { src: files(6).preview, ...WIDE_B.preview },
    grid: WIDE_B.grid,
    midTiles: { grid: WIDE_B.mid, base: `${files(6).tileBase}-6000` },
    tileBase: files(6).tileBase,
    pdf: files(6).pdf,
    share: files(6).share,
    plans: [...(["op", "fp"] as const).map((k) => tpPlan(6, k, WIDE_B, "Zankhi, Bavaliyari, Bhangadh, Mingalpur and Hebatpur"))],
    alt: "Dholera Draft TP Scheme 6 map (DSIRDA) — original plot and final plot plan covering Zankhi, Bavaliyari, Bhangadh, Mingalpur and Hebatpur",
    caption:
      "Draft TP Scheme 6, Plan 3 (OP & FP), as published in 2012. Source: DSIRDA, Gandhinagar. Not to scale.",
  },
];

export function tileUrl(scheme: TpScheme, row: number, col: number): string {
  return `${scheme.tileBase}/${row}-${col}.webp`;
}

/**
 * Just the fields the viewer draws. Server pages pass this rather than the
 * whole scheme, so FAQs and page copy are not serialised into the client
 * payload once per map.
 */
export function zoomMapOf(map: ZoomMap): ZoomMap {
  const { name, alt, preview, grid, tileBase, midTiles, maxZoom } = map;
  return {
    name,
    alt,
    preview,
    grid,
    ...(tileBase ? { tileBase } : {}),
    ...(midTiles ? { midTiles } : {}),
    ...(maxZoom ? { maxZoom } : {}),
  };
}

/** Tile levels from coarsest to finest; none for a map without tiles. */
export function tileLevels(map: ZoomMap): { grid: TileGrid; base: string }[] {
  if (!map.tileBase) return [];
  return [...(map.midTiles ? [map.midTiles] : []), { grid: map.grid, base: map.tileBase }];
}

export function schemePath(scheme: TpScheme): string {
  return `${DHOLERA_PATH}/${scheme.slug}`;
}

export function getScheme(slug: string): TpScheme | undefined {
  return DHOLERA_SCHEMES.find((s) => s.slug === slug);
}

/** Every Dholera TP scheme, hosted here or not, with its official page. */
export const DHOLERA_ALL_SCHEMES: { number: number; sourceUrl: string; slug: string | null }[] = [
  [1, 16],
  [2, 17],
  [3, 18],
  [4, 19],
  [5, 20],
  [6, 21],
].map(([number, page]) => ({
  number,
  sourceUrl: `https://dholera.gujarat.gov.in/dtps${number}/${page}`,
  slug: DHOLERA_SCHEMES.find((s) => s.number === number)?.slug ?? null,
}));

/** Village → the hosted schemes that cover part of it, alphabetical. */
export function villageIndex(): { village: string; schemes: number[] }[] {
  const index = new Map<string, number[]>();
  for (const s of DHOLERA_SCHEMES) {
    for (const v of s.villages) index.set(v.name, [...(index.get(v.name) ?? []), s.number]);
  }
  return [...index]
    .map(([village, schemes]) => ({ village, schemes: schemes.sort((a, b) => a - b) }))
    .sort((a, b) => a.village.localeCompare(b.village));
}

export const DHOLERA_SHARE = `${MAPS}/dholera-tp-scheme-maps-share.jpg`;
export const DHOLERA_TITLE = "Dholera TP Scheme Maps — TPS 1 to 6 (OP/FP)";
export const DHOLERA_DESCRIPTION =
  "Zoomable DSIRDA maps of Dholera Draft TP Schemes 1 to 6: original and final plot numbers for 22 villages, and what to check before you buy.";
export const DHOLERA_KEYWORDS = [
  "dholera map",
  "dholera tp scheme map",
  "dholera tp 1 map",
  "dholera tp 2 map",
  "dholera tp 3 map",
  "dholera tp 4 map",
  "dholera tp 5 map",
  "dholera tp 6 map",
  "dholera land map",
  "dholera sir map",
];
/** The date these pages' facts were last checked against the DSIRDA site. */
export const DHOLERA_UPDATED = "2026-12-23";

export const DHOLERA_FAQS: SiteFaq[] = [
  {
    q: "Which villages do the Dholera TP scheme maps cover?",
    a: "Draft TP Scheme 1 covers parts of Ambli, Kadipur, Bhadiyad and Gogla (51.41 sq km). Draft TP Scheme 2 covers parts of ten villages including Dholera itself, Gorasu, Khun and Rahatalav (102.34 sq km). Draft TP Scheme 3 covers parts of Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi and Dholera (66.60 sq km). Draft TP Scheme 4 covers parts of Mundi, Panchi, Bhangadh, Mahadevpura, Dholera, Sandhida, Zankhi and Hebatpur (60.00 sq km). Draft TP Scheme 5 covers parts of Hebatpur, Bavaliyari, Sangasar, Sodhi and Panchi (74.75 sq km). Draft TP Scheme 6 covers parts of Zankhi, Bavaliyari, Bhangadh, Mingalpur and Hebatpur (67.33 sq km). The village index on this page lists each village with its schemes.",
  },
  {
    q: "How do I find the final plot (FP) number for my survey number?",
    a: "On the OP/FP plan each holding carries three numbers: the survey number in black, the original plot (OP) number in green, and the final plot (FP) number in red. Find your survey number within your village on the map and read the OP and FP beside it. A survey number marked \"paiki\" has been split, so it can appear in more than one place. The plans are not for measurement, so confirm the FP and its area against the scheme documents with DSIRDA before relying on it.",
  },
  {
    q: "Are the Dholera TP schemes on this page final?",
    a: "The plans on this page are the drafts. The Apex Authority (GIDB) sanctioned the drafts of TP Schemes 1 and 2 on 3 October 2012, and of TP Schemes 3, 4, 5 and 6 on 24 October 2013 (notifications SIRAA/06/2013/439, SIRAA/07/2013/440, SIRAA/08/2013/441 and SIRAA/09/2013/442, each subject to the modifications listed in it). Under the Gujarat Town Planning and Urban Development Act, 1976 the preliminary and final schemes follow, and DSIRDA has since published preliminary schemes for some sub-schemes. An FP's position and area can change between stages, so check the current stage of your scheme or sub-scheme on the DSIRDA site before relying on an FP.",
  },
  {
    q: "How much land is deducted in the Dholera TP schemes?",
    a: "The sanction notifications for TP Schemes 3 and 5 direct an average deduction of 50%, except for gauchar, water bodies, religious places, burial grounds and crematoria. That is why a final plot is usually smaller than the original holding. The deduction for a particular plot is set out in the scheme documents.",
  },
  {
    q: "What do the plots marked D-1, D-2 and so on mean?",
    a: "Plots numbered with a D are public purpose plots — land the scheme reserves for public use (on TP Scheme 1 the legend says they are allotted to DSIRDA). The map draws the original holding (green) and the final plot (red) separately, and they need not coincide, so check where the FP for a survey number actually lies rather than assuming it sits on the original land.",
  },
  {
    q: "Can I measure my plot from these maps?",
    a: "No. Every plan is marked as not to be used for measurements. The area of a final plot is taken from the scheme documents and the revenue record, not from the drawing.",
  },
  {
    q: "Can you check a Dholera plot before I buy it?",
    a: "Yes. The practice checks the 7/12 and 8-A extracts and mutation entries, the seller's chain of title, and where the survey number sits under the TP scheme — its OP, its FP, and whether it falls under a road or a public purpose plot — before you pay.",
    link: { href: "/contact", label: "Ask for a Dholera plot check" },
  },
];
