import { test } from "node:test";
import assert from "node:assert/strict";
import { currentRates } from "../lib/jantri/rates.ts";
import { valueDholeraFP } from "../lib/jantri/dholera.ts";
import type { Row, Rates } from "../lib/jantri/types.ts";

let id = 0;
const row = (rates: Rates): Row => ({
  id: ++id, book: "np", taluka: "DHOLERA", area: "A", tp: null, zone: "", kind: null,
  numbers: "", others: false, rates, category: null, page: 1,
});

// A: agri 61/59 only -> current 122 / 118, NA residential 183 (para 18).
const A = currentRates({ agri: row({ agriIrrigated: 61, agriNonIrrigated: 59 }) });
// B: agri 100/90 with NA residential 150 (2011) -> NA residential 300 (printed).
const B = currentRates({ agri: row({ agriIrrigated: 100, agriNonIrrigated: 90 }), na: row({ naResidential: 150 }) });
const base = { scheme: 2, fp: "145", unit: "sqm" as const, agriClass: "irr" as const };

test("one survey, open and agri", () => {
  const input = { ...base, fpArea: 1000, surveys: [{ number: "A", rates: A }] };
  const open = valueDholeraFP(input);
  assert.ok("value" in open);
  assert.equal(open.value, 183000);
  const agri = valueDholeraFP(input, { landClass: "agri" });
  assert.ok("value" in agri);
  assert.equal(agri.value, 122000);
});

test("highest rate applies to the whole F.P.", () => {
  const r = valueDholeraFP({ ...base, fpArea: 1000, surveys: [{ number: "A", rates: A }, { number: "B", rates: B }] }, { multi: "highest" });
  assert.ok("value" in r);
  assert.equal(r.value, 300000);
});

test("split by holding", () => {
  const surveys = [{ number: "A", rates: A, area: 400 }, { number: "B", rates: B, area: 600 }];
  const r = valueDholeraFP({ ...base, fpArea: 1000, surveys }, { multi: "split" });
  assert.ok("value" in r);
  assert.equal(r.value, 400 * 183 + 600 * 300);
  const bad = valueDholeraFP({ ...base, fpArea: 1000, surveys: [{ ...surveys[0] }, { ...surveys[1], area: 500 }] }, { multi: "split" });
  assert.deepEqual(bad, { error: "split-mismatch", diffSqm: 100 });
  const missing = valueDholeraFP({ ...base, fpArea: 1000, surveys: [surveys[0], { number: "B", rates: B }] }, { multi: "split" });
  assert.deepEqual(missing, { error: "split-mismatch", diffSqm: 600 });
});

test("lines and notes", () => {
  const r = valueDholeraFP({ ...base, fpArea: 1000, surveys: [{ number: "A", rates: A }, { number: "B", rates: B }] });
  assert.ok("lines" in r);
  assert.match(r.lines[0].text, /GR para 24/);
  assert.match(r.lines[0].text, /TPS 2 F\.P\. 145/);
  assert.ok(r.lines.some((l) => /para 18/.test(l.text)));
  assert.ok(r.lines.some((l) => /highest rate applied to the whole F\.P\. area/.test(l.text)));
  assert.ok(r.lines.some((l) => /open land \(GR para 1\(1\)\)/.test(l.text)));
  assert.equal(r.lines[r.lines.length - 1].amount, r.value);
});

test("guards", () => {
  const s = [{ number: "A", rates: A }];
  for (const fpArea of [0, -5, NaN]) {
    const r = valueDholeraFP({ ...base, fpArea, surveys: s });
    assert.ok("value" in r);
    assert.equal(r.value, 0);
    assert.equal(r.warnings.length, 1);
  }
  const e = valueDholeraFP({ ...base, fpArea: 1000, surveys: [] });
  assert.ok("value" in e);
  assert.equal(e.value, 0);
  assert.equal(e.warnings.length, 1);
  const none = valueDholeraFP({ ...base, fpArea: 1000, surveys: [{ number: "Z", rates: currentRates({}) }] });
  assert.deepEqual(none, { error: "no-rate", survey: "Z" });
});

test("value keeps full precision (no rounding to the rupee)", () => {
  const surveys = [{ number: "A", rates: A, area: 400.5 }, { number: "B", rates: B, area: 599.5 }];
  const r = valueDholeraFP({ ...base, fpArea: 1000, surveys }, { multi: "split" });
  assert.ok("value" in r);
  assert.equal(r.value, 400.5 * 183 + 599.5 * 300);
  assert.equal(r.value, 253141.5);
});
