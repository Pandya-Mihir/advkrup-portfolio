import { test } from "node:test";
import assert from "node:assert/strict";
import {
  num, unreadable, emptyPropertyForm, toPropertyInput, emptyDocForm, toDocInput, docFields, emptyFpForm, toFpInput,
  type PropertyForm, type DocForm,
} from "../lib/jantri/form.ts";

const prop = (o: Partial<PropertyForm>): PropertyForm => ({ ...emptyPropertyForm(), ...o });
const doc = (o: Partial<DocForm>): DocForm => ({ ...emptyDocForm(), ...o });

test("num: blank is undefined, grouping, spaces, rupee sign and Gujarati digits are read", () => {
  assert.equal(num(""), undefined);
  assert.equal(num("   "), undefined);
  assert.equal(num("31,18,500"), 3118500);
  assert.equal(num("₹ 1 000"), 1000);
  assert.equal(num("૧૦૦"), 100);
  assert.equal(num("12."), 12);
  assert.equal(num("12.5"), 12.5);
  assert.ok(Number.isNaN(num("abc")));
});

test("num: only digits with one decimal point; words, hex, exponents and signs are not numbers", () => {
  assert.ok(Number.isNaN(num("45 lakh")));
  assert.ok(Number.isNaN(num("0x10")));
  assert.ok(Number.isNaN(num("1e5")));
  assert.ok(Number.isNaN(num("-5")));
  assert.ok(Number.isNaN(num("1.2.3")));
  assert.equal(num("1,00,000"), 100000);
  assert.equal(num("૧,૦૦,૦૦૦"), 100000);
  assert.equal(num(""), undefined);
  assert.equal(unreadable("45 lakh"), true);
  assert.equal(unreadable(""), false);
  assert.equal(unreadable("1,00,000"), false);
});

test("no type chosen gives no input", () => {
  assert.equal(toPropertyInput(emptyPropertyForm(), "corp"), null);
});

test("a flat: area and floor as numbers, blank age is 0, loc from the book", () => {
  const p = toPropertyInput(prop({ type: "flat", area: "100", floor: "2", lift: true }), "corp");
  assert.deepEqual(p, {
    type: "flat", area: 100, unit: "sqm", areaKind: "bu", floor: 2, lift: true, top: false, age: 0, addOns: {}, loc: "u",
  });
});

test("a flat never gets the basement floor; a shop never gets floor 3", () => {
  const f = toPropertyInput(prop({ type: "flat", area: "50", floor: "b" }), "corp");
  assert.equal(f?.type === "flat" && f.floor, 0);
  const s = toPropertyInput(prop({ type: "shop", area: "50", floor: "3" }), "corp");
  assert.equal(s?.type === "shop" && s.floor, "2");
  const o = toPropertyInput(prop({ type: "office", area: "50", floor: "b" }), "np");
  assert.equal(o?.type === "office" && o.floor, "b");
});

test("a blank area goes to the engine as 0 (it answers with a message), never NaN", () => {
  const p = toPropertyInput(prop({ type: "plot", area: "" }), "na");
  assert.equal(p?.type === "plot" && p.area, 0);
});

test("loc: the rural books default to rural, a chosen loc wins", () => {
  const h = toPropertyInput(prop({ type: "house", landArea: "200", builtArea: "100" }), "na");
  assert.equal(h?.type === "house" && h.loc, "r");
  const h2 = toPropertyInput(prop({ type: "house", landArea: "200", builtArea: "100", loc: "u" }), "na");
  assert.equal(h2?.type === "house" && h2.loc, "u");
});

test("add-ons: blank parking area stays undefined (8 sq m default), cars 0 drops the parking", () => {
  const p = toPropertyInput(prop({
    type: "flat", area: "100",
    addOns: { ...emptyPropertyForm().addOns, coveredCars: "2", openCars: "0", terrace: "20", basement: "", oldTenancy: true },
  }), "corp");
  assert.ok(p && p.type === "flat");
  assert.deepEqual(p.addOns, { coveredParking: { cars: 2, area: undefined }, terrace: 20, oldTenancy: true });
});

test("land types carry their own options and no add-ons", () => {
  assert.deepEqual(toPropertyInput(prop({ type: "agri", area: "1", unit: "hectare", agriClass: "irr" }), "agri"),
    { type: "agri", area: 1, unit: "hectare", cls: "irr", newTenure: false });
  assert.deepEqual(toPropertyInput(prop({ type: "agri2na", area: "5000", purpose: "ind" }), "agri"),
    { type: "agri2na", area: 5000, unit: "sqm", purpose: "ind" });
  assert.deepEqual(toPropertyInput(prop({ type: "plot", area: "300", unit: "sqyd", plotUse: "com" }), "na"),
    { type: "plot", area: 300, unit: "sqyd", use: "com" });
});

test("an industrial shed uses the industrial structures", () => {
  const p = toPropertyInput(prop({ type: "ind", landArea: "1000", builtArea: "400", indStructure: "indsh" }), "na");
  assert.ok(p && p.type === "ind");
  assert.equal(p.structure, "indsh");
  assert.deepEqual(p.land, { area: 1000, unit: "sqm" });
});

test("docFields: each document shows only its own inputs", () => {
  assert.deepEqual(docFields("sale"), { consideration: true, share: false, loan: false, lease: false, rep3: false, saleOnly: true, ews: true, transferee: true });
  assert.equal(docFields("release").share, true);
  assert.equal(docFields("mortNo").loan, true);
  assert.equal(docFields("mortNo").consideration, false);
  assert.equal(docFields("eqMort").rep3, true);
  assert.equal(docFields("lease").lease, true);
  assert.equal(docFields("lease").consideration, true);
  assert.equal(docFields("poaDev").consideration, false);
  assert.equal(docFields("certSale").consideration, true);
  assert.equal(docFields("certSale").ews, false);
});

test("toDocInput: a sale with blanks sends only the transferee", () => {
  assert.deepEqual(toDocInput(doc({ doc: "sale" }), { ews: false }), { transferee: "m" });
});

test("toDocInput: hidden fields never reach the engine", () => {
  const d = doc({ doc: "poaDev", consideration: "5000000", share: "50", advancePaid: "1000", rep3: true, monthlyRent: "10000" });
  assert.deepEqual(toDocInput(d, { ews: true }), { transferee: "m" });
});

test("toDocInput: sale fields, share, loan and rep3", () => {
  assert.deepEqual(
    toDocInput(doc({ doc: "sale", consideration: "40,00,000", advancePaid: "500", agreementFeePaid: true, transferee: "f", pages: "60" }), { ews: false }),
    { transferee: "f", consideration: 4000000, advancePaid: 500, agreementFeePaid: true, pages: 60 },
  );
  assert.deepEqual(toDocInput(doc({ doc: "release", share: "25" }), { ews: false }), { transferee: "m", share: 25 });
  assert.deepEqual(toDocInput(doc({ doc: "eqMort", loan: "1000000", rep3: true }), { ews: false }), { transferee: "m", loan: 1000000, rep3: true });
});

test("toDocInput: EWS from the property reaches mv and share documents only", () => {
  assert.equal(toDocInput(doc({ doc: "sale" }), { ews: true }).ews, true);
  assert.equal(toDocInput(doc({ doc: "mortNo" }), { ews: true }).ews, undefined);
});

test("toDocInput: lease fields only for a lease, blank lease is no lease", () => {
  assert.equal(toDocInput(doc({ doc: "lease" }), { ews: false }).lease, undefined);
  assert.deepEqual(
    toDocInput(doc({ doc: "lease", monthlyRent: "20000", months: "36", deposit: "100000", escalation: "5", leaseUse: "c" }), { ews: false }).lease,
    { monthlyRent: 20000, months: 36, premium: undefined, deposit: 100000, taxByTenant: undefined, escalationPct: 5, use: "c" },
  );
});

test("toFpInput: scheme and F.P. for the record, the F.P. area valued, split areas per survey", () => {
  const rates = { rates: {}, derived: {}, lines: [], sources: [] };
  const f = { ...emptyFpForm(), scheme: "5", fp: " 1 ", fpArea: "1,000", surveys: "194, 195", areas: { "194": "600" } };
  assert.deepEqual(toFpInput(f, [{ number: "194", rates }, { number: "195", rates }]), {
    scheme: 5, fp: "1", fpArea: 1000, unit: "sqm", agriClass: "irr",
    surveys: [{ number: "194", rates, area: 600 }, { number: "195", rates, area: undefined }],
  });
  assert.equal(toFpInput(emptyFpForm(), []).fpArea, 0);
});

test("add-ons the type does not offer never reach the engine", () => {
  const addOns = { ...emptyPropertyForm().addOns, adjoining: "50", oldTenancy: true, ews: true, terrace: "10" };
  const shop = toPropertyInput(prop({ type: "shop", area: "40", addOns }), "corp");
  assert.ok(shop && shop.type === "shop");
  assert.deepEqual(shop.addOns, { adjoining: 50, terrace: 10 });
  const house = toPropertyInput(prop({ type: "house", landArea: "100", builtArea: "80", addOns }), "na");
  assert.ok(house && house.type === "house");
  assert.deepEqual(house.addOns, { terrace: 10, oldTenancy: true, ews: true });
});

test("R33: the transferee radio only on ownership-transfer documents; hidden, it sends a man", () => {
  for (const d of ["sale", "agrPoss", "certSale", "exchange", "giftFam", "gift", "release", "releaseF", "settle", "settleC", "leaseTr", "poaSale"] as const) {
    assert.equal(docFields(d).transferee, true, d);
  }
  for (const d of ["mortNo", "mortPoss", "eqMort", "chargeNo", "partition", "will", "lease", "firm", "poaGen", "agrNo"] as const) {
    assert.equal(docFields(d).transferee, false, d);
  }
  assert.equal(toDocInput(doc({ doc: "mortNo", transferee: "f", loan: "100000" }), { ews: false }).transferee, "m");
  assert.equal(toDocInput(doc({ doc: "gift", transferee: "f" }), { ews: false }).transferee, "f");
});
