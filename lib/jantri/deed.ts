// One deed, one or more properties (A §11): the deed's value, duty and notes,
// and which jantri book stands for the deed in the duty engine. The book picks the Art 49(a) fee class
// (Corporation / Nagarpalika / rural) and keeps the TDS note off agricultural
// land.
import type { Book, Row } from "./types.ts";
import type { PropertyType, Valuation } from "./value.ts";
import { compareDocs, deedValue, dutyAndFees, type DutyResult } from "./duty.ts";
import { docFields, toDocInput, type DocForm } from "./form.ts";

/**
 * The book of one property: the urban row's book when an urban row is in
 * use; else, on the rural side, "agri" when the property is agricultural land
 * (agri, agri → NA, a Dholera F.P. valued at the agri rate) and "na" for
 * everything else (a plot, a house, an F.P. valued as open land).
 */
export function bookFor(sources: Row[], agriLand: boolean): Book {
  const urban = sources.find((r) => r.book === "corp" || r.book === "np");
  if (urban) return urban.book;
  return agriLand ? "agri" : "na";
}

const ORDER: Book[] = ["corp", "np", "na", "agri"];

/**
 * The book of a deed with several properties: the most urban one. A deed
 * with any non-agricultural property gets the TDS note when the value calls
 * for it, and the higher Art 49(a) fee class applies.
 */
export function deedBook(books: Book[]): Book {
  return ORDER.find((b) => books.includes(b)) ?? "na";
}

/** Agricultural land for the book choice: an agri or agri → NA property, or a Dholera F.P. valued at the agri rate. */
export function isAgriLand(p: { type: PropertyType | null } | { fpLandClass: "open" | "agri" }): boolean {
  return "type" in p ? p.type === "agri" || p.type === "agri2na" : p.fpLandClass === "agri";
}

/** What the deed needs of each property. */
export type DeedItem = { valuation: { value: number }; book: Book; ews: boolean };

/** The properties on the deed: those already added, plus the current one once it has a value. */
export function deedEntries<T extends DeedItem>(deed: T[], current: T | null): T[] {
  return [...deed, ...(current && current.valuation.value > 0 ? [current] : [])];
}

export type DeedDuty = {
  jv: number;
  book: Book;
  /** Every property is an EWS house (R28): duty on the allotment price. */
  ews: boolean;
  duty: DutyResult;
  compare: ReturnType<typeof compareDocs>;
  /**
   * ewsMixed: only some properties are EWS houses, so the normal rule applies (R28).
   * tdsMixed: agricultural land and other property on one deed; TDS is on the
   * non-agricultural part only, so no amount is given (R27).
   */
  notes: ("ewsMixed" | "tdsMixed")[];
};

/** Duty, fee and compare table for the whole deed: one jantri value (the sum), one consideration. */
export function deedDuty(items: DeedItem[], form: DocForm): DeedDuty {
  const jv = deedValue(items.map((i) => i.valuation.value));
  const book = deedBook(items.map((i) => i.book));
  const someEws = items.some((i) => i.ews);
  const ews = items.length > 0 && items.every((i) => i.ews);
  const input = toDocInput(form, { ews });
  let duty = dutyAndFees(form.doc, jv, input, { book });
  const notes: DeedDuty["notes"] = [];
  if (someEws && !ews && docFields(form.doc).ews) notes.push("ewsMixed");
  const mixedAgri = items.some((i) => i.book === "agri") && items.some((i) => i.book !== "agri");
  if (mixedAgri && duty.notes.includes("tds")) {
    const tds = duty.tds;
    duty = {
      ...duty,
      tds: undefined,
      notes: duty.notes.filter((n) => n !== "tds"),
      lines: duty.lines.filter((l) => !(l.text.startsWith("TDS") && l.amount === tds)),
    };
    notes.push("tdsMixed");
  }
  return { jv, book, ews, duty, compare: compareDocs(jv, input, { book }), notes };
}

/**
 * A property's valuation as the deed shows it. On a mixed EWS deed (R28) the
 * normal rule applies, so the EWS house's advice to enter the allotment price
 * as the consideration would contradict the deed's note: it is left out.
 */
export function forDeed(v: Valuation, notes: DeedDuty["notes"]): Valuation {
  if (!notes.includes("ewsMixed")) return v;
  return {
    ...v,
    warnings: v.warnings.filter((w) => w !== "ews"),
    lines: v.lines.filter((l) => !(l.para === "14" && l.text.startsWith("EWS scheme house"))),
  };
}
