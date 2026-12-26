import { test } from "node:test";
import assert from "node:assert/strict";
import { landOf, landSection, LAND_KEYS } from "../lib/jantri/land.ts";
import { chooseType, emptyPropertyForm } from "../lib/jantri/form.ts";
import { PROPERTY_TYPES } from "../lib/jantri/value.ts";
import type { TypeOption } from "../lib/jantri/advice.ts";
import type { Book, Row } from "../lib/jantri/types.ts";

const row = (id: number, book: Book): Row => ({
  id, book, taluka: "T", area: "A", tp: null, zone: "", kind: "survey", numbers: "1", others: false, rates: {}, category: null, page: 1,
});

test("landOf: agri is farm; plot, house, agri2na, ind are NA; the rest and null have none", () => {
  const want = { agri: "farm", plot: "na", house: "na", agri2na: "na", ind: "na", flat: null, shop: null, office: null, bankhosp: null } as const;
  for (const type of PROPERTY_TYPES) assert.equal(landOf(type), want[type], type);
  assert.equal(landOf(null), null);
});

test("LAND_KEYS: the four rates of each land", () => {
  assert.deepEqual(LAND_KEYS.farm, ["agriIrrigated", "agriNonIrrigated", "kharaba", "mineral"]);
  assert.deepEqual(LAND_KEYS.na, ["naResidential", "naCommercial", "naIndustrial", "naMineral"]);
});

test("landSection: farm", () => {
  assert.deepEqual(landSection([row(1, "agri"), row(2, "na")], "farm", false), { book: "agri", derived: false });
  assert.deepEqual(landSection([row(1, "agri")], "farm", false), { book: "agri", derived: false });
  assert.deepEqual(landSection([row(2, "na")], "farm", false), { book: "na", derived: true });
  assert.equal(landSection([], "farm", false), null);
  assert.equal(landSection([row(3, "corp")], "farm", false), null);
});

test("landSection: na", () => {
  assert.deepEqual(landSection([row(1, "agri"), row(2, "na")], "na", false), { book: "na", derived: false });
  assert.deepEqual(landSection([row(2, "na")], "na", false), { book: "na", derived: false });
  assert.deepEqual(landSection([row(1, "agri")], "na", false), { book: "agri", derived: true });
  assert.deepEqual(landSection([row(1, "agri"), row(2, "na")], "na", true), { book: "agri", derived: true });
  assert.equal(landSection([row(2, "na")], "na", true), null);
  assert.equal(landSection([], "na", false), null);
});

const opts = (sub: Partial<Record<string, Record<string, boolean>>>): Record<(typeof PROPERTY_TYPES)[number], TypeOption> =>
  Object.fromEntries(PROPERTY_TYPES.map((t) => [t, { ok: true, sub: sub[t] ?? {} }])) as never;

test("chooseType: keeps a sub-option that has a rate", () => {
  const form = { ...emptyPropertyForm(), agriClass: "nonirr" as const };
  assert.deepEqual(chooseType("agri", form, opts({ agri: { irr: true, nonirr: true } })), { type: "agri" });
});

test("chooseType: replaces a sub-option with no rate by the first that has one", () => {
  const form = { ...emptyPropertyForm(), agriClass: "irr" as const };
  assert.deepEqual(
    chooseType("agri", form, opts({ agri: { irr: false, nonirr: false, kharaba: true, mineral: true } })),
    { type: "agri", agriClass: "kharaba" },
  );
  assert.deepEqual(chooseType("plot", emptyPropertyForm(), opts({ plot: { res: false, com: true } })), { type: "plot", plotUse: "com" });
});

test("chooseType: no option has a rate, a type without a sub field, or no options", () => {
  assert.deepEqual(chooseType("agri", emptyPropertyForm(), opts({ agri: { irr: false } })), { type: "agri" });
  assert.deepEqual(chooseType("flat", emptyPropertyForm(), opts({})), { type: "flat" });
  assert.deepEqual(chooseType("agri", emptyPropertyForm(), null), { type: "agri" });
});
