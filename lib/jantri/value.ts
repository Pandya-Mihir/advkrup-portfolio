// Jantri (market) value of a property from the current rates of its picked row,
// with the working lines. Rules: A §5, §6, §14 (docs/jantri/henil-patel-calculator-analysis.md)
// and GR paras 2-16 (docs/jantri/GR_13042023_JANTRI_2023_GUIDELINES.md).
import type { Book, Line, RateKey } from "./types.ts";
import type { RateResult } from "./rates.ts";
import { CONS, STAGE, DEPRECIATION, CARPET, type UnitKey } from "./rules.ts";
import { toSqm, formatINR, formatArea } from "./format.ts";

export const PROPERTY_TYPES = ["flat", "shop", "office", "bankhosp", "house", "plot", "agri", "agri2na", "ind"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export type AddOns = {
  coveredParking?: { cars: number; area?: number };
  openParking?: { cars: number; area?: number };
  terrace?: number; basement?: number; mezzanine?: number; adjoining?: number; // sq m
  oldTenancy?: boolean; ews?: boolean;
};
type AreaKind = "bu" | "cp" | "sbu";
type Floor = "0" | "1" | "2" | "b";
type Loc = "u" | "r";
type Land = { area: number; unit: UnitKey };
type Built = { area: number; unit: UnitKey };
// loc is optional on every composite type; it defaults to defaultLoc(book).
export type PropertyInput =
  | { type: "flat"; area: number; unit: UnitKey; areaKind: AreaKind; floor: 0 | 1 | 2 | 3; lift: boolean; top: boolean; age: number; addOns: AddOns; loc?: Loc }
  | { type: "shop"; area: number; unit: UnitKey; areaKind: AreaKind; floor: Floor; frontage: boolean; mall: boolean; age: number; addOns: AddOns; loc?: Loc }
  | { type: "office" | "bankhosp"; area: number; unit: UnitKey; areaKind: AreaKind; floor: Floor; age: number; addOns: AddOns; loc?: Loc }
  | { type: "house"; land: Land; landUse: "res" | "com" | "gres" | "gcom" | "agri"; built: Built; structure: "rcc" | "lb" | "semi"; loc: Loc; age: number; stage: keyof typeof STAGE; addOns: AddOns }
  | { type: "ind"; land: Land; built: Built; structure: "indrcc" | "indsh"; loc: Loc; age: number; stage: keyof typeof STAGE; addOns: AddOns }
  | { type: "plot"; area: number; unit: UnitKey; use: "res" | "com" | "ind" | "gres" | "gcom" }
  | { type: "agri"; area: number; unit: UnitKey; cls: "irr" | "nonirr" | "kharaba" | "mineral"; newTenure: boolean }
  | { type: "agri2na"; area: number; unit: UnitKey; purpose: "res" | "ind" | "forestInd" | "afforest" };

export type Valuation = { value: number; lines: Line[]; warnings: string[] };

export function defaultLoc(book: Book): Loc {
  return book === "corp" || book === "np" ? "u" : "r";
}

// Factor tables. Kept here, not in rules.ts.
const FLAT_SIZE = { small: 0.9, mid: 1, large: 1.2 }; // GR para 5: up to 100 sq m -10 %, 101-200 as is, above 200 +20 %
const FLAT_FLOOR_NO_LIFT = [1, 1, 0.95, 0.9]; // GR para 6: ground, 1st, 2nd, 3rd and above, without lift
const FLAT_FLOOR_LIFT = 1; // GR para 6: with lift, every floor
const FLAT_TOP_FLOOR_LIFT = 0.95; // GR para 6: top floor, with lift
const SHOP_FLOOR = { // GR para 10: [with road frontage, without]
  "0": [1, 0.75], "1": [0.75, 0.7], "2": [0.7, 0.65],
} as const;
const MALL_FACTOR = 1; // GR para 10: shopping mall, arcade or multiplex, no reduction
const BASEMENT_COMMERCIAL = 0.8; // GR para 8: commercial basement (shop, office, bank/hospital)
const BANK_SHOP_RATE_FLOORS: Floor[] = ["0", "1"]; // GR para 7: ground and first floor use the shop rate, above that the office rate
const MIN_PARKING_SQM = 8; // GR para 13: 8 sq m per car when not stated, and as the minimum
const PARKING_PCT = { covered: { res: 10, com: 20 }, open: { res: 5, com: 20 } }; // GR para 13
const TERRACE_PCT = 40; // GR para 11
const BASEMENT_PCT = { res: 40, com: 80 }; // GR para 8
const MEZZANINE_PCT = 70; // GR para 9
const ADJOINING_PCT = 30; // GR para 12: of the open-land rate
const OLD_TENANCY_FACTOR = 0.8; // GR para 15: residential tenanted over 15 years
const AGRI2NA_BIG_SQM = 10000; // GR para 16: industrial purpose above this area
const AGRI2NA_BIG_FACTOR = 0.8; // GR para 16: 20 % deduction
const COMMERCIAL: PropertyType[] = ["shop", "office", "bankhosp", "ind"]; // A §5 COM_TYPES

const NAME: Record<RateKey, string> = {
  openLand: "open land", flat: "flat", office: "office", shop: "shop", industrial: "industrial",
  agriIrrigated: "agri irrigated", agriNonIrrigated: "agri non-irrigated", kharaba: "kharaba", mineral: "mineral",
  naResidential: "NA residential", naCommercial: "NA commercial", naIndustrial: "NA industrial", naMineral: "NA mineral",
  gamtalResidential: "gamtal residential", gamtalCommercial: "gamtal commercial",
};
/** The rate names the engine's messages use ("No flat rate in this zone..."), so the page can map them back. */
export const RATE_NAMES: Readonly<Record<RateKey, string>> = NAME;
const pct = (n: number) => `${Math.round(n * 1000) / 1000}`;
const sqmText = (n: number) => `${formatArea(n)} sq m`;
const badArea = (n: unknown) => typeof n !== "number" || !Number.isFinite(n) || n <= 0;

function missingAdvice(key: RateKey): string {
  if (key === "flat" || key === "office" || key === "shop") return `No ${NAME[key]} rate in this zone — use Plot + construction (A §4)`;
  if (key.startsWith("gamtal") || key === "kharaba" || key === "mineral" || key === "naMineral")
    return `No ${NAME[key]} rate in this zone — take the adjoining zone, highest if several (GR para 23)`;
  return `No ${NAME[key]} rate in this zone — take the zone it falls in on the map (GR paras 20-23)`;
}

function depFraction(age: number): number {
  const a = Number.isFinite(age) && age > 0 ? age : 0;
  return Math.min(a * DEPRECIATION.perYear, DEPRECIATION.cap);
}

export function valueProperty(p: PropertyInput, r: RateResult, ctx: { book: Book }): Valuation {
  const lines: Line[] = [];
  const warnings: string[] = [];
  const zero = (w: string): Valuation => ({ value: 0, lines, warnings: [...warnings, w] });
  const rate = (k: RateKey): number | undefined => {
    const v = r.rates[k];
    return typeof v === "number" && Number.isFinite(v) ? v : undefined;
  };
  const first = (...keys: RateKey[]): { key: RateKey; v: number } | undefined => {
    for (const key of keys) { const v = rate(key); if (v !== undefined) return { key, v }; }
    return undefined;
  };
  const needRate = (...keys: RateKey[]): { key: RateKey; v: number } | string =>
    first(...keys) ?? missingAdvice(keys[0]);

  // Land-only types.
  if (p.type === "plot" || p.type === "agri" || p.type === "agri2na") {
    if (badArea(p.area)) return zero("Enter an area greater than zero");
    const sqm = toSqm(p.area, p.unit);
    let pick: { key: RateKey; v: number } | string;
    let label: string;
    let para: string | undefined;
    if (p.type === "plot") {
      const keys: Record<typeof p.use, RateKey[]> = {
        res: ["openLand", "naResidential"], com: ["naCommercial", "openLand"], ind: ["industrial", "naIndustrial"],
        gres: ["gamtalResidential"], gcom: ["gamtalCommercial"],
      };
      pick = needRate(...keys[p.use]);
      label = "Plot";
    } else if (p.type === "agri") {
      const key = ({ irr: "agriIrrigated", nonirr: "agriNonIrrigated", kharaba: "kharaba", mineral: "mineral" } as const)[p.cls];
      pick = needRate(key);
      label = "Agricultural land";
    } else {
      para = "16";
      label = "Agricultural land bought for non-agricultural use";
      if (p.purpose === "afforest") {
        // Ruling: para 16 says "agricultural rate" without a class, so take the higher of the two classes.
        const irr = rate("agriIrrigated"), non = rate("agriNonIrrigated");
        pick = irr === undefined && non === undefined
          ? missingAdvice("agriIrrigated")
          : (irr ?? -1) >= (non ?? -1) ? { key: "agriIrrigated", v: irr as number } : { key: "agriNonIrrigated", v: non as number };
      } else if (p.purpose === "res") pick = needRate("openLand", "naResidential");
      else pick = needRate("industrial", "naIndustrial", "openLand"); // para 16: industrial rate if the zone has one, else open land
    }
    if (typeof pick === "string") return zero(pick);
    let value = sqm * pick.v;
    lines.push({ text: `${label}: ${sqmText(sqm)} × ${formatINR(pick.v)} (${NAME[pick.key]})`, amount: value, ...(para ? { para } : {}) });
    if (p.type === "agri") {
      const perAcre = pick.v * toSqm(1, "acre");
      lines.push({ text: `Per acre equivalent: ${formatINR(perAcre)}` });
    }
    if (p.type === "agri2na" && p.purpose === "ind" && sqm > AGRI2NA_BIG_SQM) {
      const cut = value * (1 - AGRI2NA_BIG_FACTOR);
      value -= cut;
      lines.push({ text: `Less 20% for industrial land over 10,000 sq m (only with the competent authority's order)`, amount: -cut, para: "16" });
    }
    return { value, lines, warnings };
  }

  // Composite types: flat, shop, office, bankhosp, house, ind.
  const loc: Loc = p.type === "house" || p.type === "ind" ? p.loc : p.loc ?? defaultLoc(ctx.book);
  const commercial = COMMERCIAL.includes(p.type);
  let unitRate: number;
  let running = 0;

  if (p.type === "house" || p.type === "ind") {
    if (badArea(p.land?.area)) return zero("Enter a land area greater than zero");
    if (badArea(p.built?.area)) return zero("Enter a built-up area greater than zero");
    const landSqm = toSqm(p.land.area, p.land.unit);
    const builtSqm = toSqm(p.built.area, p.built.unit);
    let pick: { key: RateKey; v: number } | string;
    if (p.type === "ind") pick = needRate("industrial", "naIndustrial");
    else if (p.landUse === "agri") pick = needRate("agriIrrigated"); // A §5.5
    else if (p.landUse === "com") pick = needRate("naCommercial", "openLand");
    else if (p.landUse === "gres") pick = needRate("gamtalResidential");
    else if (p.landUse === "gcom") pick = needRate("gamtalCommercial");
    else pick = needRate("openLand", "naResidential");
    if (typeof pick === "string") return zero(pick);
    unitRate = pick.v;
    const landValue = landSqm * pick.v;
    const stageF = STAGE[p.stage] ?? 1;
    const consRate = CONS[p.structure][loc];
    const consValue = builtSqm * consRate * stageF;
    lines.push({ text: `Land: ${sqmText(landSqm)} × ${formatINR(pick.v)} (${NAME[pick.key]})`, amount: landValue });
    lines.push({ text: `Construction: ${sqmText(builtSqm)} × ${formatINR(consRate)} × ${pct(stageF)} (${p.structure}, ${loc === "u" ? "urban" : "rural"}${stageF < 1 ? ", incomplete" : ""})`, amount: consValue, para: "2" });
    running = landValue + consValue;
    const d = depFraction(p.age);
    if (d > 0) {
      const dep = consValue * d;
      running -= dep;
      lines.push({ text: `Less depreciation ${pct(d * 100)}% (age ${p.age} years) on construction ${formatINR(consValue)}`, amount: -dep, para: "3" });
    }
  } else {
    if (badArea(p.area)) return zero("Enter an area greater than zero");
    const areaSqm = toSqm(p.area, p.unit);
    const builtSqm = p.areaKind === "cp" ? areaSqm * CARPET : areaSqm;
    if (p.areaKind === "cp") lines.push({ text: `Carpet ${sqmText(areaSqm)} × ${CARPET} = built-up ${sqmText(builtSqm)}`, para: "4" });
    // Which rate, which factor.
    let unitKey: RateKey;
    let factor = 1;
    let factorText = "";
    let para: string | undefined;
    if (p.type === "flat") {
      unitKey = "flat";
      const size = builtSqm <= 100 ? FLAT_SIZE.small : builtSqm <= 200 ? FLAT_SIZE.mid : FLAT_SIZE.large;
      const fl = p.lift ? (p.top ? FLAT_TOP_FLOOR_LIFT : FLAT_FLOOR_LIFT) : FLAT_FLOOR_NO_LIFT[Math.min(Math.max(p.floor, 0), 3)];
      factor = size * fl; factorText = ` × ${pct(size)} × ${pct(fl)}`; para = "5";
    } else if (p.type === "shop") {
      unitKey = "shop";
      if (p.floor === "b") { factor = BASEMENT_COMMERCIAL; para = "8"; }
      else if (p.mall) { factor = MALL_FACTOR; para = "10"; }
      else { factor = SHOP_FLOOR[p.floor][p.frontage ? 0 : 1]; para = "10"; }
      factorText = ` × ${pct(factor)}`;
    } else if (p.type === "office") {
      unitKey = "office";
      if (p.floor === "b") { factor = BASEMENT_COMMERCIAL; factorText = ` × ${pct(factor)}`; para = "8"; }
    } else {
      unitKey = BANK_SHOP_RATE_FLOORS.includes(p.floor) ? "shop" : "office"; para = "7";
      if (p.floor === "b") { factor = BASEMENT_COMMERCIAL; factorText = ` × ${pct(factor)}`; para = "8"; }
    }
    const v = rate(unitKey);
    if (v === undefined) return zero(missingAdvice(unitKey));
    unitRate = v;
    const base = builtSqm * v * factor;
    const typeName = ({ flat: "Flat", shop: "Shop", office: "Office", bankhosp: "Bank or hospital" } as const)[p.type];
    lines.push({ text: `${typeName}: ${sqmText(builtSqm)} × ${formatINR(v)} (${NAME[unitKey]})${factorText}`, amount: base, ...(para ? { para } : {}) });
    running = base;
    const d = depFraction(p.age);
    if (d > 0) {
      const consRate = CONS.rcc[loc];
      const consValue = builtSqm * consRate;
      const capped = consValue > base; // R11: construction part cannot exceed the composite value
      const dep = Math.min(consValue, base) * d;
      running -= dep;
      lines.push({ text: `Less depreciation ${pct(d * 100)}% (age ${p.age} years) on ${capped ? `the property's own value ${formatINR(base)}, limited from construction ${sqmText(builtSqm)} × ${formatINR(consRate)}` : `construction ${sqmText(builtSqm)} × ${formatINR(consRate)}`}`, amount: -dep, para: "3" });
      if (capped) warnings.push("Depreciation was limited to the property's own value (construction value is above the composite value)");
    }
  }

  // Add-ons (A §6). The unit rate is the composite rate before size and floor factors.
  const a = p.addOns ?? {};
  const cls = commercial ? "com" : "res";
  const add = (text: string, amount: number, para: string) => {
    running += amount;
    lines.push({ text, amount, para });
  };
  const parking = (kind: "covered" | "open", spec?: { cars: number; area?: number }) => {
    if (!spec || !(spec.cars > 0)) return;
    const each = Math.max(spec.area !== undefined && Number.isFinite(spec.area) ? spec.area : MIN_PARKING_SQM, MIN_PARKING_SQM);
    const pc = PARKING_PCT[kind][cls];
    add(`${kind === "covered" ? "Covered" : "Open"} parking ${spec.cars} × ${sqmText(each)} × ${formatINR(unitRate)} × ${pc}%`,
      spec.cars * each * unitRate * pc / 100, "13");
  };
  parking("covered", a.coveredParking);
  parking("open", a.openParking);
  const areaAdd = (label: string, sqm: number | undefined, pc: number, para: string) => {
    if (sqm === undefined || !(sqm > 0)) return;
    add(`${label} ${sqmText(sqm)} × ${formatINR(unitRate)} × ${pc}%`, sqm * unitRate * pc / 100, para);
  };
  areaAdd("Terrace", a.terrace, TERRACE_PCT, "11");
  areaAdd("Basement", a.basement, BASEMENT_PCT[cls], "8");
  areaAdd("Mezzanine", a.mezzanine, MEZZANINE_PCT, "9");
  if (a.adjoining !== undefined && a.adjoining > 0 && !(p.type === "flat" || p.type === "shop" || p.type === "office" || p.type === "bankhosp")) {
    warnings.push("Adjoining open land (GR para 12) applies to a flat, office or shop at a composite rate only; not applied");
  } else if (a.adjoining !== undefined && a.adjoining > 0) {
    const open = rate("openLand");
    if (open === undefined) warnings.push(missingAdvice("openLand") + " for the adjoining land");
    else add(`Adjoining open land ${sqmText(a.adjoining)} × ${formatINR(open)} × ${ADJOINING_PCT}%`, a.adjoining * open * ADJOINING_PCT / 100, "12");
  }
  if (a.oldTenancy) {
    if (p.type === "flat" || p.type === "house") {
      add(`Less 20% for residential tenancy over 15 years on ${formatINR(running)}`, -running * (1 - OLD_TENANCY_FACTOR), "15");
    } else warnings.push("Old tenancy reduction (GR para 15) applies to residential property only; not applied");
  }
  if (a.ews) {
    warnings.push("ews");
    lines.push({ text: "EWS scheme house: value unchanged; duty is on the allotment price, enter it as the consideration", para: "14" });
  }
  return { value: running, lines, warnings };
}
