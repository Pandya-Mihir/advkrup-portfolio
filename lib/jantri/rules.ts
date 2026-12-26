// Rules tables for the jantri and stamp-duty calculator. Every later
// calculation reads these. Sources: A = docs/jantri/henil-patel-calculator-analysis.md,
// GR = docs/jantri/GR_13042023_JANTRI_2023_GUIDELINES.md, design = docs/superpowers/specs/2026-12-26-jantri-calculator-design.md.
// Owner items 1-8 (see OWNER_ITEMS) must be confirmed before launch.

// A §3 — 2023 multipliers over the 2011 rate in the book.
export const MULT = {
  land: 2, // A §3 — open, industrial, agri and NA/gamtal land columns
  resFlat: 1.8, // A §3 — residential flat column
  office: 1.5, // A §3 — office column
  shop: 2, // A §3 — shop column
  cons: 1, // A §3 — construction table is already in 2023 figures
} as const;

// A §3.1 — construction cost, Rs per sq m built-up, 2023. u = urban, r = rural.
export const CONS: Record<"rcc" | "lb" | "semi" | "indrcc" | "indsh", { u: number; r: number }> = {
  rcc: { u: 14850, r: 13650 }, // A §3.1 — RCC frame structure
  lb: { u: 12900, r: 11550 }, // A §3.1 — load bearing structure
  semi: { u: 9450, r: 8850 }, // A §3.1 — semi pucca structure
  indrcc: { u: 17250, r: 16800 }, // A §3.1 — industrial RCC shed
  indsh: { u: 12750, r: 12300 }, // A §3.1 — industrial sheet (patra) shed
};

// A §5 / GR — construction stage factors, depreciation and carpet-to-built-up factor.
export const STAGE = {
  done: 1, // A §5 — completed
  ns: 0.5, // A §5 — not started / plinth stage
  ws: 0.7, // A §5 — work in progress
} as const;
export const DEPRECIATION = {
  perYear: 0.012, // A §5 — 1.2 % per year of age
  cap: 0.6, // A §5 — total depreciation never exceeds 60 %
} as const;
export const CARPET = 1.2; // A §5 — carpet area x 1.2 = built-up area

// A §3.2 — unit conversion to sq m. Vigha = 16 guntha.
export const UNITS = {
  sqm: 1, // A §3.2
  sqft: 0.09290304, // A §3.2
  sqyd: 0.83612736, // A §3.2
  acre: 4046.8564224, // A §3.2
  hectare: 10000, // A §3.2
  guntha: 101.17141056, // A §3.2
  vigha: 1618.7426, // A §3.2 — 16 guntha
} as const satisfies Record<string, number>;
export type UnitKey = keyof typeof UNITS;

export type DocKey =
  | "sale" | "agrNo" | "agrPoss" | "certSale" | "exchange" | "giftFam" | "gift"
  | "releaseF" | "release" | "partition" | "settle" | "settleC" | "will" | "adopt"
  | "lease" | "leaseSur" | "leaseTr" | "mortNo" | "mortPoss" | "eqMort" | "chargeNo"
  | "reconv" | "poaGen" | "poaFam" | "poaSale" | "poaDev" | "devAgr" | "firm"
  | "firmDis" | "trust" | "cancel" | "correct";

export type DocRule = {
  article: string; // Schedule I article as A §7 writes it
  sd?: number; // stamp duty, percent of value
  sdFix?: number; // stamp duty, fixed rupees
  slab?: "art6a" | "art14"; // stamp duty from a slab table (Art 30 lease duty is the lease engine's, A §8)
  rf?: number; // registration fee, percent of value
  rfFix?: number; // registration fee, fixed rupees
  rfMax?: number; // registration fee cap, rupees
  rfArea?: { corp: number; np: number; rural: number }; // fee by area class, rupees
  base: "mv" | "share" | "jv" | "deal" | "loan" | "lease"; // what the value for duty is (A §7)
  group: string;
};

const SALE = "Sale and agreement";
const FAMILY = "Family";
const LEASE_G = "Lease";
const LOAN = "Loan and mortgage";
const POA = "Power of attorney and development";
const MISC = "Partnership, trust, correction";

// A §7 — one row per document type (owner item 1). Rates include the 40 % additional duty where A says so.
export const DOCS: Record<DocKey, DocRule> = {
  sale: { article: "20(a)", sd: 4.9, rf: 1, base: "mv", group: SALE }, // A §7 sale; Note 10(1)(a) is owner item 6
  agrNo: { article: "5(h)", sdFix: 300, rfFix: 100, base: "mv", group: SALE }, // A §7 agrNo
  agrPoss: { article: "20", sd: 4.9, rf: 1, base: "mv", group: SALE }, // A §7 agrPoss; Art 20 Expl. I
  certSale: { article: "17", sd: 4.9, rf: 1, base: "deal", group: SALE }, // A §7 certSale
  exchange: { article: "26", sd: 4.9, rf: 1, base: "mv", group: SALE }, // A §7 exchange
  giftFam: { article: "28", sd: 4.9, rf: 1, base: "mv", group: FAMILY }, // A §7 giftFam
  gift: { article: "28", sd: 4.9, rf: 1, base: "mv", group: FAMILY }, // A §7 gift
  releaseF: { article: "49(a)", sdFix: 200, rfArea: { corp: 450, np: 300, rural: 150 }, base: "share", group: FAMILY }, // A §7 releaseF — owner item 4
  release: { article: "49(b)", sd: 4.9, rf: 1, base: "share", group: FAMILY }, // A §7 release
  partition: { article: "43", slab: "art14", rf: 1, base: "share", group: FAMILY }, // A §7 partition; Art 43 -> Art 14
  settle: { article: "52A(ii)", sd: 4.9, rf: 1, base: "mv", group: FAMILY }, // A §7 settle
  settleC: { article: "52A(i)", slab: "art6a", rf: 1, base: "mv", group: FAMILY }, // A §7 settleC
  will: { article: "Will", sdFix: 0, rfFix: 100, base: "mv", group: FAMILY }, // A §7 will; no Schedule I article printed
  adopt: { article: "3", sdFix: 200, rfFix: 100, base: "mv", group: FAMILY }, // A §7 adopt
  lease: { article: "30", rf: 1, base: "lease", group: LEASE_G }, // A §7 lease; duty from the A §8 engine (lease.ts)
  leaseSur: { article: "55", sdFix: 300, rfFix: 100, base: "mv", group: LEASE_G }, // A §7 leaseSur
  leaseTr: { article: "57", sd: 4.9, rf: 1, base: "mv", group: LEASE_G }, // A §7 leaseTr
  mortNo: { article: "36(b)", slab: "art6a", rf: 1, rfMax: 5000, base: "loan", group: LOAN }, // A §7 mortNo
  mortPoss: { article: "36(a)", sd: 4.9, rf: 1, base: "loan", group: LOAN }, // A §7 mortPoss
  eqMort: { article: "6(1)", slab: "art6a", rf: 1, rfMax: 5000, base: "loan", group: LOAN }, // A §7 eqMort; half if repayable within 3 months (rep3, engine)
  chargeNo: { article: "27(b)(ii)", slab: "art6a", rf: 1, rfMax: 5000, base: "loan", group: LOAN }, // A §7 chargeNo
  reconv: { article: "48", sdFix: 300, rfFix: 100, base: "mv", group: LOAN }, // A §7 reconv
  poaGen: { article: "45(a)-(e),(h)", sdFix: 300, rfFix: 100, base: "mv", group: POA }, // A §7 poaGen
  poaFam: { article: "45(f)(ii)(a)", sdFix: 300, rfFix: 100, base: "mv", group: POA }, // A §7 poaFam
  poaSale: { article: "45(f)(i),(ii)(b)", sd: 4.9, rf: 1, base: "mv", group: POA }, // A §7 poaSale
  poaDev: { article: "45(g)", sd: 3.5, rfFix: 100, base: "jv", group: POA }, // A §7 poaDev
  devAgr: { article: "5(ga)", sd: 3.5, rfFix: 100, base: "jv", group: POA }, // A §7 devAgr
  firm: { article: "44(1)(b)", sd: 4.9, rf: 1, base: "jv", group: MISC }, // A §7 firm
  firmDis: { article: "44(3)(a)", sd: 4.9, rf: 1, base: "jv", group: MISC }, // A §7 firmDis
  trust: { article: "58", sdFix: 300, rfFix: 100, base: "mv", group: MISC }, // A §7 trust
  cancel: { article: "16", sdFix: 300, rfFix: 100, base: "mv", group: MISC }, // A §7 cancel
  correct: { article: "5(h)", sdFix: 300, rfFix: 100, base: "mv", group: MISC }, // A §7 correct
};

export type Slab = { upTo: number; rate: number; cap: number | null }; // upTo in rupees; rate in percent
// A §7.1 — slab tables (owner item 2). Bands are in ascending upTo order; last is Infinity.
export const SLABS: Record<"art6a" | "art14", Slab[]> = {
  art6a: [ // A §7.1 — Art 6(1)(a) as amended 2025, including 40 %
    { upTo: 10_000_000, rate: 0.35, cap: 7_000 },
    { upTo: 100_000_000, rate: 0.35, cap: null },
    { upTo: Infinity, rate: 0.7, cap: 2_100_000 },
  ],
  art14: [ // A §7.1 — Art 14 bond, without 40 %
    { upTo: 10_000_000, rate: 0.25, cap: 5_000 },
    { upTo: 100_000_000, rate: 0.25, cap: null },
    { upTo: Infinity, rate: 0.5, cap: 1_500_000 },
  ],
};

export type LeaseBand = {
  upToYears: number; // term in years, inclusive of the upper bound as A §8 prints it; Infinity for the last
  basis: "fixed" | "rent" | "mv"; // fixed rupees, percent of average annual rent, percent of max(jantri, consideration)
  fixed?: { res: number; com: number }; // basis "fixed": rupees
  rate?: number; // percent
  min?: { res: number; com: number }; // minimum rupees
  extras: boolean; // add extrasRate on premium, deposit and tax
};
// A §8 — Art 30 as amended 2025 (owner item 2).
export const LEASE = {
  bands: [
    { upToYears: 1, basis: "fixed", fixed: { res: 700, com: 1400 }, extras: true }, // A §8 — term < 1 yr
    { upToYears: 5, basis: "rent", rate: 1.4, min: { res: 1400, com: 7000 }, extras: true }, // A §8 — 1 to 5 yrs
    { upToYears: 15, basis: "rent", rate: 2.8, min: { res: 14000, com: 14000 }, extras: true }, // A §8 — 5 to 15 yrs
    { upToYears: 30, basis: "rent", rate: 4.2, min: { res: 28000, com: 28000 }, extras: true }, // A §8 — 15 to 30 yrs
    { upToYears: 99, basis: "mv", rate: 3.5, extras: false }, // A §8 — 30 to 99 yrs, on max(jantri, consideration)
    { upToYears: Infinity, basis: "mv", rate: 4.9, extras: false }, // A §8 — over 99 yrs
  ] as LeaseBand[],
  extrasRate: 4.9, // A §8 — percent on premium + deposit + tax, slabs up to 30 yrs
} as const;

// A §9 — office fees.
export const OFFICE = {
  perPage: 20, // A §9 — rupees per page
  minPages: 50, // A §9 — minimum pages charged
  perCopy: 50, // A §9 — rupees per index / certified copy
} as const;

// Fee table Note 19 (owner item 3), ruling R33: the ₹0 fee for a woman-only transferee is for
// documents that transfer ownership, and only where the fee is ad valorem (releaseF keeps its fixed fee).
export const WOMAN_FEE_DOCS: readonly DocKey[] = [
  "sale", "agrPoss", "certSale", "exchange", "giftFam", "gift", "release", "releaseF", "settle", "settleC", "leaseTr", "poaSale",
];

// A §7.3 — TDS note (owner item 5). Informational, not added to the total.
// Ruling R31: only documents that transfer for a price, and only when a consideration is entered.
export const TDS: { threshold: number; rate: number; docs: readonly DocKey[] } = {
  threshold: 5_000_000,
  rate: 0.01,
  docs: ["sale", "agrPoss", "certSale", "release", "leaseTr", "poaSale"],
};

// Design doc, "Rules the owner must confirm before launch", items 1-8.
export const OWNER_ITEMS: { id: number; text: string; confirmed: boolean }[] = [
  { id: 1, text: "Every row of the A §7 document table: rate, fixed amount, fee, cap, and what the value for duty is.", confirmed: false },
  { id: 2, text: "Art 6(1)(a) and Art 30 as amended 2025: the slab tables (A §7.1) and the lease engine (A §8). Note the Art 6(1)(a) cliff: ₹7,000 on ₹1,00,00,000 (0.35 % capped at ₹7,000) but ₹35,001 on ₹1,00,00,001 (0.35 % with no cap); Art 14 has the same cliff, ₹5,000 to ₹25,001.", confirmed: false },
  { id: 3, text: "Registration fee of ₹0 for a woman-only transferee (fee table Note 19), on ownership-transfer documents only: sale, agrPoss, certSale, exchange, giftFam, gift, release, releaseF, settle, settleC, leaseTr, poaSale. Mortgages, charges, partition and the rest pay the normal fee; releaseF keeps its fixed Art 49(a) fee.", confirmed: false },
  { id: 4, text: "Art 49(a) release fee by area class, ₹450 / ₹300 / ₹150, mapped as Corporation book, Nagarpalika, Rural.", confirmed: false },
  { id: 5, text: "The TDS note: 1 % of the higher of consideration and stamp-duty value where either is ₹50,00,000 or more (194-IA proviso as amended 2022, Income-tax Act 2025 Sec 393(1)). Shown only when a consideration is entered and only on these documents: sale, agrPoss, certSale, release, leaseTr, poaSale (exchange and agrNo left out); never on the agri book. Form 141, 20 % without PAN.", confirmed: false },
  { id: 6, text: "Fee table Note 10(1)(a): ₹100 fee on a sale deed when 1 % was paid on a registered agreement with possession.", confirmed: false },
  { id: 7, text: "A survey on a district-road or highway row whose NA rate is not printed is valued as having no NA rate, so para 18 applies.", confirmed: false },
  { id: 8, text: "Para 26 read as use the old village's row for a village carved out after 2011.", confirmed: false },
  { id: 9, text: "Depreciation on a flat, shop or office is limited so it never exceeds the property's own composite value (dep% × the lower of construction value and composite value).", confirmed: false },
];
export const ALL_CONFIRMED: boolean = OWNER_ITEMS.every((i) => i.confirmed);

// Design doc defaults.
export const DEFAULTS = {
  dholeraLandClass: "open" as "open" | "agri",
  multiSurvey: "highest" as "highest" | "split",
};
