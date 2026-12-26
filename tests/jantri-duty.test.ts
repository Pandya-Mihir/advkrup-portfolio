import { test } from "node:test";
import assert from "node:assert/strict";
import { dutyAndFees, compareDocs, deedValue, type DocInput } from "../lib/jantri/duty.ts";
import { leaseDuty, type LeaseInput } from "../lib/jantri/lease.ts";
import { DOCS, WOMAN_FEE_DOCS } from "../lib/jantri/rules.ts";

const corp = { book: "corp" as const };
const np = { book: "np" as const };
const man = (o: Partial<DocInput> = {}): DocInput => ({ transferee: "m", ...o });
const ls = (o: Partial<LeaseInput> = {}): LeaseInput => ({ monthlyRent: 20000, months: 36, use: "r", ...o });

test("sale: official rounding, A §15 examples", () => {
  const a = dutyAndFees("sale", 3118500, man(), corp);
  assert.deepEqual([a.stamp, a.reg, a.office, a.total], [152807, 31185, 1000, 184992]);
  const b = dutyAndFees("sale", 4662900, man(), corp);
  assert.deepEqual([b.stamp, b.reg, b.total], [228483, 46629, 276112]);
  const c = dutyAndFees("sale", 17250000, man(), corp);
  assert.deepEqual([c.stamp, c.reg, c.total], [845250, 172500, 1018750]);
  const d = dutyAndFees("sale", 1403325, man(), corp);
  assert.deepEqual([d.stamp, d.reg], [68763, 14034]);
});

test("sale: consideration, TDS, shortfall", () => {
  const a = dutyAndFees("sale", 5197500, man({ consideration: 6000000 }), corp);
  assert.deepEqual([a.stamp, a.reg, a.total], [294000, 60000, 355000]);
  assert.ok(a.notes.includes("tds"));
  assert.equal(a.tds, 60000);
  assert.equal(dutyAndFees("sale", 1000000, man({ consideration: 1403325 }), corp).stamp, 68763);
  const s = dutyAndFees("sale", 1403325, man({ consideration: 1000000 }), corp);
  assert.ok(s.notes.includes("shortfall"));
  assert.equal(s.stamp, 68763);
  assert.ok(!dutyAndFees("sale", 1403325, man({ consideration: 2000000 }), corp).notes.includes("shortfall"));
  assert.ok(!dutyAndFees("sale", 1403325, man(), corp).notes.includes("shortfall"));
  // TDS: 1 % of the higher of consideration and value for duty
  assert.equal(dutyAndFees("sale", 9000000, man({ consideration: 5000000 }), corp).tds, 90000);
  assert.equal(dutyAndFees("sale", 9000000, man({ consideration: 4999999 }), corp).tds, 90000); // value for duty alone triggers it
});

test("woman transferee and agreement fee", () => {
  const w = dutyAndFees("sale", 5197500, { transferee: "f" }, corp);
  assert.deepEqual([w.stamp, w.reg, w.total], [254678, 0, 255678]);
  assert.ok(w.notes.includes("womanFee"));
  // fixed fee unchanged
  const f = dutyAndFees("agrNo", 5197500, { transferee: "f" }, corp);
  assert.equal(f.reg, 100);
  assert.ok(!f.notes.includes("womanFee"));
  assert.equal(dutyAndFees("releaseF", 1000000, { transferee: "f" }, np).reg, 300);
  const g = dutyAndFees("sale", 3118500, man({ agreementFeePaid: true }), corp);
  assert.equal(g.reg, 100);
  assert.ok(g.lines.some((l) => /agreement/i.test(l.text)));
});

test("lease: A §15 #9 and escalation", () => {
  const l = dutyAndFees("lease", 0, man({ lease: ls({ premium: 500000 }) }), corp);
  assert.deepEqual([l.stamp, l.reg], [27860, 7400]);
  const e = leaseDuty(ls({ escalationPct: 10 }), 0);
  assert.ok(e.lines.some((x) => x.amount === 794400));
});

test("lease bands", () => {
  const st = (o: Partial<LeaseInput>, mv = 0) => leaseDuty(ls(o), mv).stamp;
  assert.equal(st({ months: 11 }), 700);
  assert.equal(st({ months: 11, use: "c" }), 1400);
  assert.equal(st({ monthlyRent: 500 }), 1400); // 1.4 % of 6,000 = 84, below the minimum
  assert.equal(st({ monthlyRent: 3000, use: "c" }), 7000); // 504 < 7,000
  assert.equal(st({ monthlyRent: 1000, months: 120 }), 14000); // 336 < 14,000
  assert.equal(st({ monthlyRent: 1000, months: 240 }), 28000); // 504 < 28,000
  assert.equal(st({ months: 480 }, 10_000_000), 350000); // 3.5 % of mv
  assert.equal(st({ months: 1200 }, 10_000_000), 490000); // 4.9 % over 99 yrs
  assert.equal(st({ months: 60 }), 3360); // exactly 5 years: 1.4 % band
  assert.equal(st({ months: 61 }), 14000); // just over: 2.8 % band, 6,720 < min
  assert.equal(st({ months: 12 }), 3360); // exactly 1 year is the 1-5 band
  assert.equal(st({ months: 0 }), 0);
});

test("lease via dutyAndFees uses max(jantri, consideration) for long terms", () => {
  const r = dutyAndFees("lease", 10_000_000, man({ consideration: 20_000_000, lease: ls({ months: 480 }) }), corp);
  assert.equal(r.stamp, 700000);
  assert.equal(dutyAndFees("lease", 5000, man(), corp).stamp, 0); // no lease input
});

test("loans, slabs, partition", () => {
  const m = dutyAndFees("mortNo", 0, man({ loan: 20000000 }), corp);
  assert.deepEqual([m.stamp, m.reg], [70000, 5000]);
  assert.equal(dutyAndFees("mortNo", 0, man({ loan: 1000000 }), corp).stamp, 3500);
  assert.equal(dutyAndFees("mortNo", 0, man({ loan: 9000000 }), corp).stamp, 7000); // capped
  assert.equal(dutyAndFees("eqMort", 0, man({ loan: 20000000, rep3: true }), corp).stamp, 35000);
  assert.equal(dutyAndFees("eqMort", 0, man({ loan: 100001, rep3: true }), corp).stamp, 176); // ceil(350.0035 / 2)
  const p = dutyAndFees("partition", 5197500, man({ share: 50 }), corp);
  assert.deepEqual([p.stamp, p.reg, p.valueForDuty], [5000, 25988, 2598750]);
  assert.equal(dutyAndFees("partition", 70_000_000, man({ share: 100 }), corp).stamp, 175000);
  assert.equal(dutyAndFees("partition", 210_000_000, man({ share: 100 }), corp).stamp, 1_050_000);
  assert.equal(dutyAndFees("partition", 7_000_000_000, man({ share: 100 }), corp).stamp, 1_500_000); // capped
  assert.equal(dutyAndFees("releaseF", 1000000, man(), corp).reg, 450);
  assert.equal(dutyAndFees("releaseF", 1000000, man(), np).reg, 300);
  assert.equal(dutyAndFees("releaseF", 1000000, man(), { book: "agri" }).reg, 150);
  assert.equal(dutyAndFees("releaseF", 1000000, man(), { book: "na" }).reg, 150);
});

test("advance duty, extra stamp, office", () => {
  const a = dutyAndFees("sale", 3118500, man({ advancePaid: 100000, extraStamp: 100, pages: 60, copies: 2 }), corp);
  assert.equal(a.stamp, 152807 - 100000 + 100);
  assert.equal(a.office, 60 * 20 + 100);
  assert.equal(dutyAndFees("sale", 3118500, man({ advancePaid: 999999999 }), corp).stamp, 0);
  assert.equal(dutyAndFees("sale", 3118500, man({ pages: 10 }), corp).office, 1000);
});

test("several properties on one deed", () => {
  assert.equal(deedValue([3118500, 2850000]), 5968500);
  const r = dutyAndFees("sale", deedValue([3118500, 2850000]), man({ consideration: 8000000 }), corp);
  assert.deepEqual([r.stamp, r.reg], [392000, 80000]);
});

test("deal base, blanks and negatives never give NaN", () => {
  const z = dutyAndFees("sale", 0, man(), corp);
  assert.deepEqual([z.valueForDuty, z.stamp, z.reg], [0, 0, 0]);
  assert.equal(dutyAndFees("certSale", 5000000, man(), corp).stamp, 0);
  assert.equal(dutyAndFees("certSale", 5000000, man({ consideration: 1000000 }), corp).stamp, 49000);
  assert.equal(dutyAndFees("mortNo", 0, man(), corp).stamp, 0);
  const n = dutyAndFees("sale", -5, man({ consideration: -1, pages: -3, copies: -2, advancePaid: -9, extraStamp: -9 }), corp);
  for (const k of ["valueForDuty", "stamp", "reg", "office", "total"] as const) {
    assert.ok(Number.isFinite(n[k]) && n[k] >= 0, k);
  }
  assert.equal(n.office, 1000);
  assert.ok(Number.isFinite(dutyAndFees("sale", NaN, man({ consideration: NaN }), corp).total));
  assert.equal(deedValue([-1, NaN, 5]), 5);
});

test("compare table", () => {
  const rows = compareDocs(3118500, man(), corp);
  const expected = (Object.keys(DOCS) as (keyof typeof DOCS)[]).filter((k) => ["mv", "share", "jv"].includes(DOCS[k].base));
  assert.deepEqual(rows.map((r) => r.doc), expected);
  const sale = rows.find((r) => r.doc === "sale")!;
  assert.deepEqual([sale.stamp, sale.reg, sale.total], [152807, 31185, 184992]);
  assert.ok(!rows.some((r) => r.doc === "lease" || r.doc === "mortNo" || r.doc === "certSale"));
});

test("fix round 1: EWS, share guard, shortfall, TDS scope, advance scope", () => {
  const e = dutyAndFees("sale", 1000000, man({ consideration: 600000, ews: true }), corp);
  assert.deepEqual([e.stamp, e.reg], [29400, 6000]);
  assert.ok(e.notes.includes("ews") && !e.notes.includes("shortfall"));
  assert.ok(e.lines.some((l) => l.para === "GR para 14"));

  const p100 = dutyAndFees("partition", 5197500, man({ share: 100 }), corp);
  for (const sh of [NaN, 0, -5, 150]) {
    const r = dutyAndFees("partition", 5197500, man({ share: sh }), corp);
    assert.deepEqual([r.valueForDuty, r.stamp, r.reg], [p100.valueForDuty, p100.stamp, p100.reg], String(sh));
  }
  assert.ok(dutyAndFees("partition", 5197500, man({ share: NaN }), corp).lines.some((l) => /100 %/.test(l.text)));

  assert.ok(!dutyAndFees("agrNo", 5000000, man({ consideration: 1000000 }), corp).notes.includes("shortfall"));
  assert.ok(dutyAndFees("sale", 5000000, man({ consideration: 1000000 }), corp).notes.includes("shortfall"));

  assert.ok(!dutyAndFees("mortNo", 0, man({ consideration: 6000000, loan: 1000000 }), corp).notes.includes("tds"));
  assert.ok(!dutyAndFees("sale", 9000000, man(), { book: "agri" }).notes.includes("tds"));

  assert.equal(dutyAndFees("gift", 3118500, man({ advancePaid: 100000 }), corp).stamp, 152807);
  assert.equal(dutyAndFees("sale", 3118500, man({ advancePaid: 100000 }), corp).stamp, 52807);
  const g = compareDocs(3118500, man({ advancePaid: 100000, agreementFeePaid: true }), corp);
  assert.equal(g.find((r) => r.doc === "gift")!.stamp, 152807);
  assert.equal(g.find((r) => r.doc === "sale")!.stamp, 152807);
  assert.equal(g.find((r) => r.doc === "sale")!.reg, 31185);
});

test("R31: TDS only on a sale-type document with a consideration", () => {
  for (const doc of ["will", "gift", "giftFam", "partition", "poaGen", "cancel"] as const) {
    const r = dutyAndFees(doc, 8_000_000, man(), corp);
    assert.ok(!r.notes.includes("tds"), doc);
    assert.equal(r.tds, undefined, doc);
    assert.ok(!r.lines.some((l) => l.text.startsWith("TDS")), doc);
  }
  const s = dutyAndFees("sale", 8_000_000, man({ consideration: 6_000_000 }), corp);
  assert.ok(s.notes.includes("tds"));
  assert.equal(s.tds, 80_000); // 1 % of the higher of consideration and value for duty
  assert.ok(!dutyAndFees("gift", 8_000_000, man({ consideration: 6_000_000 }), corp).notes.includes("tds"));
  assert.ok(!dutyAndFees("sale", 8_000_000, man(), corp).notes.includes("tds"), "no consideration, no TDS");
  for (const doc of ["agrPoss", "certSale", "release", "leaseTr", "poaSale"] as const) {
    assert.ok(dutyAndFees(doc, 8_000_000, man({ consideration: 6_000_000 }), corp).notes.includes("tds"), doc);
  }
  assert.ok(!dutyAndFees("exchange", 8_000_000, man({ consideration: 6_000_000 }), corp).notes.includes("tds"));
});

test("R33: the woman ₹0 fee only on ownership-transfer documents", () => {
  const m = dutyAndFees("mortNo", 0, { transferee: "f", loan: 10_000_000 }, corp);
  assert.equal(m.reg, 5000); // normal 1 %, capped at ₹5,000
  assert.ok(!m.notes.includes("womanFee"));
  const s = dutyAndFees("sale", 5_197_500, { transferee: "f" }, corp);
  assert.equal(s.reg, 0);
  assert.ok(s.notes.includes("womanFee"));
  for (const doc of ["mortPoss", "eqMort", "chargeNo", "partition", "firm", "firmDis"] as const) {
    const r = dutyAndFees(doc, 5_000_000, { transferee: "f", loan: 1_000_000 }, corp);
    assert.ok(!r.notes.includes("womanFee"), doc);
    assert.ok(r.reg > 0, doc);
  }
  for (const doc of WOMAN_FEE_DOCS.filter((d) => DOCS[d].rf !== undefined)) {
    assert.equal(dutyAndFees(doc, 5_000_000, { transferee: "f", consideration: 5_000_000 }, corp).reg, 0, doc);
  }
});

test("blank price input: the engine says what is missing instead of a confident ₹0", () => {
  const ews = dutyAndFees("sale", 3_000_000, man({ ews: true }), corp);
  assert.equal(ews.missing, "consideration");
  assert.ok(ews.notes.includes("ews"));
  assert.equal(dutyAndFees("sale", 3_000_000, man({ ews: true, consideration: 500_000 }), corp).missing, undefined);
  assert.equal(dutyAndFees("certSale", 3_000_000, man(), corp).missing, "consideration");
  assert.equal(dutyAndFees("certSale", 3_000_000, man({ consideration: 2_000_000 }), corp).missing, undefined);
  for (const doc of ["mortNo", "eqMort", "chargeNo", "mortPoss"] as const) {
    assert.equal(dutyAndFees(doc, 3_000_000, man(), corp).missing, "loan", doc);
    assert.equal(dutyAndFees(doc, 3_000_000, man({ loan: 0 }), corp).missing, "loan", doc);
    assert.equal(dutyAndFees(doc, 3_000_000, man({ loan: 1_000_000 }), corp).missing, undefined, doc);
  }
  // A plain sale needs no consideration: the jantri value stands.
  assert.equal(dutyAndFees("sale", 3_000_000, man(), corp).missing, undefined);
  assert.equal(dutyAndFees("gift", 3_000_000, man({ ews: true }), corp).missing, "consideration");
});

test("compare table rows carry the missing input too", () => {
  const rows = compareDocs(3_000_000, man({ ews: true }), corp);
  assert.equal(rows.find((r) => r.doc === "sale")!.missing, "consideration");
  assert.equal(rows.find((r) => r.doc === "poaDev")!.missing, undefined);
});

test("Art 6(1)(a) slab cliff at ₹1 crore (owner item 2)", () => {
  assert.equal(dutyAndFees("mortNo", 0, man({ loan: 10_000_000 }), corp).stamp, 7_000);
  assert.equal(dutyAndFees("mortNo", 0, man({ loan: 10_000_001 }), corp).stamp, 35_001);
});

test("blank price input: a fixed-duty, fixed-fee document needs no price", () => {
  for (const doc of ["agrNo", "will", "poaGen", "cancel", "releaseF"] as const) {
    assert.equal(dutyAndFees(doc, 3_000_000, man({ ews: true }), corp).missing, undefined, doc);
  }
  assert.equal(compareDocs(3_000_000, man({ ews: true }), corp).find((r) => r.doc === "agrNo")!.missing, undefined);
});
