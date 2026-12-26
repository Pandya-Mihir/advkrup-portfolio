// What the property step may offer on the rows in use, and the engine's
// messages in the page's language. The engine is asked directly (a probe of
// one sq m per option), so the page never disagrees with the valuation.
import type { Book, RateKey } from "./types.ts";
import type { RateResult } from "./rates.ts";
import { valueProperty, RATE_NAMES, PROPERTY_TYPES, type PropertyInput, type PropertyType } from "./value.ts";
import { t, type Lang, type StringKey } from "./strings.ts";

export type TypeOption = {
  /** Some option of the type has a rate. */
  ok: boolean;
  /** The engine's advice (English) when no option has a rate; shown through warningText. */
  advice?: string;
  /** Per sub-option (land use, plot use, land class, purpose, bank floor): has a rate. */
  sub: Record<string, boolean>;
};

const addOns = {};
const PROBES: Record<PropertyType, Record<string, PropertyInput>> = {
  flat: { "": { type: "flat", area: 1, unit: "sqm", areaKind: "bu", floor: 0, lift: false, top: false, age: 0, addOns } },
  shop: { "": { type: "shop", area: 1, unit: "sqm", areaKind: "bu", floor: "0", frontage: true, mall: false, age: 0, addOns } },
  office: { "": { type: "office", area: 1, unit: "sqm", areaKind: "bu", floor: "0", age: 0, addOns } },
  bankhosp: Object.fromEntries((["0", "1", "2", "b"] as const).map((floor) =>
    [floor, { type: "bankhosp", area: 1, unit: "sqm", areaKind: "bu", floor, age: 0, addOns } satisfies PropertyInput])),
  house: Object.fromEntries((["res", "com", "gres", "gcom", "agri"] as const).map((landUse) =>
    [landUse, { type: "house", land: { area: 1, unit: "sqm" }, landUse, built: { area: 1, unit: "sqm" }, structure: "rcc", loc: "r", age: 0, stage: "done", addOns } satisfies PropertyInput])),
  ind: { "": { type: "ind", land: { area: 1, unit: "sqm" }, built: { area: 1, unit: "sqm" }, structure: "indrcc", loc: "r", age: 0, stage: "done", addOns } },
  plot: Object.fromEntries((["res", "com", "ind", "gres", "gcom"] as const).map((use) =>
    [use, { type: "plot", area: 1, unit: "sqm", use } satisfies PropertyInput])),
  agri: Object.fromEntries((["irr", "nonirr", "kharaba", "mineral"] as const).map((cls) =>
    [cls, { type: "agri", area: 1, unit: "sqm", cls, newTenure: false } satisfies PropertyInput])),
  agri2na: Object.fromEntries((["res", "ind", "forestInd", "afforest"] as const).map((purpose) =>
    [purpose, { type: "agri2na", area: 1, unit: "sqm", purpose } satisfies PropertyInput])),
};

/** Which of the 9 types (and which of their options) have a rate on the rows in use (A §4). */
export function typeOptions(r: RateResult, book: Book): Record<PropertyType, TypeOption> {
  const out = {} as Record<PropertyType, TypeOption>;
  for (const type of PROPERTY_TYPES) {
    const sub: Record<string, boolean> = {};
    let advice: string | undefined;
    for (const [k, input] of Object.entries(PROBES[type])) {
      const v = valueProperty(input, r, { book });
      sub[k] = v.value > 0;
      if (!sub[k] && advice === undefined) advice = v.warnings[v.warnings.length - 1];
    }
    const ok = Object.values(sub).some(Boolean);
    out[type] = { ok, ...(ok ? {} : { advice }), sub };
  }
  return out;
}

const EXACT: Record<string, StringKey> = {
  "Enter an area greater than zero": "warn.areaZero",
  "Enter a land area greater than zero": "warn.landAreaZero",
  "Enter a built-up area greater than zero": "warn.builtAreaZero",
  "Depreciation was limited to the property's own value (construction value is above the composite value)": "warn.depCapped",
  "Adjoining open land (GR para 12) applies to a flat, office or shop at a composite rate only; not applied": "warn.adjoiningNotApplied",
  "Old tenancy reduction (GR para 15) applies to residential property only; not applied": "warn.oldTenancyNotApplied",
  ews: "warn.ews",
  "Enter the F.P. area to value the final plot.": "dholera.fpAreaMissing",
  "Enter at least one survey number the final plot was formed from.": "dholera.surveysMissing",
};
const NO_RATE: [string, StringKey][] = [
  ["use Plot + construction (A §4)", "warn.noRateComposite"],
  ["take the adjoining zone, highest if several (GR para 23)", "warn.noRateAdjoining"],
  ["take the zone it falls in on the map (GR paras 20-23)", "warn.noRate"],
];
const RATE_BY_NAME = new Map(Object.entries(RATE_NAMES).map(([k, v]) => [v, k as RateKey]));

/** An engine warning in the page's language; one the page has no string for stays as the engine wrote it (R20). */
export function warningText(w: string, lang: Lang): string {
  const key = EXACT[w];
  if (key) return t(key, lang);
  const m = /^No (.+) rate in this zone — (.+)$/.exec(w);
  const rate = m ? RATE_BY_NAME.get(m[1]) : undefined;
  const tail = m ? NO_RATE.find(([text]) => text === m[2]) : undefined;
  if (rate && tail) return t(tail[1], lang, { rate: t(`rate.${rate}` as StringKey, lang) });
  return w;
}

/** A working line's paragraph chip: a bare GR paragraph ("5", "1(1)") gets "GR para"; a full reference stays as written. */
export function paraLabel(para: string, lang: Lang): string {
  return /^\d/.test(para) ? t("result.grPara", lang, { para }) : para;
}
