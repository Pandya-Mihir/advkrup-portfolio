import { test } from "node:test";
import assert from "node:assert/strict";
import type { Book, Rates, Row } from "../lib/jantri/types.ts";
import { currentRates } from "../lib/jantri/rates.ts";
import { bookFor, deedBook, isAgriLand, deedEntries, deedDuty, forDeed, type DeedItem } from "../lib/jantri/deed.ts";
import { valueProperty } from "../lib/jantri/value.ts";
import { emptyDocForm, type DocForm } from "../lib/jantri/form.ts";
import { typeOptions, warningText, paraLabel } from "../lib/jantri/advice.ts";

let id = 0;
const row = (book: Book, rates: Rates, extra: Partial<Row> = {}): Row => ({
  id: ++id, book, taluka: "T", area: "A", tp: null, zone: "", kind: null,
  numbers: "", others: false, rates, category: null, page: 1, ...extra,
});

test("bookFor: an urban row gives its book; rural land gives agri for farm land, NA otherwise", () => {
  assert.equal(bookFor([row("corp", {})], false), "corp");
  assert.equal(bookFor([row("np", {})], true), "np");
  assert.equal(bookFor([row("agri", {}), row("na", {})], true), "agri");
  assert.equal(bookFor([row("agri", {}), row("na", {})], false), "na");
  assert.equal(bookFor([], false), "na");
});

test("deedBook: the most urban book of the deed decides (Corporation, Nagarpalika, NA, agri)", () => {
  assert.equal(deedBook(["agri", "na"]), "na");
  assert.equal(deedBook(["agri", "np", "corp"]), "corp");
  assert.equal(deedBook(["agri", "agri"]), "agri");
  assert.equal(deedBook([]), "na");
});

test("typeOptions: a rural survey has no flat, shop or office rate, with A §4's advice", () => {
  const rural = currentRates({ agri: row("agri", { agriIrrigated: 61, agriNonIrrigated: 59 }), na: row("na", {}) });
  const o = typeOptions(rural, "na");
  assert.equal(o.flat.ok, false);
  assert.deepEqual(warningText(o.flat.advice!, "en"), "No Flat rate in this zone. Value it as a plot with construction.");
  assert.equal(o.shop.ok, false);
  assert.equal(o.office.ok, false);
  assert.equal(o.bankhosp.ok, false);
  assert.equal(o.agri.ok, true);
  assert.equal(o.agri.sub.irr, true);
  assert.equal(o.agri.sub.kharaba, false);
  assert.equal(o.plot.ok, true); // para 18 gives the NA rates
  assert.equal(o.plot.sub.gres, false);
  assert.equal(o.house.ok, true);
});

test("typeOptions: an urban zone with every rate allows every composite type", () => {
  const amb = currentRates({ urban: row("corp", { openLand: 35000, flat: 19250, office: 33500, shop: 57500 }) });
  const o = typeOptions(amb, "corp");
  for (const k of ["flat", "shop", "office", "bankhosp", "house", "plot"] as const) assert.equal(o[k].ok, true, k);
  assert.equal(o.agri.ok, false);
  assert.match(warningText(o.agri.advice!, "en"), /No Agricultural, irrigated rate in this zone/);
});

test("warningText: engine warnings map to page strings in both languages, unknown ones stay as written", () => {
  assert.equal(warningText("Enter an area greater than zero", "en"), "Enter an area greater than zero.");
  assert.match(warningText("Enter an area greater than zero", "gu"), /[઀-૿]/);
  assert.equal(warningText("ews", "en").startsWith("EWS house"), true);
  assert.equal(
    warningText("No gamtal residential rate in this zone — take the adjoining zone, highest if several (GR para 23)", "en"),
    "No Gamtal residential rate in this zone. Take the adjoining zone, the highest if there are several (GR para 23).",
  );
  assert.equal(warningText("Enter the F.P. area to value the final plot.", "en"), "Enter the F.P. area to value the final plot.");
  assert.equal(warningText("Something new", "gu"), "Something new");
});

test("paraLabel: a bare GR paragraph gets the GR prefix; a full reference is shown as is", () => {
  assert.equal(paraLabel("5", "en"), "GR para 5");
  assert.equal(paraLabel("1(1)", "en"), "GR para 1(1)");
  assert.equal(paraLabel("Art 20(a)", "en"), "Art 20(a)");
  assert.equal(paraLabel("Fee table Note 19", "en"), "Fee table Note 19");
  assert.equal(paraLabel("GR para 14", "en"), "GR para 14");
});

const item = (value: number, book: Book, ews = false): DeedItem => ({ valuation: { value }, book, ews });
const sale = (o: Partial<DocForm> = {}): DocForm => ({ ...emptyDocForm(), ...o });

test("isAgriLand: agri and agri → NA types, and an F.P. at the agri land class, are agricultural land", () => {
  assert.equal(isAgriLand({ type: "agri" }), true);
  assert.equal(isAgriLand({ type: "agri2na" }), true);
  assert.equal(isAgriLand({ type: "plot" }), false);
  assert.equal(isAgriLand({ type: null }), false);
  assert.equal(isAgriLand({ fpLandClass: "agri" }), true);
  assert.equal(isAgriLand({ fpLandClass: "open" }), false);
});

test("deedEntries: the deed's properties plus the current one only once it has a value", () => {
  const a = item(100, "corp"), cur = item(0, "corp");
  assert.deepEqual(deedEntries([a], cur), [a]);
  assert.deepEqual(deedEntries([a], null), [a]);
  const c2 = item(50, "corp");
  assert.deepEqual(deedEntries([a], c2), [a, c2]);
});

test("deedDuty: values summed, the most urban book, one consideration for the deed", () => {
  const r = deedDuty([item(3_118_500, "corp"), item(1_559_250, "corp")], sale());
  assert.equal(r.jv, 4_677_750);
  assert.equal(r.book, "corp");
  assert.equal(r.duty.stamp, 229_210);
  assert.equal(r.duty.reg, 46_778);
  assert.deepEqual(r.notes, []);
});

test("deedDuty: EWS moves the value for duty to the allotment price only when every property is EWS", () => {
  const all = deedDuty([item(2_000_000, "na", true)], sale({ consideration: "500000" }));
  assert.equal(all.ews, true);
  assert.equal(all.duty.valueForDuty, 500_000);
  assert.deepEqual(all.notes, []);
  const mixed = deedDuty([item(2_000_000, "na", true), item(3_000_000, "corp")], sale({ consideration: "500000" }));
  assert.equal(mixed.ews, false);
  assert.equal(mixed.duty.valueForDuty, 5_000_000);
  assert.deepEqual(mixed.notes, ["ewsMixed"]);
});

test("deedDuty: a deed of agricultural land and other property shows no TDS amount, only the caveat", () => {
  // R31: the TDS note needs a consideration.
  const r = deedDuty([item(6_000_000, "agri"), item(1_000_000, "na")], sale({ consideration: "6000000" }));
  assert.equal(r.book, "na");
  assert.equal(r.duty.tds, undefined);
  assert.ok(!r.duty.notes.includes("tds"));
  assert.ok(!r.duty.lines.some((l) => l.text.startsWith("TDS")));
  assert.deepEqual(r.notes, ["tdsMixed"]);
  assert.equal(r.duty.total, r.duty.stamp + r.duty.reg + r.duty.office);
  // Non-agricultural deed: the TDS note and amount stay.
  const plain = deedDuty([item(6_000_000, "na")], sale({ consideration: "6000000" }));
  assert.equal(plain.duty.tds, 60_000);
  assert.deepEqual(plain.notes, []);
  // Agricultural land only: no TDS at all, no caveat.
  const agri = deedDuty([item(6_000_000, "agri")], sale({ consideration: "6000000" }));
  assert.equal(agri.duty.tds, undefined);
  assert.deepEqual(agri.notes, []);
});

test("forDeed: on a mixed EWS deed the EWS property drops its 'enter the allotment price' advice", () => {
  const amb = currentRates({ urban: row("corp", { flat: 19250 }) });
  const v = valueProperty({ type: "flat", area: 90, unit: "sqm", areaKind: "bu", floor: 0, lift: false, top: false, age: 0, addOns: { ews: true } }, amb, { book: "corp" });
  assert.ok(v.warnings.includes("ews"));
  assert.ok(v.lines.some((l) => /allotment price/.test(l.text)));
  const mixed = forDeed(v, ["ewsMixed"]);
  assert.ok(!mixed.warnings.includes("ews"));
  assert.ok(!mixed.lines.some((l) => /allotment price/.test(l.text)));
  assert.equal(mixed.value, v.value);
  assert.equal(forDeed(v, []), v);
  assert.equal(forDeed(v, ["tdsMixed"]), v);
});
