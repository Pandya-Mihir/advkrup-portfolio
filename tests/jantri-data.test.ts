import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import { decodeIndex, decodeDistrict } from "../lib/jantri/data.ts";
import type { DistrictData } from "../lib/jantri/types.ts";

const DIR = new URL("../public/jantri/", import.meta.url);
const read = (p: string) => fs.readFileSync(new URL(p, DIR));
const index = decodeIndex(JSON.parse(read("index.json").toString()));
const districtFiles = fs.readdirSync(new URL("d/", DIR)).filter((f) => f.endsWith(".json"));
const district = (name: string): DistrictData =>
  decodeDistrict(JSON.parse(read(`d/${name}.json`).toString()));
const ahmedabad = district("AHMEDABAD");

test("Ahmedabad corp row for T.P.S 21, zone 21/1", () => {
  const r = ahmedabad.rows.find(
    (x) => x.book === "corp" && x.area === "AMBAWADI- FINAL T.P.S NO - 21" && x.zone === "21/1",
  );
  assert.ok(r);
  assert.equal(r.tp, 21);
  assert.equal(r.kind, "fp");
  assert.deepEqual(r.rates, {
    openLand: 35000, flat: 19250, office: 33500, shop: 57500, industrial: 30500,
    agriIrrigated: 20500, agriNonIrrigated: 19650,
  });
  assert.equal(r.page, 1);
});

test("Ahmedabad agri row in SANGASAR with survey 194", () => {
  const r = ahmedabad.rows.find(
    (x) => x.book === "agri" && x.taluka === "BARWALA" && x.area === "SANGASAR" &&
      x.numbers.split(", ").includes("194"),
  );
  assert.ok(r);
  assert.deepEqual(r.rates, { agriNonIrrigated: 59, agriIrrigated: 61 });
  assert.equal(r.page, 54);
});

test("Ahmedabad na general row in SANGASAR, and its gamtal", () => {
  const r = ahmedabad.rows.find(
    (x) => x.book === "na" && x.taluka === "BARWALA" && x.area === "SANGASAR" && x.category === "general",
  );
  assert.ok(r);
  assert.equal(r.rates.naResidential, 110);
  assert.deepEqual(ahmedabad.gamtal["BARWALA|SANGASAR"], { residential: 170, commercial: 225 });
});

test("SANGASAR district-road list is one row with no rates", () => {
  const na = ahmedabad.rows.filter(
    (x) => x.book === "na" && x.taluka === "BARWALA" && x.area === "SANGASAR",
  );
  assert.equal(na.filter((x) => x.category === null && Object.keys(x.rates).length === 0).length, 0);
  const roads = na.filter((x) => x.category === "district-road" && x.numbers.split(", ").includes("194"));
  assert.equal(roads.length, 1);
  assert.ok(roads[0].numbers.split(", ").includes("298"));
  assert.deepEqual(roads[0].rates, {});
});

test("gamtal-only village is an index place with no rows", () => {
  const p = index.find((x) => x.district === "BANASKANTHA" && x.book === "na" &&
    x.taluka === "VAV" && x.area === "MEGHPURA");
  assert.ok(p);
  assert.equal(p.count, 0);
  assert.deepEqual(district("BANASKANTHA").gamtal["VAV|MEGHPURA"], { residential: 73, commercial: 108 });
});

test("every index place addresses a slice of its own rows", () => {
  const cache = new Map<string, DistrictData>();
  for (const p of index) {
    if (!cache.has(p.district)) cache.set(p.district, district(p.district));
    const slice = cache.get(p.district)!.rows.slice(p.first, p.first + p.count);
    assert.equal(slice.length, p.count);
    if (p.count === 0) {
      assert.equal(p.book, "na");
      assert.ok(`${p.taluka}|${p.area}` in cache.get(p.district)!.gamtal, `${p.district} ${p.taluka}|${p.area}`);
    }
    for (const r of slice) {
      assert.equal(r.book, p.book);
      assert.equal(r.taluka, p.taluka);
      assert.equal(r.area, p.area);
      assert.equal(r.tp, p.tp);
    }
  }
});

test("no index place has an empty or null district, taluka or area", () => {
  for (const p of index) {
    for (const v of [p.district, p.taluka, p.area]) {
      assert.ok(v && v.trim() !== "" && v !== "null", JSON.stringify(p));
    }
  }
});

test("gamtal conflict keeps the higher pair and is reported", () => {
  assert.deepEqual(district("VALSAD").gamtal["DHARAMPUR|SADADVERA"], { residential: 70, commercial: 120 });
  assert.match(read("build-report.txt").toString(), /VALSAD DHARAMPUR\|SADADVERA/);
});

test("index has agri places for the villages the spec names", () => {
  const has = (taluka: string, area: string) =>
    index.some((p) => p.book === "agri" && p.taluka === taluka && p.area === area);
  assert.ok(has("DHANDHUKA", "AAMBALI"));
  assert.ok(has("DHANDHUKA", "MAHEDEVPURA"));
  assert.ok(has("BARWALA", "HEBATPUR(DEVPARA)"));
});

test("file sizes stay within the limits", () => {
  assert.ok(zlib.gzipSync(read("index.json")).length < 300_000);
  for (const f of districtFiles) {
    assert.ok(zlib.gzipSync(read(`d/${f}`)).length < 3_000_000, f);
  }
});

test("row total is the parsed row count minus the merged continuation rows", (t) => {
  const parsedDir = new URL("../reference/jantri/parsed/", import.meta.url);
  if (!fs.existsSync(parsedDir)) return t.skip("reference/jantri/parsed is git-ignored and absent");
  let parsed = 0;
  for (const f of fs.readdirSync(parsedDir).filter((x) => x.endsWith(".json"))) {
    parsed += JSON.parse(fs.readFileSync(new URL(f, parsedDir), "utf8")).rows.length;
  }
  const report = read("build-report.txt").toString();
  const merged = Number(/^merged: (\d+)$/m.exec(report)?.[1]);
  assert.ok(Number.isInteger(merged));
  assert.equal(districtFiles.length, 26);
  let total = 0;
  for (const f of districtFiles) total += district(f.replace(/\.json$/, "")).rows.length;
  assert.equal(total, parsed - merged);
});
