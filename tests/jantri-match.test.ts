import { test } from "node:test";
import assert from "node:assert/strict";
import { normNumber, tokens, matchNumber, villageRows, preselect } from "../lib/jantri/match.ts";
import type { Row, DistrictData } from "../lib/jantri/types.ts";

let nextId = 1;
const row = (numbers: string, over: Partial<Row> = {}): Row => ({
  id: nextId++, book: "np", taluka: "T", area: "A", tp: null, zone: "1", kind: "survey",
  numbers, others: false, rates: {}, category: null, page: 1, ...over,
});
const hows = (rows: Row[], n: string) => matchNumber(rows, n).map((m) => `${m.how}:${m.token ?? ""}`);

test("normNumber: Gujarati digits, trim, case, trailing dot, spaces", () => {
  assert.equal(normNumber(" ૧૯૪. "), "194");
  assert.equal(normNumber("45/o"), "45/O");
  assert.equal(normNumber("38/A  +B"), "38/A +B");
});

test("exact match", () => {
  const r = row("193/PO/1, 193/PO/2, 194, 195.");
  assert.deepEqual(hows([r], "194"), ["exact:194"]);
  assert.deepEqual(hows([r], "195"), ["exact:195"]);
});

test("part matches: one per row, all parts listed", () => {
  const r = row("193/PO/1, 193/PO/2, 194, 195.");
  assert.deepEqual(hows([r], "193"), ["part:193/PO/1"]);
  assert.deepEqual(matchNumber([r], "193")[0].parts, ["193/PO/1", "193/PO/2"]);
});

test("parent matches, longest parent first", () => {
  assert.deepEqual(hows([row("75/11")], "75/11/P2"), ["parent:75/11"]);
  assert.deepEqual(hows([row("75, 76")], "75/11/P2"), ["parent:75"]);
  const both = [row("75"), row("75/11")];
  const m = matchNumber(both, "75/11/P2");
  assert.equal(m.length, 1);
  assert.equal(m[0].token, "75/11");
  assert.deepEqual(matchNumber(both, "75/11").map((x) => x.how), ["exact"]);
});

test("spacing, trailing dot and Gujarati digits give the same result", () => {
  const r = row("193/PO/1, 194, 195.");
  const a = hows([r], " 194. ");
  assert.deepEqual(a, hows([r], "૧૯૪"));
  assert.deepEqual(a, hows([r], "194"));
  assert.deepEqual(a, ["exact:194"]);
});

test("ranges: plain, prefixed, no-space, -/ prefix", () => {
  const r = row("1033/A1 TO 1033/A6, 1030 TO 1040");
  assert.deepEqual(hows([r], "1035"), ["range:1030 TO 1040"]);
  assert.deepEqual(hows([r], "1033/A3"), ["range:1033/A1 TO 1033/A6"]);
  assert.deepEqual(hows([r], "1033/A7"), []);
  const c = row("-/4708 TO 4714, -/187TO190");
  assert.equal(matchNumber([c], "4710").length, 1);
  assert.equal(matchNumber([c], "189").length, 1);
  assert.equal(matchNumber([c], "191").length, 0);
});

test("-/ prefix and whitespace-separated runs", () => {
  assert.deepEqual(hows([row("-/4708")], "4708"), ["exact:4708"]);
  const r = row("-/4329TO4331 4338");
  assert.equal(matchNumber([r], "4330").length, 1);
  assert.equal(matchNumber([r], "4338").length, 1);
  assert.equal(matchNumber([r], "4335").length, 0);
});

test("malformed tokens stay plain and do not throw", () => {
  const t = tokens("-/4912TO49144916 TO 4919, -/TO3042");
  assert.ok(t.length > 0);
  assert.ok(t.every((x) => x.kind === "one"));
  assert.doesNotThrow(() => matchNumber([row("-/4912TO49144916 TO 4919")], "4915"));
});

test("others rows only when nothing else matched", () => {
  const rows = [row("10"), row("", { others: true })];
  assert.deepEqual(matchNumber(rows, "10").map((m) => m.how), ["exact"]);
  assert.deepEqual(matchNumber(rows, "99").map((m) => m.how), ["others"]);
});

test("results ordered exact, part, parent, range", () => {
  const rows = [row("5 TO 9"), row("7/1"), row("7/2/3"), row("7")];
  const m = matchNumber(rows, "7").map((x) => x.how);
  assert.deepEqual(m, ["exact", "part", "part", "range"]);
  assert.equal(matchNumber(rows, "7").length, 4);
});

test("villageRows filters by book, taluka, area and finds gamtal", () => {
  const d: DistrictData = {
    district: "D",
    rows: [
      row("1", { book: "agri", taluka: "T", area: "V" }),
      row("2", { book: "na", taluka: "T", area: "V" }),
      row("3", { book: "na", taluka: "T", area: "W" }),
      row("4", { book: "np", taluka: "T", area: "V" }),
    ],
    gamtal: { "T|V": { residential: 5 } },
  };
  const v = villageRows(d, "T", "V");
  assert.equal(v.agri.length, 1);
  assert.equal(v.na.length, 1);
  assert.deepEqual(v.gamtal, { residential: 5 });
  assert.equal(villageRows(d, "T", "W").gamtal, undefined);
});

test("preselect picks highest rate of the best group", () => {
  const lo = row("194", { zone: "1" }), hi = row("194", { zone: "2" }), part = row("194/1");
  const rate = (r: Row) => (r === lo ? 100 : r === hi ? 300 : 900);
  const m = matchNumber([lo, hi, part], "194");
  assert.equal(preselect(m, rate)?.row, hi);
  assert.equal(preselect([], rate), undefined);
});

test("merged-digit ranges are rejected (R8)", () => {
  const merged = row("2395 TO 24132415");
  assert.deepEqual(hows([merged], "5000"), []);
  assert.deepEqual(hows([merged], "2400"), []);
  assert.deepEqual(hows([row("-/2 637 TO 2640")], "1500"), []);
  assert.ok(tokens("4933 TO 49587, 184 TO 1861, 5 TO 5").every((x) => x.kind === "one"));
  assert.deepEqual(hows([row("4708 TO 4714")], "4710"), ["range:4708 TO 4714"]);
  assert.deepEqual(hows([row("1033/A1 TO 1033/A6")], "1033/A3"), ["range:1033/A1 TO 1033/A6"]);
});

test("blank input matches nothing, even with others rows", () => {
  const rows = [row("10"), row("", { others: true })];
  assert.deepEqual(matchNumber(rows, ""), []);
  assert.deepEqual(matchNumber(rows, "  . "), []);
});
