import { test } from "node:test";
import assert from "node:assert/strict";
import { currentRates } from "../lib/jantri/rates.ts";
import { valueProperty, defaultLoc, PROPERTY_TYPES, type PropertyInput } from "../lib/jantri/value.ts";
import type { Row, Rates, Book } from "../lib/jantri/types.ts";

let id = 0;
const row = (book: Book, rates: Rates): Row => ({
  id: ++id, book, taluka: "T", area: "A", tp: null, zone: "", kind: null,
  numbers: "", others: false, rates, category: null, page: 1,
});

// Ambawadi TP 21, zone 21/1 (A §15 #1): current flat 34,650, office 50,250, shop 115,000, open land 70,000.
const amb = currentRates({ urban: row("corp", { openLand: 35000, flat: 19250, office: 33500, shop: 57500 }) });
const ctx = { book: "corp" as Book };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} !== ${b}`);

const flat = (o: Record<string, unknown> = {}): PropertyInput => ({
  type: "flat", area: 100, unit: "sqm", areaKind: "bu", floor: 0, lift: false, top: false, age: 0, addOns: {}, ...o,
} as PropertyInput);
const shop = (o: Record<string, unknown> = {}): PropertyInput => ({
  type: "shop", area: 150, unit: "sqm", areaKind: "bu", floor: "0", frontage: true, mall: false, age: 0, addOns: {}, ...o,
} as PropertyInput);
const bank = (floor: "0" | "1" | "2" | "b"): PropertyInput => ({
  type: "bankhosp", area: 150, unit: "sqm", areaKind: "bu", floor, age: 0, addOns: {},
});
const house = (o: Record<string, unknown> = {}): PropertyInput => ({
  type: "house", land: { area: 200, unit: "sqm" }, landUse: "res", built: { area: 150, unit: "sqm" },
  structure: "rcc", loc: "u", age: 0, stage: "done", addOns: {}, ...o,
} as PropertyInput);

test("flat", () => {
  near(valueProperty(flat(), amb, ctx).value, 3118500);
  near(valueProperty(flat({ area: 150, age: 20 }), amb, ctx).value, 4662900);
  near(valueProperty(flat({ area: 150, floor: 3, lift: true, top: true }), amb, ctx).value, 4937625);
  near(valueProperty(flat({ areaKind: "cp" }), amb, ctx).value, 4158000);
  near(valueProperty(flat({ area: 150, floor: 3 }), amb, ctx).value, 150 * 34650 * 0.9);
  near(valueProperty(flat({ area: 250 }), amb, ctx).value, 250 * 34650 * 1.2);
});

test("shop", () => {
  near(valueProperty(shop(), amb, ctx).value, 17250000);
  near(valueProperty(shop({ floor: "1", frontage: false }), amb, ctx).value, 12075000);
  near(valueProperty(shop({ floor: "2", frontage: false, mall: true }), amb, ctx).value, 150 * 115000);
  near(valueProperty(shop({ floor: "b", mall: true }), amb, ctx).value, 150 * 115000 * 0.8);
});

test("bank and hospital", () => {
  near(valueProperty(bank("0"), amb, ctx).value, 17250000);
  near(valueProperty(bank("1"), amb, ctx).value, 17250000);
  near(valueProperty(bank("2"), amb, ctx).value, 7537500);
  near(valueProperty(bank("b"), amb, ctx).value, 6030000);
});

test("house", () => {
  near(valueProperty(house(), amb, ctx).value, 16227500);
  near(valueProperty(house({ age: 10 }), amb, ctx).value, 16227500 - 267300);
  near(valueProperty(house({ stage: "ns" }), amb, ctx).value, 14000000 + 150 * 14850 * 0.5);
  near(valueProperty(house({ landUse: "agri" }), amb, ctx).value, 0); // no agri rate in an urban row
});

test("flat add-ons", () => {
  const base = 3118500;
  near(valueProperty(flat({ addOns: { coveredParking: { cars: 2 } } }), amb, ctx).value, base + 55440);
  near(valueProperty(flat({ addOns: { coveredParking: { cars: 1, area: 5 } } }), amb, ctx).value, base + 27720);
  near(valueProperty(flat({ addOns: { adjoining: 50 } }), amb, ctx).value, base + 1050000);
  near(valueProperty(flat({ addOns: { oldTenancy: true } }), amb, ctx).value, base * 0.8);
  near(valueProperty(flat({ addOns: { adjoining: 50, oldTenancy: true } }), amb, ctx).value, (base + 1050000) * 0.8);
  near(valueProperty(flat({ addOns: { openParking: { cars: 1 }, terrace: 10, basement: 10, mezzanine: 10 } }), amb, ctx).value,
    base + 8 * 34650 * 0.05 + 10 * 34650 * (0.4 + 0.4 + 0.7));
});

test("commercial add-ons use commercial percentages and no old tenancy", () => {
  const base = 17250000;
  near(valueProperty(shop({ addOns: { coveredParking: { cars: 1 }, basement: 10, oldTenancy: true } }), amb, ctx).value,
    base + 8 * 115000 * 0.2 + 10 * 115000 * 0.8);
});

test("ews adds no value and is flagged", () => {
  const r = valueProperty(flat({ addOns: { ews: true } }), amb, ctx);
  near(r.value, 3118500);
  assert.ok(r.warnings.includes("ews"));
});

test("agri, plot and agri to NA", () => {
  const sang = currentRates({ agri: row("agri", { agriIrrigated: 61, agriNonIrrigated: 59 }), na: row("na", {}) });
  near(valueProperty({ type: "agri", area: 1, unit: "hectare", cls: "irr", newTenure: false }, sang, { book: "agri" }).value, 1220000);
  const na = currentRates({ na: row("na", { naResidential: 110 }) });
  near(valueProperty({ type: "plot", area: 1000, unit: "sqm", use: "com" }, na, { book: "na" }).value, 440000);
  const big = valueProperty({ type: "agri2na", area: 20000, unit: "sqm", purpose: "ind" }, na, { book: "na" });
  near(big.value, 20000 * 330 * 0.8);
  assert.ok(big.lines.some((l) => l.para === "16" && (l.amount ?? 0) < 0));
  near(valueProperty({ type: "agri2na", area: 5000, unit: "sqm", purpose: "ind" }, na, { book: "na" }).value, 5000 * 330);
  near(valueProperty({ type: "agri2na", area: 20000, unit: "sqm", purpose: "afforest" }, sang, { book: "agri" }).value, 20000 * 122);
});

test("missing rate gives zero and a warning, never NaN", () => {
  const na = currentRates({ na: row("na", { naResidential: 110 }) });
  const r = valueProperty(flat(), na, { book: "na" });
  assert.equal(r.value, 0);
  assert.match(r.warnings[0], /No flat rate in this zone — use Plot \+ construction/);
});

test("bad area gives zero and a warning", () => {
  for (const a of [0, -5, NaN]) {
    const r = valueProperty(flat({ area: a }), amb, ctx);
    assert.equal(r.value, 0);
    assert.ok(r.warnings.length > 0);
  }
  const h = valueProperty(house({ built: { area: 0, unit: "sqm" } }), amb, ctx);
  assert.equal(h.value, 0);
});

test("defaultLoc and PROPERTY_TYPES", () => {
  assert.equal(defaultLoc("corp"), "u");
  assert.equal(defaultLoc("np"), "u");
  assert.equal(defaultLoc("agri"), "r");
  assert.equal(defaultLoc("na"), "r");
  assert.equal(PROPERTY_TYPES.length, 9);
});

test("R11: depreciation never exceeds the property's own value", () => {
  const small = currentRates({ urban: row("corp", { flat: 5000 }) }); // current 9,000
  const f = (o: Record<string, unknown>) => valueProperty(flat({ area: 80, floor: 3, age: 50, ...o }), small, ctx);
  const r = f({});
  near(r.value, 233280); // base 583,200; dep 60 % of min(1,188,000, 583,200)
  assert.ok(r.warnings.some((w) => /limited/i.test(w)));
  near(f({ addOns: { oldTenancy: true } }).value, 0.8 * 233280);
  near(valueProperty(flat({ area: 150, age: 20 }), amb, ctx).value, 4662900);
  assert.ok(!valueProperty(flat({ area: 150, age: 20 }), amb, ctx).warnings.length);
});

test("adjoining land is only for composite rates", () => {
  const h = valueProperty(house({ addOns: { adjoining: 50 } }), amb, ctx);
  near(h.value, 16227500);
  assert.ok(h.warnings.some((w) => /para 12/.test(w)));
});

test("agri2na ind takes the printed industrial rate, like plot ind", () => {
  const u = currentRates({ urban: row("corp", { industrial: 5000, openLand: 6000 }) });
  const a = valueProperty({ type: "agri2na", area: 1, unit: "sqm", purpose: "ind" }, u, ctx);
  const b = valueProperty({ type: "plot", area: 1, unit: "sqm", use: "ind" }, u, ctx);
  near(a.value, 10000);
  near(b.value, 10000);
});

test("ind: land + construction, depreciation, commercial add-ons", () => {
  const u = currentRates({ urban: row("corp", { industrial: 5000, openLand: 6000 }) });
  const ind = (addOns = {}): PropertyInput => ({
    type: "ind", land: { area: 1000, unit: "sqm" }, built: { area: 500, unit: "sqm" },
    structure: "indrcc", loc: "u", age: 10, stage: "done", addOns,
  });
  near(valueProperty(ind(), u, ctx).value, 1000 * 10000 + 500 * 17250 * 0.88);
  near(valueProperty(ind({ coveredParking: { cars: 1 } }), u, ctx).value, 1000 * 10000 + 500 * 17250 * 0.88 + 8 * 10000 * 0.2);
  const t = valueProperty(ind({ oldTenancy: true }), u, ctx);
  near(t.value, 1000 * 10000 + 500 * 17250 * 0.88);
  assert.ok(t.warnings.some((w) => /tenancy/i.test(w)));
});
