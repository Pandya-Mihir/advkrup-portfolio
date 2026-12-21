import type { SiteFaq } from "./faqs";
import type { TileGrid } from "../tp-map/tiles";

/**
 * The Dholera TP scheme map page — `/dholera-tp-scheme-map`.
 *
 * One record per DSIRDA town planning scheme the page shows. The maps are
 * rendered from DSIRDA's own OP/FP plan PDFs by
 * `scripts/render-tp-maps/build.mjs`; `grid` and `preview` hold the sizes
 * that script prints. Adding a scheme is a new record plus a re-run of the
 * script — the page and viewer need no change.
 *
 * Every fact here comes from the plans' title blocks or the sanction
 * notifications on dholera.gujarat.gov.in. Nothing is stated that those do
 * not say: this page is read by buyers deciding whether to pay for land.
 *
 * Kept free of `@/` imports (type-only imports are erased) so
 * `node --test` can load it directly.
 */

export type TpScheme = {
  id: string;
  number: number;
  /** The scheme's page on the official DSIRDA site. */
  sourceUrl: string;
  name: string;
  /** Short label shown on the map — never omitted. */
  status: string;
  statusDetail: string;
  subSchemes: string[];
  villages: { name: string; areaSqKm?: number }[];
  totalAreaSqKm?: number;
  plan: string;
  preview: { src: string; width: number; height: number };
  grid: TileGrid;
  /** Folder of `<row>-<col>.webp` detail tiles. */
  tileBase: string;
  pdf: string;
  alt: string;
  caption: string;
};

const MAPS = "/maps/dholera";

/** Both plans render to the same A1 sheet size. */
const A1_GRID: TileGrid = { fullWidth: 8000, fullHeight: 5651, tileSize: 2000, cols: 4, rows: 3 };
const A1_PREVIEW = { width: 1600, height: 1130 };

export const DHOLERA_SCHEMES: TpScheme[] = [
  {
    id: "tps-3",
    number: 3,
    sourceUrl: "https://dholera.gujarat.gov.in/dtps3/18",
    name: "Dholera Draft TP Scheme 3",
    status: "Draft (sanctioned)",
    statusDetail:
      "Draft sanctioned by the Apex Authority (GIDB) on 24-10-2013, notification no. SIRAA/06/2013/439, subject to the modifications in its Schedule. The plan shown is the OP/FP plan as submitted under s.48(1).",
    subSchemes: ["3A", "3B", "3C-1", "3C-2"],
    villages: [
      { name: "Sodhi" },
      { name: "Sangasar" },
      { name: "Otariya" },
      { name: "Cher" },
      { name: "Panchi" },
      { name: "Sandhida" },
      { name: "Mundi" },
      { name: "Dholera" },
    ],
    plan: "Plan 3 — Original Plot & Final Plot plan (OP & FP)",
    preview: { src: `${MAPS}/dholera-tp-scheme-3-map.webp`, ...A1_PREVIEW },
    grid: A1_GRID,
    tileBase: `${MAPS}/dholera-tp-scheme-3-map-tiles`,
    pdf: `${MAPS}/dholera-draft-tp-scheme-3-op-fp-map.pdf`,
    alt: "Dholera Draft TP Scheme 3 map (DSIRDA) — original plot and final plot plan covering Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi and Dholera",
    caption:
      "Draft TP Scheme 3, Plan 3 (OP & FP), sub-schemes 3A, 3B, 3C-1 and 3C-2. Source: DSIRDA, Gandhinagar. Not to scale.",
  },
  {
    id: "tps-5",
    number: 5,
    sourceUrl: "https://dholera.gujarat.gov.in/dtps5/20",
    name: "Dholera Draft TP Scheme 5",
    status: "Draft (sanctioned)",
    statusDetail:
      "Draft sanctioned by the Apex Authority (GIDB) on 24-10-2013, notification no. SIRAA/08/2013/441, subject to the modifications in its Schedule.",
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
    preview: { src: `${MAPS}/dholera-tp-scheme-5-map.webp`, ...A1_PREVIEW },
    grid: A1_GRID,
    tileBase: `${MAPS}/dholera-tp-scheme-5-map-tiles`,
    pdf: `${MAPS}/dholera-draft-tp-scheme-5-op-fp-map.pdf`,
    alt: "Dholera Draft TP Scheme 5 map (DSIRDA) — original plot and final plot plan covering Panchi, Bavaliyari, Sodhi, Sangasar and Hebatpur",
    caption:
      "Draft TP Scheme 5, Plan 3 (OP & FP), sub-schemes 5A, 5B, 5C-1 and 5C-2. Source: DSIRDA, Gandhinagar. Not to scale.",
  },
];

export function tileUrl(scheme: TpScheme, row: number, col: number): string {
  return `${scheme.tileBase}/${row}-${col}.webp`;
}

export const DHOLERA_PATH = "/dholera-tp-scheme-map";
export const DHOLERA_TITLE = "Dholera TP Scheme Map — TPS-3 & TPS-5 (Draft)";
export const DHOLERA_DESCRIPTION =
  "Zoomable DSIRDA maps of Dholera Draft TP Schemes 3 and 5: original and final plot numbers, villages covered, and how to check a plot before you buy.";
export const DHOLERA_KEYWORDS = [
  "dholera map",
  "dholera tp scheme map",
  "dholera tp 3 map",
  "dholera tp 5 map",
  "dholera land map",
  "dholera sir map",
];
/** The date this page's facts were last checked against the DSIRDA site. */
export const DHOLERA_UPDATED = "2026-12-21";

export const DHOLERA_FAQS: SiteFaq[] = [
  {
    q: "Which villages do Dholera TP Scheme 3 and TP Scheme 5 cover?",
    a: "Draft TP Scheme 3 covers parts of eight villages — Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi and Dholera — and is divided into sub-schemes 3A, 3B, 3C-1 and 3C-2. Draft TP Scheme 5 covers parts of five villages — Panchi, Bavaliyari, Sodhi, Sangasar and Hebatpur — over 74.75 sq km, more than half of it (41.51 sq km) in Hebatpur.",
  },
  {
    q: "How do I find the final plot (FP) number for my survey number?",
    a: "On the OP/FP plan each holding carries three numbers: the survey number in black, the original plot (OP) number in green, and the final plot (FP) number in red. Find your survey number within your village on the map and read the OP and FP beside it. A survey number marked \"paiki\" has been split, so it can appear in more than one place. The plan is not to scale, so confirm the FP and its area against the scheme documents with DSIRDA before relying on it.",
  },
  {
    q: "Are the Dholera TP schemes on this page final?",
    a: "The plans on this page are the drafts: the Apex Authority (GIDB) sanctioned the draft of TP Scheme 3 and of TP Scheme 5 on 24 October 2013 (notifications SIRAA/06/2013/439 and SIRAA/08/2013/441), subject to the modifications listed in each notification. Under the Gujarat Town Planning and Urban Development Act, 1976 the preliminary and final schemes follow, and DSIRDA has since published preliminary schemes for some sub-schemes. An FP's position and area can change between stages, so check the current stage of your sub-scheme on the DSIRDA site before relying on an FP.",
  },
  {
    q: "How much land is deducted in the Dholera TP schemes?",
    a: "The sanction notifications for TP Schemes 3 and 5 direct an average deduction of 50%, except for gauchar, water bodies, religious places, burial grounds and crematoria. That is why a final plot is usually smaller than the original holding. The deduction for a particular plot is set out in the scheme documents.",
  },
  {
    q: "What do the plots marked D-1, D-2 and so on mean?",
    a: "Plots numbered with a D are public purpose plots — land the scheme reserves for public use. The map draws the original holding (green) and the final plot (red) separately, and they need not coincide, so check where the FP for a survey number actually lies rather than assuming it sits on the original land.",
  },
  {
    q: "Can I measure my plot from this map?",
    a: "No. Both plans are marked \"not to scale\" and \"this plan should not be used for measurements\". The area of a final plot is taken from the scheme documents and the revenue record, not from the drawing.",
  },
  {
    q: "Can you check a Dholera plot before I buy it?",
    a: "Yes. The practice checks the 7/12 and 8-A extracts and mutation entries, the seller's chain of title, and where the survey number sits under the TP scheme — its OP, its FP, and whether it falls under a road or a public purpose plot — before you pay.",
    link: { href: "/contact", label: "Ask for a Dholera plot check" },
  },
];
