import type { SiteFaq } from "./faqs";
import { DHOLERA_SCHEMES, type TpScheme, type ZoomMap } from "./dholera.ts";

/**
 * The Dholera village map pages — the master page `/dholera-village-maps`
 * and one page per village at `/dholera-village-maps/<slug>`.
 *
 * The maps are the Government of Gujarat "Village Map of Gujarat State"
 * sheets (survey-number maps), 1587 × 1123 JPEGs turned into web assets by
 * `scripts/render-tp-maps/build-villages.mjs`. Every fact here is printed
 * on the map itself (village, taluka and district in the Gujarati header;
 * the villages around it on its index map) or comes from the TP scheme
 * records in `./dholera.ts`. Nothing else is stated: no survey-number
 * ranges (the dense sheets cannot be read reliably) and, for a village no
 * hosted TP plan covers, no guess at which scheme does.
 *
 * Kept free of `@/` imports so `node --test` can load it directly.
 */

export type DholeraVillage = {
  slug: string;
  /** The site's spelling, shared with the TP scheme records. */
  name: string;
  /** Other spellings people search for (the map's or the source's). */
  altNames: string[];
  /** The village name as printed in the map's Gujarati header. */
  gujarati: string;
  /**
   * Taluka and district as printed in the map's header. Boundaries have
   * been redrawn since the maps were made, so the pages always say "as
   * printed on the map" and never state these as current fact.
   */
  taluka: string;
  district: string;
  /** Villages shown around it on the map's index map, as printed. */
  neighbours: string[];
  image: ZoomMap;
  download: string;
  share: string;
  thumb: string;
};

export const VILLAGES_PATH = "/dholera-village-maps";
const DIR = "/maps/dholera/villages";
const SIZE = { width: 1587, height: 1123 };

const village = (
  slug: string,
  name: string,
  gujarati: string,
  neighbours: string[],
  { altNames = [] as string[], taluka = "Dhandhuka" } = {}
): DholeraVillage => {
  const base = `${DIR}/dholera-${slug}-village-map`;
  return {
    slug,
    name,
    altNames,
    gujarati,
    taluka,
    district: "Ahmedabad",
    neighbours,
    image: {
      name: `${name} village map`,
      alt: `Government of Gujarat village map of ${name}, ${taluka} taluka, showing survey numbers`,
      preview: { src: `${base}.webp`, ...SIZE },
      grid: { fullWidth: SIZE.width, fullHeight: SIZE.height, tileSize: 2000, cols: 1, rows: 1 },
      // Native pixels on a phone with some margin; past this the image only blurs.
      maxZoom: 6,
    },
    download: `${base}.jpg`,
    share: `${base}-share.jpg`,
    thumb: `${base}-thumb.webp`,
  };
};

export const DHOLERA_VILLAGES: DholeraVillage[] = [
  village("ambli", "Ambli", "આંબળી",
    ["Gamph", "Valinda", "Navagam", "Kasindra", "Shela", "Bhadiyad", "Kamatalav", "Kadipur", "Gogla"],
    { altNames: ["Ambali"] }),
  village("bavaliyari", "Bavaliyari", "બાવલીયારી",
    ["Hebatpur", "Panchi", "Zankhi", "Mahadevpura", "Bhangadh", "Mingalpur", "Kanatalav", "Velavadar", "Adhelai",
      "Bhadbhid", "Jashavantpur", "Kotda", "Gundala", "Khar", "Ganeshgadh"],
    { altNames: ["Bavliyari"] }),
  village("bhadiyad", "Bhadiyad", "ભડીયાદ",
    ["Khasta", "Umargadh", "Gamph", "Valinda", "Ambli", "Rojka", "Kasindra", "Shela", "Kadipur", "Gorasu", "Cher",
      "Dholera", "Otariya"]),
  village("bhangadh", "Bhangadh", "ભાણગઢ",
    ["Panchi", "Mundi", "Dholera", "Rahtalav", "Mahadevpura", "Zankhi", "Mingalpur", "Bavliyari"],
    { altNames: ["Bhanagadh"] }),
  village("bhimtalav", "Bhimtalav", "ભીમતળાવ", ["Khun", "Dholera", "Rahtalav", "Mundi"]),
  village("cher", "Cher", "ચેર", ["Kharad", "Akru", "Gorasu", "Sodhi", "Otariya"]),
  village("dholera", "Dholera", "ધોલેરા",
    ["Bhadiyad", "Kadipur", "Gogla", "Gorasu", "Khun", "Otariya", "Bhimtalav", "Sandhida", "Mundi", "Rahtalav",
      "Panchi", "Mahadevpura"]),
  village("gogla", "Gogla", "ગોગલા",
    ["Ambli", "Kamatalav", "Navagam", "Ambli Na Bhatha", "Kadipur", "Khun", "Bhimtalav", "Rahtalav"]),
  village("gorasu", "Gorasu", "ગોરાસુ",
    ["Kasindra", "Rojka", "Bhadiyad", "Kharad", "Akru", "Cher", "Otariya", "Dholera", "Sandhida"]),
  village("hebatpur", "Hebatpur", "હેબતપુર",
    ["Otariya", "Mundi", "Sodhi", "Sangasar", "Sandhida", "Navda", "Panchi", "Vadhela", "Dhadhodar", "Zankhi",
      "Kanatalav", "Mithapar", "Bavliyari", "Velavadar"],
    { taluka: "Barwala" }),
  village("kadipur", "Kadipur", "કાદીપુર",
    ["Kasindra", "Shela", "Navagam", "Ambli", "Ambli Na Bhatha", "Bhadiyad", "Kamatalav", "Gogla", "Dholera", "Khun",
      "Bhimtalav"]),
  village("khun", "Khun", "ખુણ", ["Kadipur", "Gogla", "Bhimtalav", "Dholera", "Rahtalav"]),
  village("mahadevpura", "Mahadevpura", "મહાદેવપુરા",
    ["Bhimtalav", "Khun", "Dholera", "Mundi", "Panchi", "Rahtalav", "Bhangadh", "Zankhi", "Mingalpur"]),
  village("mingalpur", "Mingalpur", "મંગલપુર", ["Zankhi", "Bhangadh", "Bavliyari"], { altNames: ["Mangalpur"] }),
  village("mundi", "Mundi", "મુંડી",
    ["Dholera", "Sandhida", "Panchi", "Mahadevpura", "Hebatpur", "Zankhi", "Bhangadh"]),
  village("otariya", "Otariya", "ઓતારીયા",
    ["Cher", "Gorasu", "Sodhi", "Dholera", "Sangasar", "Sandhida"],
    { altNames: ["Ottariya"] }),
];

export function villagePath(v: DholeraVillage): string {
  return `${VILLAGES_PATH}/${v.slug}`;
}

export function getVillage(slug: string): DholeraVillage | undefined {
  return DHOLERA_VILLAGES.find((v) => v.slug === slug);
}

/** The village page for a name as printed on an index map, if we have one. */
export function neighbourSlug(name: string): string | null {
  return DHOLERA_VILLAGES.find((v) => v.name === name || v.altNames.includes(name))?.slug ?? null;
}

/** The hosted TP schemes that cover part of the village, with that part's area. */
export function villageSchemes(v: DholeraVillage): { scheme: TpScheme; areaSqKm?: number }[] {
  return DHOLERA_SCHEMES.flatMap((scheme) => {
    const part = scheme.villages.find((x) => x.name === v.name);
    return part ? [{ scheme, areaSqKm: part.areaSqKm }] : [];
  });
}

/** The page's display name, with the other spelling people search for. */
export function villageLabel(v: DholeraVillage): string {
  return v.altNames.length ? `${v.name} (${v.altNames.join(", ")})` : v.name;
}

export function villageTitle(v: DholeraVillage): string {
  return `${villageLabel(v)} Village Map — Dholera SIR`;
}

function list(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

const schemeNames = (v: DholeraVillage) => villageSchemes(v).map(({ scheme }) => `TP Scheme ${scheme.number}`);

export function villageDescription(v: DholeraVillage): string {
  const nums = villageSchemes(v).map(({ scheme }) => String(scheme.number));
  const tp = nums.length
    ? `, and links to its Dholera TP Scheme${nums.length > 1 ? "s" : ""} ${list(nums)} map${nums.length > 1 ? "s" : ""}`
    : "";
  return `Zoomable Government of Gujarat village map of ${v.name} with survey numbers${tp}. Not to scale.`;
}

export function villageKeywords(v: DholeraVillage): string[] {
  return [v.name, ...v.altNames].flatMap((n) => {
    const lower = n.toLowerCase();
    return [`${lower} village map`, `${lower} dholera map`, `${lower} survey number map`];
  }).concat([`${v.gujarati} ગામ નકશો`, "dholera village map", "dholera sir village map"]);
}

export function villageFaqs(v: DholeraVillage): SiteFaq[] {
  const parts = villageSchemes(v);
  const where: SiteFaq = {
    q: `Where can I see the ${v.name} village map with survey numbers?`,
    a: `This page shows the Government of Gujarat village map of ${v.name} (${v.gujarati}) with each holding's survey number; the map places the village in ${v.taluka} taluka, ${v.district} district, as printed on the map. Zoom in to read the numbers, or download the original image. The map is marked "For official use only" and is not to scale: for any transaction, get a certified map from the District Inspector of Land Records (DILR).`,
  };
  if (parts.length === 0) {
    return [
      where,
      {
        q: `Is ${v.name} in a Dholera TP scheme?`,
        a: `${v.name} is not covered by the Dholera town planning scheme plans on this site. Whether a survey number in ${v.name} falls under a town planning scheme or the Dholera SIR Development Plan has to be checked with DSIRDA and the revenue record.`,
        link: { href: "/contact", label: `Ask about land in ${v.name}` },
      },
      {
        q: `Can I measure land from the ${v.name} village map?`,
        a: `No. The map itself says it is not to scale and cannot be relied on for measurement; it shows approximate shape, size and location only. Areas come from the 7/12 extract and a measurement sheet from the land records office.`,
      },
    ];
  }
  return [
    where,
    {
      q: `Which Dholera TP scheme is ${v.name} in?`,
      a: `Part of ${v.name} falls in ${list(
        parts.map(({ scheme, areaSqKm }) =>
          `Dholera TP Scheme ${scheme.number}${areaSqKm !== undefined ? ` (${areaSqKm} sq km of the scheme)` : ""}`
        )
      )}. The TP scheme map shows each survey number with its original plot (OP) and final plot (FP).`,
    },
    {
      q: `How do I find the final plot for a survey number in ${v.name}?`,
      a: `Find the survey number on this village map, then open the ${list(schemeNames(v))} map${parts.length > 1 ? "s" : ""} and zoom in to ${v.name}. There the survey number is printed in black, its original plot number in green and its final plot number in red. Confirm the FP and its area with DSIRDA before relying on it.`,
    },
  ];
}

export const VILLAGES_TITLE = "Dholera Village Maps — 16 Survey Number Maps";
export const VILLAGES_DESCRIPTION =
  "Zoomable Government of Gujarat village maps of 16 Dholera SIR villages, with survey numbers and links to each village's TP scheme map.";
export const VILLAGES_KEYWORDS = [
  "dholera village map",
  "dholera sir village map",
  "dholera survey number map",
  "dholera gam naksho",
  "ધોલેરા ગામ નકશો",
  "dhandhuka village map",
];
export const VILLAGES_SHARE = `${DIR}/dholera-village-maps-share.jpg`;
/** The date these pages' facts were last checked against the maps. */
export const VILLAGES_UPDATED = "2026-12-23";

export const VILLAGES_FAQS: SiteFaq[] = [
  {
    q: "What is a village map (gam naksho)?",
    a: "The Government of Gujarat's village map draws every holding in a village with its survey number, along with roads, tanks (talav) and the village site (gamtal). It is the starting point for finding a piece of land before you look at its 7/12 extract or its place in a TP scheme.",
  },
  {
    q: "How do I go from a survey number to a final plot in Dholera?",
    a: "Find the survey number on the village map, then open the TP scheme map for that village. On the TP map each holding carries its survey number in black, its original plot (OP) number in green and its final plot (FP) number in red. Confirm the FP and its area with DSIRDA before relying on it.",
  },
  {
    q: "Can these village maps be used for measurement?",
    a: "No. Each map is marked \"For official use only\" and says it is not to scale and cannot be relied on for measurement. For any transaction, get a certified map from the District Inspector of Land Records (DILR) and check the revenue record.",
  },
  {
    q: "Which taluka are these villages in?",
    a: "The maps place 15 of the 16 villages in Dhandhuka taluka and Hebatpur in Barwala taluka, all in Ahmedabad district. Taluka boundaries can be redrawn, so check the current revenue record for your survey number.",
  },
];
