import { test } from "node:test";
import assert from "node:assert/strict";
import { STRINGS, t, GU_APPROVED, groupKey } from "../lib/jantri/strings.ts";
import { DOCS, UNITS, STAGE, CONS } from "../lib/jantri/rules.ts";
import { PROPERTY_TYPES } from "../lib/jantri/value.ts";

const CREDIT =
  "Rates: Annual Statement of Rates 2011 (GARVI, Government of Gujarat), at the multipliers of GR STP-122023-20-H.1 dated 13-04-2023. An estimate; the Sub-Registrar decides the value, duty and fee.";

const has = (key: string) => Object.prototype.hasOwnProperty.call(STRINGS, key);

test("every string has non-empty English and Gujarati", () => {
  const keys = Object.keys(STRINGS);
  assert.ok(keys.length > 100, `only ${keys.length} keys`);
  for (const k of keys) {
    const s = STRINGS[k];
    assert.equal(typeof s.en, "string", k);
    assert.equal(typeof s.gu, "string", k);
    assert.ok(s.en.trim().length > 0, `${k}: empty en`);
    assert.ok(s.gu.trim().length > 0, `${k}: empty gu`);
  }
});

test("the Gujarati is marked as a draft", () => {
  assert.equal(GU_APPROVED, false);
});

test("every Gujarati string keeps the English string's placeholders", () => {
  const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");
  for (const [k, s] of Object.entries(STRINGS)) assert.equal(vars(s.gu), vars(s.en), k);
});

test("t fills placeholders from vars, in both languages", () => {
  assert.equal(t("dholera.note", "en", { taluka: "Dhandhuka" }), "In the 2011 jantri this village is under Dhandhuka taluka.");
  assert.ok(t("dholera.note", "gu", { taluka: "Dhandhuka" }).includes("Dhandhuka"));
  assert.ok(!t("dholera.note", "gu", { taluka: "Dhandhuka" }).includes("{taluka}"));
});

test("t fills a number var", () => {
  assert.ok(t("dholera.noRate", "en", { survey: 194 }).includes("194"));
});

test("t leaves a missing var's placeholder visible and does not throw", () => {
  assert.equal(t("dholera.note", "en"), "In the 2011 jantri this village is under {taluka} taluka.");
  assert.equal(t("dholera.note", "en", { other: "x" }), "In the 2011 jantri this village is under {taluka} taluka.");
});

test("t returns the language asked for", () => {
  assert.equal(t("step.location", "en"), STRINGS["step.location"].en);
  assert.equal(t("step.location", "gu"), STRINGS["step.location"].gu);
});

test("the credit line is the global-constraints text, verbatim", () => {
  assert.equal(STRINGS["credit"].en, CREDIT);
});

test("bank / hospital reads as GR para 7 names it", () => {
  assert.equal(STRINGS["prop.bankhosp"].en, "Bank / hospital / nursing home");
});

test("every document has a label", () => {
  for (const k of Object.keys(DOCS)) assert.ok(has(`doc.${k}`), `doc.${k}`);
  assert.equal(Object.keys(DOCS).length, 32);
});

test("floor labels are per type: a shop's top band is the second floor and above", () => {
  assert.match(STRINGS["floor.shop.2"].en, /and above/);
  assert.doesNotMatch(STRINGS["floor.flat.2"].en, /and above/);
  assert.match(STRINGS["floor.flat.3"].en, /and above/);
  assert.ok(!Object.keys(STRINGS).some((k) => /^floor\.[^.]+$/.test(k)), "no untyped floor.<n> keys");
});

test("the carpet hint states the GR para 4 rule the right way round", () => {
  assert.equal(STRINGS["areaKind.cpHint"].en, "Built-up area is taken as carpet area × 1.2 (GR para 4).");
  assert.equal(STRINGS["areaKind.sbuHint"].en, "Super built-up area is taken as built-up area.");
});

test("every document group resolves to a label", () => {
  for (const g of new Set(Object.values(DOCS).map((d) => d.group))) {
    const key = groupKey(g);
    assert.ok(key && has(key), g);
  }
  assert.equal(groupKey("No such group"), undefined);
});

test("every property type has a label", () => {
  for (const k of PROPERTY_TYPES) assert.ok(has(`prop.${k}`), `prop.${k}`);
});

test("every unit, stage and structure type has a label", () => {
  for (const k of Object.keys(UNITS)) assert.ok(has(`unit.${k}`), `unit.${k}`);
  for (const k of Object.keys(STAGE)) assert.ok(has(`stage.${k}`), `stage.${k}`);
  for (const k of Object.keys(CONS)) assert.ok(has(`structure.${k}`), `structure.${k}`);
});

test("every option value the engine takes has a label", () => {
  const sets: Record<string, string[]> = {
    numberKind: ["any", "survey", "block", "fp", "city-survey", "plot"],
    areaKind: ["bu", "cp", "sbu"],
    "floor.flat": ["0", "1", "2", "3"],
    "floor.shop": ["0", "1", "2", "b"],
    loc: ["u", "r"],
    landUse: ["res", "com", "gres", "gcom", "agri"],
    plotUse: ["res", "com", "ind", "gres", "gcom"],
    agriClass: ["irr", "nonirr", "kharaba", "mineral"],
    purpose: ["res", "ind", "forestInd", "afforest"],
    transferee: ["m", "f"],
    leaseUse: ["r", "c"],
    landClass: ["open", "agri"],
    multi: ["highest", "split"],
    book: ["corp", "np", "agri", "na"],
  };
  for (const [ns, values] of Object.entries(sets)) {
    for (const v of values) assert.ok(has(`${ns}.${v}`), `${ns}.${v}`);
  }
});

test("every duty note and engine warning topic has a text", () => {
  for (const n of ["shortfall", "tds", "womanFee", "ews"]) assert.ok(has(`note.${n}`), `note.${n}`);
  for (const w of ["ews", "areaZero", "landAreaZero", "builtAreaZero", "noRate", "depCapped", "adjoiningNotApplied", "oldTenancyNotApplied"]) {
    assert.ok(has(`warn.${w}`), `warn.${w}`);
  }
  for (const w of ["fpAreaMissing", "surveysMissing", "splitMismatch", "noRate"]) assert.ok(has(`dholera.${w}`), `dholera.${w}`);
});
