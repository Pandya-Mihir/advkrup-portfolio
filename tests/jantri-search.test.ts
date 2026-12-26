import { test } from "node:test";
import assert from "node:assert/strict";
import { parseQuery, guToLatin, searchPlaces } from "../lib/jantri/search.ts";
import { ALIASES } from "../lib/jantri/aliases.ts";
import type { Book, Place } from "../lib/jantri/types.ts";

const p = (district: string, book: Book, taluka: string, area: string, tp: number | null = null): Place =>
  ({ district, book, taluka, area, tp, first: 0, count: 1 });

const places: Place[] = [
  p("AHMEDABAD", "corp", "AMC", "AMBAWADI- FINAL T.P.S NO - 21", 21),
  p("AHMEDABAD", "corp", "AMC", "AMBAWADI- FINAL T.P.S NO - 22", 22),
  p("AHMEDABAD", "corp", "AMC", "AMBLI - DASKROI"),
  p("AHMEDABAD", "agri", "DHANDHUKA", "AAMBALI"),
  p("AHMEDABAD", "na", "DHANDHUKA", "AAMBALI"),
  p("AHMEDABAD", "agri", "DHANDHUKA", "DHOLERA"),
  p("AHMEDABAD", "agri", "BARWALA", "SANGASAR"),
  p("AHMEDABAD", "na", "BARWALA", "SANGASAR"),
  p("AHMEDABAD", "agri", "BAVLA", "DEV DHOLERA"),
  p("SURENDRANAGAR", "agri", "RANPUR", "SANGANPUR"),
  p("BANASKANTHA", "agri", "VAV", "MEGHPURA"),
  p("BANASKANTHA", "agri", "THARAD", "MEGHPURA"),
];

test("parseQuery pulls out T.P.S., F.P. and trailing numbers", () => {
  assert.deepEqual(parseQuery("ambawadi tp 21 fp 25"), { words: ["AMBAWADI"], tp: 21, fp: "25" });
  assert.deepEqual(parseQuery("ambli 145"), { words: ["AMBLI"], number: "145" });
  assert.deepEqual(parseQuery("bodakdev T.P.S. 3"), { words: ["BODAKDEV"], tp: 3 });
  assert.deepEqual(parseQuery("vav cs 12"), { words: ["VAV"], cs: "12" });
  assert.deepEqual(parseQuery("vav f.p. 7/A"), { words: ["VAV"], fp: "7/A" });
  assert.deepEqual(parseQuery("ambli 193/po/1"), { words: ["AMBLI"], number: "193/PO/1" });
  assert.deepEqual(parseQuery("ambli ૧૪૫"), { words: ["AMBLI"], number: "145" });
});

test("alias: ambli finds the Dholera village AAMBALI", () => {
  const h = searchPlaces(places, "ambli");
  const hit = h.find((x) => x.taluka === "DHANDHUKA" && x.area === "AAMBALI");
  assert.ok(hit);
  assert.equal(hit.alias, "AMBLI");
  assert.equal(hit.note, "dholera");
  assert.deepEqual(hit.books, ["agri", "na"]);
  assert.equal(h[0], hit);
});

test("sangasar ranks the Barwala village above look-alikes", () => {
  const h = searchPlaces(places, "sangasar");
  assert.equal(h[0].taluka, "BARWALA");
  assert.equal(h[0].area, "SANGASAR");
  const decoy = h.findIndex((x) => x.area === "SANGANPUR");
  assert.ok(decoy === -1 || decoy > 0);
});

test("a one-letter typo still finds SANGASAR", () => {
  assert.equal(searchPlaces(places, "sangsar")[0].area, "SANGASAR");
});

test("Gujarati input is transliterated and fuzzy-matched", () => {
  assert.equal(guToLatin("સાંગાસર"), "saangaasar");
  assert.equal(searchPlaces(places, "સાંગાસર")[0].area, "SANGASAR");
  assert.equal(searchPlaces(places, "આંબલી")[0].area, "AAMBALI");
});

test("agri and na of one village merge into one hit", () => {
  const h = searchPlaces(places, "sangasar").filter((x) => x.area === "SANGASAR");
  assert.equal(h.length, 1);
  assert.deepEqual(h[0].books, ["agri", "na"]);
});

test("sodhi is an alias with no 2011 entry", () => {
  const h = searchPlaces(places, "sodhi");
  assert.equal(h[0].note, "sodhi");
  assert.equal(h[0].area, "SODHI");
  assert.deepEqual(h[0].books, []);
});

test("dholera returns all 33 entries (32 villages plus Sodhi), Dholera itself among them", () => {
  assert.equal(ALIASES.length, 33);
  for (const q of ["dholera", "dholera taluka", "DHOLERA Taluka"]) {
    const h = searchPlaces(places, q);
    assert.equal(h.length, 33, q);
    assert.ok(h.some((x) => x.area === "DHOLERA" && x.taluka === "DHANDHUKA"));
    assert.ok(h.some((x) => x.note === "sodhi"));
    assert.equal(new Set(h.map((x) => x.alias ?? x.area)).size, 33);
  }
});

test("T.P.S. number filters corp places; multi-word district/taluka match", () => {
  const h = searchPlaces(places, "ambawadi tp 21 fp 25");
  assert.equal(h.length, 1);
  assert.equal(h[0].tp, 21);
  const v = searchPlaces(places, "vav meghpura");
  assert.equal(v[0].taluka, "VAV");
});

test("empty and junk queries return nothing; results are capped at 50", () => {
  assert.deepEqual(searchPlaces(places, "   "), []);
  assert.deepEqual(searchPlaces(places, "xqjkxq"), []);
  const many = Array.from({ length: 200 }, (_, i) => p("D", "agri", "T", `KHERA${i}`));
  assert.equal(searchPlaces(many, "khera").length, 50);
});
