import { test } from "node:test";
import assert from "node:assert/strict";
import { ceilRupee, formatINR, toSqm, formatArea, pos, asciiDigits } from "../lib/jantri/format.ts";
import { DOCS, OWNER_ITEMS, ALL_CONFIRMED, SLABS, CONS, UNITS, LEASE, TDS, type DocKey } from "../lib/jantri/rules.ts";

test("ceilRupee rounds up, ignoring float noise", () => {
  assert.equal(ceilRupee(100000 * 0.049), 4900);
  assert.equal(ceilRupee(1403325 * 0.049), 68763);
  assert.equal(ceilRupee(1403325 * 0.01), 14034);
  assert.equal(ceilRupee(1153845 * 0.049), 56539);
});

test("formatINR groups the Indian way and rounds", () => {
  assert.equal(formatINR(16227500), "₹1,62,27,500");
  assert.equal(formatINR(999), "₹999");
  assert.equal(formatINR(2897181.3), "₹28,97,181");
});

test("units", () => {
  assert.ok(Math.abs(toSqm(1000, "sqft") - 92.90304) < 1e-9);
  assert.equal(toSqm(1, "vigha"), 1618.7426);
  assert.equal(formatArea(92.90304), "92.90");
});

test("rules tables", () => {
  assert.equal(Object.keys(DOCS).length, 32);
  const { article, sd, rf, base, group } = DOCS.sale;
  assert.deepEqual({ article, sd, rf, base, group }, { article: "20(a)", sd: 4.9, rf: 1, base: "mv", group: "Sale and agreement" });
  assert.deepEqual(DOCS.releaseF.rfArea, { corp: 450, np: 300, rural: 150 });
  assert.equal(OWNER_ITEMS.length, 9);
  assert.equal(ALL_CONFIRMED, false);
  assert.equal(SLABS.art6a[2].upTo, Infinity);
});

test("ceilRupee keeps real fractions and drops noise", () => {
  assert.equal(ceilRupee(68762.925), 68763);
  assert.equal(ceilRupee(4900.004), 4901);
  assert.equal(ceilRupee(490000000 * 0.049), 24010000);
});

test("formatArea groups large areas", () => {
  assert.equal(formatArea(123456.789), "1,23,456.79");
});

// Expected values typed from A §7, not read from rules.ts.
const EXPECT: Record<DocKey, { article: string; sd?: number; sdFix?: number; slab?: string; rf?: number; rfFix?: number; rfMax?: number; base: string; group: string }> = {
  sale: { article: "20(a)", sd: 4.9, rf: 1, base: "mv", group: "Sale and agreement" },
  agrNo: { article: "5(h)", sdFix: 300, rfFix: 100, base: "mv", group: "Sale and agreement" },
  agrPoss: { article: "20", sd: 4.9, rf: 1, base: "mv", group: "Sale and agreement" },
  certSale: { article: "17", sd: 4.9, rf: 1, base: "deal", group: "Sale and agreement" },
  exchange: { article: "26", sd: 4.9, rf: 1, base: "mv", group: "Sale and agreement" },
  giftFam: { article: "28", sd: 4.9, rf: 1, base: "mv", group: "Family" },
  gift: { article: "28", sd: 4.9, rf: 1, base: "mv", group: "Family" },
  releaseF: { article: "49(a)", sdFix: 200, base: "share", group: "Family" },
  release: { article: "49(b)", sd: 4.9, rf: 1, base: "share", group: "Family" },
  partition: { article: "43", slab: "art14", rf: 1, base: "share", group: "Family" },
  settle: { article: "52A(ii)", sd: 4.9, rf: 1, base: "mv", group: "Family" },
  settleC: { article: "52A(i)", slab: "art6a", rf: 1, base: "mv", group: "Family" },
  will: { article: "Will", sdFix: 0, rfFix: 100, base: "mv", group: "Family" },
  adopt: { article: "3", sdFix: 200, rfFix: 100, base: "mv", group: "Family" },
  lease: { article: "30", rf: 1, base: "lease", group: "Lease" }, // Art 30 duty comes from the lease engine (A §8)
  leaseSur: { article: "55", sdFix: 300, rfFix: 100, base: "mv", group: "Lease" },
  leaseTr: { article: "57", sd: 4.9, rf: 1, base: "mv", group: "Lease" },
  mortNo: { article: "36(b)", slab: "art6a", rf: 1, rfMax: 5000, base: "loan", group: "Loan and mortgage" },
  mortPoss: { article: "36(a)", sd: 4.9, rf: 1, base: "loan", group: "Loan and mortgage" },
  eqMort: { article: "6(1)", slab: "art6a", rf: 1, rfMax: 5000, base: "loan", group: "Loan and mortgage" },
  chargeNo: { article: "27(b)(ii)", slab: "art6a", rf: 1, rfMax: 5000, base: "loan", group: "Loan and mortgage" },
  reconv: { article: "48", sdFix: 300, rfFix: 100, base: "mv", group: "Loan and mortgage" },
  poaGen: { article: "45(a)-(e),(h)", sdFix: 300, rfFix: 100, base: "mv", group: "Power of attorney and development" },
  poaFam: { article: "45(f)(ii)(a)", sdFix: 300, rfFix: 100, base: "mv", group: "Power of attorney and development" },
  poaSale: { article: "45(f)(i),(ii)(b)", sd: 4.9, rf: 1, base: "mv", group: "Power of attorney and development" },
  poaDev: { article: "45(g)", sd: 3.5, rfFix: 100, base: "jv", group: "Power of attorney and development" },
  devAgr: { article: "5(ga)", sd: 3.5, rfFix: 100, base: "jv", group: "Power of attorney and development" },
  firm: { article: "44(1)(b)", sd: 4.9, rf: 1, base: "jv", group: "Partnership, trust, correction" },
  firmDis: { article: "44(3)(a)", sd: 4.9, rf: 1, base: "jv", group: "Partnership, trust, correction" },
  trust: { article: "58", sdFix: 300, rfFix: 100, base: "mv", group: "Partnership, trust, correction" },
  cancel: { article: "16", sdFix: 300, rfFix: 100, base: "mv", group: "Partnership, trust, correction" },
  correct: { article: "5(h)", sdFix: 300, rfFix: 100, base: "mv", group: "Partnership, trust, correction" },
};

test("every DOCS row matches A §7", () => {
  for (const k of Object.keys(EXPECT) as DocKey[]) {
    const { rfArea, ...rest } = DOCS[k];
    assert.deepEqual(rest, EXPECT[k], k);
    assert.equal(rfArea !== undefined, k === "releaseF", k);
  }
});

test("CONS, UNITS and LEASE bands match A §3.1, §3.2, §8", () => {
  assert.deepEqual(CONS, {
    rcc: { u: 14850, r: 13650 }, lb: { u: 12900, r: 11550 }, semi: { u: 9450, r: 8850 },
    indrcc: { u: 17250, r: 16800 }, indsh: { u: 12750, r: 12300 },
  });
  assert.equal(Object.keys(UNITS).length, 7);
  assert.deepEqual({ ...UNITS }, {
    sqm: 1, sqft: 0.09290304, sqyd: 0.83612736, acre: 4046.8564224,
    hectare: 10000, guntha: 101.17141056, vigha: 1618.7426,
  });
  assert.deepEqual(LEASE.bands.map((b) => [b.upToYears, b.basis, b.rate]), [
    [1, "fixed", undefined], [5, "rent", 1.4], [15, "rent", 2.8],
    [30, "rent", 4.2], [99, "mv", 3.5], [Infinity, "mv", 4.9],
  ]);
  assert.equal(LEASE.extrasRate, 4.9);
});

test("owner item 5 names the TDS documents", () => {
  const five = OWNER_ITEMS.find((i) => i.id === 5)!.text;
  for (const doc of TDS.docs) assert.ok(five.includes(doc), doc);
  assert.match(five, /consideration/);
});

test("owner item 2 shows the Art 6(1)(a) cliff at ₹1 crore", () => {
  const two = OWNER_ITEMS.find((i) => i.id === 2)!.text;
  assert.match(two, /₹7,000/);
  assert.match(two, /₹35,001/);
  assert.match(two, /₹1,00,00,000/);
});

test("pos: a positive finite number, else 0; asciiDigits: Gujarati digits to ASCII", () => {
  assert.deepEqual([pos(5), pos(0), pos(-1), pos(NaN), pos(Infinity), pos(undefined)], [5, 0, 0, 0, 0, 0]);
  assert.equal(asciiDigits("૧૯૪/અ ૦"), "194/અ 0");
  assert.equal(asciiDigits("12"), "12");
});
