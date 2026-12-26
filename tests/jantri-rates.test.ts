import { test } from "node:test";
import assert from "node:assert/strict";
import { currentRates } from "../lib/jantri/rates.ts";
import type { Row, Rates, Book } from "../lib/jantri/types.ts";

let id = 0;
const row = (book: Book, rates: Rates): Row => ({
  id: ++id, book, taluka: "T", area: "A", tp: null, zone: "", kind: null,
  numbers: "", others: false, rates, category: null, page: 1,
});

test("NA residential only: paras 17 and 19", () => {
  const r = currentRates({ na: row("na", { naResidential: 110 }) });
  assert.equal(r.rates.naResidential, 220);
  assert.equal(r.rates.naCommercial, 440);
  assert.equal(r.rates.naIndustrial, 330);
  assert.equal(r.rates.agriIrrigated, 143);
  assert.equal(r.rates.agriNonIrrigated, 121);
  assert.equal(r.derived.naCommercial, "17");
  assert.equal(r.derived.naIndustrial, "17");
  assert.equal(r.derived.agriIrrigated, "19");
  assert.equal(r.derived.agriNonIrrigated, "19");
  assert.equal(r.derived.naResidential, undefined);
});

test("NA residential 603", () => {
  const r = currentRates({ na: row("na", { naResidential: 603 }) });
  assert.equal(r.rates.naResidential, 1206);
  assert.equal(r.rates.agriIrrigated, 784);
  assert.equal(r.rates.agriNonIrrigated, 663);
});

test("agri only: para 18", () => {
  const r = currentRates({ agri: row("agri", { agriIrrigated: 61, agriNonIrrigated: 59 }), na: row("na", {}) });
  assert.equal(r.rates.agriIrrigated, 122);
  assert.equal(r.rates.agriNonIrrigated, 118);
  assert.equal(r.rates.naResidential, 183);
  assert.equal(r.rates.naCommercial, 305);
  assert.equal(r.rates.naIndustrial, 244);
  assert.equal(r.derived.naResidential, "18");
  assert.equal(r.derived.naCommercial, "18");
  assert.equal(r.derived.naIndustrial, "18");
});

test("agri 320/335 uses the higher", () => {
  const r = currentRates({ agri: row("agri", { agriIrrigated: 320, agriNonIrrigated: 335 }) });
  assert.equal(r.rates.naResidential, 1005);
  assert.equal(r.rates.naCommercial, 1675);
  assert.equal(r.rates.naIndustrial, 1340);
});

test("urban Ambawadi: multipliers and para 1(1)", () => {
  const r = currentRates({ urban: row("corp", { openLand: 35000, flat: 19250, office: 33500, shop: 57500, industrial: 61000 / 2 }) });
  assert.equal(r.rates.openLand, 70000);
  assert.equal(r.rates.flat, 34650);
  assert.equal(r.rates.office, 50250);
  assert.equal(r.rates.shop, 115000);
  assert.equal(r.rates.industrial, 61000);
  assert.equal(r.rates.naCommercial, 70000);
  assert.equal(r.rates.naIndustrial, 61000); // printed industrial 30,500 x 2, not open land
  assert.equal(r.derived.naCommercial, "1(1)");
  assert.equal(r.derived.naIndustrial, undefined);
  assert.equal(r.derived.openLand, undefined);
});

test("para 25 swap, then para 17 on the swapped rate", () => {
  const r = currentRates({ agri: row("agri", { agriIrrigated: 150, agriNonIrrigated: 100 }), na: row("na", { naResidential: 120 }) });
  assert.equal(r.rates.naResidential, 300);
  assert.equal(r.rates.agriIrrigated, 240);
  assert.equal(r.rates.agriNonIrrigated, 200);
  assert.equal(r.derived.naResidential, "25");
  assert.equal(r.rates.naCommercial, 600);
  assert.equal(r.derived.naCommercial, "17");
});

test("gamtal", () => {
  const r = currentRates({ gamtal: { residential: 170, commercial: 225 } });
  assert.equal(r.rates.gamtalResidential, 340);
  assert.equal(r.rates.gamtalCommercial, 450);
});

test("sources lists rows used; every derived key has a line naming its para", () => {
  const na = row("na", { naResidential: 110 });
  const r = currentRates({ na });
  assert.deepEqual(r.sources, [na]);
  for (const [key, para] of Object.entries(r.derived)) {
    assert.ok(r.lines.some((l) => l.para === para && l.text.includes(`GR para ${para}`)), `${key} line`);
  }
  const u = currentRates({ urban: row("corp", { openLand: 100 }) });
  assert.ok(u.lines.some((l) => l.para === "1(1)" && l.text.includes("1(1)")));
  assert.ok(u.lines.some((l) => !l.para && l.text.includes("2011")));
});

test("urban row without an industrial rate: NA industrial is open land, para 1(1)", () => {
  const r = currentRates({ urban: row("corp", { openLand: 35000 }) });
  assert.equal(r.rates.naIndustrial, 70000);
  assert.equal(r.derived.naIndustrial, "1(1)");
});
