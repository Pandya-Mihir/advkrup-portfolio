// The page's form state (every field as typed) and its conversion to the
// engine's inputs. Rules: a blank optional field stays undefined so the
// engine's default applies (8 sq m parking, 100 % share, 50 pages, no
// consideration); a blank required area goes as 0 and the engine answers
// with a message; a field the chosen type or document does not show never
// reaches the engine. A Dholera final plot's form converts the same way.
import type { Book } from "./types.ts";
import type { PropertyInput, PropertyType, AddOns } from "./value.ts";
import { defaultLoc } from "./value.ts";
import type { DocInput } from "./duty.ts";
import { DOCS, WOMAN_FEE_DOCS, type DocKey, type UnitKey } from "./rules.ts";
import type { RateResult } from "./rates.ts";
import type { DholeraFPInput } from "./dholera.ts";
import { asciiDigits } from "./format.ts";
import type { TypeOption } from "./advice.ts";

/**
 * A typed number: Gujarati digits, Indian grouping commas, spaces and the
 * rupee sign are accepted; what is left must be digits with at most one
 * decimal point ("45 lakh", "0x10", "1e5" and "-5" are not numbers). Blank is
 * undefined; anything unreadable is NaN, and the page flags it (unreadable).
 */
export function num(s: string): number | undefined {
  const c = asciiDigits(s).replace(/[,\s₹]/g, "");
  if (c === "") return undefined;
  return /^(\d+\.?\d*|\.\d+)$/.test(c) ? Number(c) : NaN;
}

/** Text the user typed that num() cannot read (blank is fine). */
export const unreadable = (s: string): boolean => Number.isNaN(num(s));

export type AddOnsForm = {
  coveredCars: string; coveredArea: string; openCars: string; openArea: string;
  terrace: string; basement: string; mezzanine: string; adjoining: string;
  oldTenancy: boolean; ews: boolean;
};

export type PropertyForm = {
  type: PropertyType | null;
  area: string; unit: UnitKey; areaKind: "bu" | "cp" | "sbu";
  /** "0"-"3" for a flat, "0" | "1" | "2" | "b" for a shop, office or bank. */
  floor: string;
  lift: boolean; top: boolean; age: string; frontage: boolean; mall: boolean;
  /** "" = the book's default (defaultLoc). */
  loc: "" | "u" | "r";
  landArea: string; landUnit: UnitKey; builtArea: string; builtUnit: UnitKey;
  structure: "rcc" | "lb" | "semi"; indStructure: "indrcc" | "indsh";
  stage: "done" | "ns" | "ws";
  landUse: "res" | "com" | "gres" | "gcom" | "agri";
  plotUse: "res" | "com" | "ind" | "gres" | "gcom";
  agriClass: "irr" | "nonirr" | "kharaba" | "mineral";
  newTenure: boolean;
  purpose: "res" | "ind" | "forestInd" | "afforest";
  addOns: AddOnsForm;
};

// The form field each type's sub-options live in (typeOptions' `sub`).
const SUB_FIELD: Partial<Record<PropertyType, "landUse" | "plotUse" | "agriClass" | "purpose" | "floor">> = {
  house: "landUse", plot: "plotUse", agri: "agriClass", agri2na: "purpose", bankhosp: "floor",
};

/** The form patch for choosing `type`: keeps the sub-option if it has a rate, else takes the first that has. */
export function chooseType(type: PropertyType, form: PropertyForm, opts: Record<PropertyType, TypeOption> | null): Partial<PropertyForm> {
  const patch: Partial<PropertyForm> = { type };
  const field = SUB_FIELD[type];
  const sub = opts?.[type].sub;
  if (field && sub && sub[form[field]] === false) {
    const first = Object.keys(sub).find((k) => sub[k]);
    if (first) Object.assign(patch, { [field]: first });
  }
  return patch;
}

export function emptyPropertyForm(): PropertyForm {
  return {
    type: null, area: "", unit: "sqm", areaKind: "bu", floor: "0", lift: false, top: false, age: "",
    frontage: true, mall: false, loc: "", landArea: "", landUnit: "sqm", builtArea: "", builtUnit: "sqm",
    structure: "rcc", indStructure: "indrcc", stage: "done", landUse: "res", plotUse: "res", agriClass: "irr",
    newTenure: false, purpose: "res",
    addOns: {
      coveredCars: "", coveredArea: "", openCars: "", openArea: "",
      terrace: "", basement: "", mezzanine: "", adjoining: "", oldTenancy: false, ews: false,
    },
  };
}

// The add-ons the page offers per type (add-ons.tsx): adjoining land only at a
// composite rate (GR para 12), old tenancy and EWS only on a residential flat or house.
const COMPOSITE: PropertyType[] = ["flat", "shop", "office", "bankhosp"];
const RESIDENTIAL: PropertyType[] = ["flat", "house"];

function addOnsOf(a: AddOnsForm, type: PropertyType): AddOns {
  const out: AddOns = {};
  const cars = (n: string, area: string) => {
    const c = num(n);
    return c !== undefined && c > 0 ? { cars: c, area: num(area) } : undefined;
  };
  const covered = cars(a.coveredCars, a.coveredArea);
  const open = cars(a.openCars, a.openArea);
  if (covered) out.coveredParking = covered;
  if (open) out.openParking = open;
  for (const k of ["terrace", "basement", "mezzanine", "adjoining"] as const) {
    const v = num(a[k]);
    if (v !== undefined && (k !== "adjoining" || COMPOSITE.includes(type))) out[k] = v;
  }
  if (a.oldTenancy && RESIDENTIAL.includes(type)) out.oldTenancy = true;
  if (a.ews && RESIDENTIAL.includes(type)) out.ews = true;
  return out;
}

/** The engine input for the form, or null while no type is chosen. */
export function toPropertyInput(f: PropertyForm, book: Book): PropertyInput | null {
  const area = num(f.area) ?? 0;
  const age = num(f.age) ?? 0;
  const loc = f.loc || defaultLoc(book);
  const land = { area: num(f.landArea) ?? 0, unit: f.landUnit };
  const built = { area: num(f.builtArea) ?? 0, unit: f.builtUnit };
  const shopFloor = (f.floor === "3" ? "2" : ["0", "1", "2", "b"].includes(f.floor) ? f.floor : "0") as "0" | "1" | "2" | "b";
  const common = { addOns: f.type ? addOnsOf(f.addOns, f.type) : {} };
  switch (f.type) {
    case null: return null;
    case "flat": {
      const n = Number(f.floor);
      const floor = (Number.isInteger(n) && n >= 0 && n <= 3 ? n : 0) as 0 | 1 | 2 | 3;
      return { type: "flat", area, unit: f.unit, areaKind: f.areaKind, floor, lift: f.lift, top: f.top, age, addOns: common.addOns, loc };
    }
    case "shop":
      return { type: "shop", area, unit: f.unit, areaKind: f.areaKind, floor: shopFloor, frontage: f.frontage, mall: f.mall, age, addOns: common.addOns, loc };
    case "office":
    case "bankhosp":
      return { type: f.type, area, unit: f.unit, areaKind: f.areaKind, floor: shopFloor, age, addOns: common.addOns, loc };
    case "house":
      return { type: "house", land, landUse: f.landUse, built, structure: f.structure, loc, age, stage: f.stage, addOns: common.addOns };
    case "ind":
      return { type: "ind", land, built, structure: f.indStructure, loc, age, stage: f.stage, addOns: common.addOns };
    case "plot":
      return { type: "plot", area, unit: f.unit, use: f.plotUse };
    case "agri":
      return { type: "agri", area, unit: f.unit, cls: f.agriClass, newTenure: f.newTenure };
    case "agri2na":
      return { type: "agri2na", area, unit: f.unit, purpose: f.purpose };
  }
}

export type DocForm = {
  doc: DocKey;
  consideration: string; share: string; loan: string;
  monthlyRent: string; months: string; premium: string; deposit: string; taxByTenant: string; escalation: string;
  leaseUse: "r" | "c";
  transferee: "m" | "f";
  pages: string; copies: string; extraStamp: string;
  advancePaid: string; rep3: boolean; agreementFeePaid: boolean;
};

export function emptyDocForm(): DocForm {
  return {
    doc: "sale", consideration: "", share: "", loan: "",
    monthlyRent: "", months: "", premium: "", deposit: "", taxByTenant: "", escalation: "", leaseUse: "r",
    transferee: "m", pages: "", copies: "", extraStamp: "", advancePaid: "", rep3: false, agreementFeePaid: false,
  };
}

/**
 * The inputs a document shows (pages, copies and extra stamp always):
 * the transferee for an ownership-transfer document (R33); consideration where the value for duty can be the price (mv,
 * share, deal, lease); share for share documents; loan for loan documents;
 * the lease block for a lease; rep3 for an equitable mortgage; the agreement
 * fields for a sale (R19); EWS where duty can move to the allotment price
 * (mv, share; R15).
 */
export function docFields(doc: DocKey) {
  const base = DOCS[doc].base;
  return {
    consideration: base === "mv" || base === "share" || base === "deal" || base === "lease",
    share: base === "share",
    loan: base === "loan",
    lease: doc === "lease",
    rep3: doc === "eqMort",
    saleOnly: doc === "sale",
    ews: base === "mv" || base === "share",
    transferee: WOMAN_FEE_DOCS.includes(doc),
  };
}

/** The engine input for the document. `ews`: a property on the deed is an EWS house (its add-on). */
export function toDocInput(f: DocForm, opts: { ews: boolean }): DocInput {
  const show = docFields(f.doc);
  const out: DocInput = { transferee: show.transferee ? f.transferee : "m" };
  const put = <K extends keyof DocInput>(k: K, v: DocInput[K] | undefined) => { if (v !== undefined) out[k] = v; };
  if (show.consideration) put("consideration", num(f.consideration));
  if (show.share) put("share", num(f.share));
  if (show.loan) put("loan", num(f.loan));
  if (show.lease && (num(f.monthlyRent) !== undefined || num(f.months) !== undefined)) {
    out.lease = {
      monthlyRent: num(f.monthlyRent) ?? 0, months: num(f.months) ?? 0,
      premium: num(f.premium), deposit: num(f.deposit), taxByTenant: num(f.taxByTenant),
      escalationPct: num(f.escalation), use: f.leaseUse,
    };
  }
  if (show.rep3 && f.rep3) out.rep3 = true;
  if (show.saleOnly) {
    put("advancePaid", num(f.advancePaid));
    if (f.agreementFeePaid) out.agreementFeePaid = true;
  }
  if (show.ews && opts.ews) out.ews = true;
  put("pages", num(f.pages));
  put("copies", num(f.copies));
  put("extraStamp", num(f.extraStamp));
  return out;
}

export type FpForm = {
  scheme: string; fp: string; fpArea: string; unit: UnitKey;
  /** Original survey numbers as typed, comma separated. */
  surveys: string;
  /** Each survey's part of the F.P. area, keyed by the normalised survey number (split method). */
  areas: Record<string, string>;
  agriClass: "irr" | "nonirr";
  /** null = the owner's default (DEFAULTS). */
  landClass: "open" | "agri" | null;
  multi: "highest" | "split" | null;
};

export function emptyFpForm(): FpForm {
  return { scheme: "", fp: "", fpArea: "", unit: "sqm", surveys: "", areas: {}, agriClass: "irr", landClass: null, multi: null };
}

/** The valueDholeraFP input for the form, with each survey's current rates already looked up. */
export function toFpInput(f: FpForm, surveys: { number: string; rates: RateResult }[]): DholeraFPInput {
  return {
    scheme: num(f.scheme) ?? 0,
    fp: f.fp.trim(),
    fpArea: num(f.fpArea) ?? 0,
    unit: f.unit,
    agriClass: f.agriClass,
    surveys: surveys.map((s) => ({ number: s.number, rates: s.rates, area: num(f.areas[s.number] ?? "") })),
  };
}
