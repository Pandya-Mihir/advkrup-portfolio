import { test } from "node:test";
import assert from "node:assert/strict";
import type { Book, DistrictData, Rates, Row } from "../lib/jantri/types.ts";
import { splitSurveys, resolveSurveys, valued, fpRateLines, replaceSurvey, readySurveys } from "../lib/jantri/fp-surveys.ts";
import { valueDholeraFP } from "../lib/jantri/dholera.ts";
import { DEFAULTS } from "../lib/jantri/rules.ts";

let id = 0;
const row = (book: Book, numbers: string, rates: Rates, extra: Partial<Row> = {}): Row => ({
  id: ++id, book, taluka: "BARWALA", area: "SANGASAR", tp: null, zone: "", kind: null,
  numbers, others: false, rates, category: "general", page: 1, ...extra,
});

// SANGASAR (BARWALA) as the 2011 books print it: survey 194 in the agri book at 61 / 59,
// and in a district-road NA row that prints no rate.
const d: DistrictData = {
  district: "AHMEDABAD",
  rows: [
    row("agri", "194", { agriIrrigated: 61, agriNonIrrigated: 59 }, { category: "district-road", page: 54 }),
    row("na", "193/PO/1, 194, 195", {}, { category: "district-road", page: 22 }),
    row("agri", "300, 301", { agriIrrigated: 80, agriNonIrrigated: 70 }, { page: 55 }),
    row("agri", "", { agriIrrigated: 50, agriNonIrrigated: 45 }, { others: true, page: 56 }),
    row("agri", "1", { agriIrrigated: 99 }, { taluka: "DHANDHUKA", area: "OTHER" }),
    row("agri", "250/1, 250/2", { agriIrrigated: 70, agriNonIrrigated: 60 }, { page: 57 }),
    row("agri", "260", { agriIrrigated: 65, agriNonIrrigated: 55 }, { page: 58 }),
    row("agri", "270", { agriIrrigated: 80, agriNonIrrigated: 70 }, { page: 59 }),
    row("agri", "270, 271", { agriIrrigated: 90, agriNonIrrigated: 75 }, { page: 60 }),
  ],
  gamtal: { "BARWALA|SANGASAR": { residential: 170, commercial: 225 } },
};
const p = { taluka: "BARWALA", area: "SANGASAR" };

test("splitSurveys: commas and semicolons separate, numbers are normalised and deduplicated", () => {
  assert.deepEqual(splitSurveys(" 194, 300 ;૧૯૪, 301. ,"), ["194", "300", "301"]);
  assert.deepEqual(splitSurveys(""), []);
});

test("resolveSurveys: survey 194 is printed; its open-land rate is 183 under para 18", () => {
  const [s] = resolveSurveys(d, p, "194");
  assert.equal(s.number, "194");
  assert.equal(s.status, "exact");
  assert.equal(s.rows, 1);
  assert.equal(valued(s), true);
  assert.equal(s.rates?.rates.naResidential, 183);
  assert.equal(s.rates?.derived.naResidential, "18");
  assert.equal(s.rates?.rates.agriIrrigated, 122);
});

test("resolveSurveys: an unprinted number falls to the village's other-numbers row, flagged", () => {
  const [s] = resolveSurveys(d, p, "999");
  assert.equal(s.status, "others");
  assert.equal(valued(s), true);
  assert.equal(s.rates?.rates.agriIrrigated, 100);
});

test("resolveSurveys: a village with no other-numbers row reports none and no rates", () => {
  const bare: DistrictData = { ...d, rows: d.rows.filter((r) => !r.others) };
  const [s] = resolveSurveys(bare, p, "999");
  assert.equal(s.status, "none");
  assert.equal(s.rates, null);
  assert.equal(valued(s), false);
});

test("Sangasar TPS 5 F.P. 1, 1,000 sq m from survey 194, open land: ₹1,83,000", () => {
  const surveys = resolveSurveys(d, p, "194").map((s) => ({ number: s.number, rates: s.rates! }));
  const v = valueDholeraFP(
    { scheme: 5, fp: "1", fpArea: 1000, unit: "sqm", agriClass: "irr", surveys },
    { landClass: DEFAULTS.dholeraLandClass, multi: DEFAULTS.multiSurvey },
  );
  assert.ok("value" in v);
  assert.equal(v.value, 183000);
  assert.ok(v.lines.some((l) => /GR para 24/.test(l.text)));
});

test("resolveSurveys: a number printed only as its parts is not valued until the exact part is picked", () => {
  const [s] = resolveSurveys(d, p, "250");
  assert.equal(s.status, "part");
  assert.deepEqual(s.parts, ["250/1", "250/2"]);
  assert.equal(valued(s), false);
  const [exact] = resolveSurveys(d, p, "250/2");
  assert.equal(exact.status, "exact");
  assert.equal(valued(exact), true);
});

test("resolveSurveys: a part of a printed number takes that number's row, with its token", () => {
  const [s] = resolveSurveys(d, p, "260/1/A");
  assert.equal(s.status, "parent");
  assert.equal(s.token, "260");
  assert.equal(valued(s), true);
  assert.equal(s.rates?.rates.agriIrrigated, 130);
});

test("resolveSurveys: a number printed in several rows counts them and takes the highest (para 22)", () => {
  const [s] = resolveSurveys(d, p, "270");
  assert.equal(s.status, "exact");
  assert.equal(s.rows, 2);
  assert.equal(s.rates?.rates.agriIrrigated, 180);
});

test("fpRateLines: the 2011-rate working of every survey's rows, once per set of rows", () => {
  const lines = fpRateLines(resolveSurveys(d, p, "194, 195, 300"));
  const texts = lines.map((l) => l.text);
  assert.ok(texts.some((x) => x.includes("2011 ₹61 × 2")), texts.join("\n"));
  assert.ok(texts.some((x) => x.includes("2011 ₹80 × 2")));
  const twice = fpRateLines(resolveSurveys(d, p, "194, 194/0"));
  assert.equal(twice.length, fpRateLines(resolveSurveys(d, p, "194")).length);
});

test("replaceSurvey: the picked part takes the number's place in the list", () => {
  assert.equal(replaceSurvey("194, 250 ,300", "250", "250/2"), "194, 250/2, 300");
});

test("readySurveys (R30): any unresolved survey, part-only or with no row, means no F.P. value", () => {
  const partOne = readySurveys(resolveSurveys(d, p, "194, 250"));
  assert.deepEqual(partOne, { ready: false, unresolved: ["250"] });
  const bare: DistrictData = { ...d, rows: d.rows.filter((r) => !r.others) };
  assert.deepEqual(readySurveys(resolveSurveys(bare, p, "194, 999, 250")), { ready: false, unresolved: ["999", "250"] });
  const ok = readySurveys(resolveSurveys(d, p, "194, 250/2"));
  assert.ok(ok.ready);
  assert.deepEqual(ok.surveys.map((s) => s.number), ["194", "250/2"]);
  assert.equal(ok.surveys[0].rates.rates.naResidential, 183);
});
