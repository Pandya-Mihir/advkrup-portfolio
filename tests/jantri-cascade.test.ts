import { test } from "node:test";
import assert from "node:assert/strict";
import type { Book, Place } from "../lib/jantri/types.ts";
import { DHOLERA_TALUKA, dholeraVillages } from "../lib/jantri/dholera-taluka.ts";
import { ALIASES } from "../lib/jantri/aliases.ts";

const place = (book: Book, taluka: string, area: string, count = 5): Place => ({ district: "AHMEDABAD", book, taluka, area, tp: null, first: 0, count });
const index: Place[] = [
  place("agri", "DHANDHUKA", "AAMBALI"), place("na", "DHANDHUKA", "AAMBALI", 0),
  place("agri", "BARWALA", "SANGASAR"), place("na", "BARWALA", "SANGASAR"),
  place("agri", "DHANDHUKA", "DHOLERA"),
];

test("the Dholera taluka option cannot clash with a taluka the books print", () => {
  assert.ok(!/^[A-Z ()-]+$/.test(DHOLERA_TALUKA));
});

test("dholeraVillages: every alias, by today's name, sorted, with its 2011 entry and books", () => {
  const v = dholeraVillages(index);
  assert.equal(v.length, ALIASES.length);
  assert.equal(v.length, 33);
  const names = v.map((x) => x.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  const ambli = v.find((x) => x.name === "AMBLI")!;
  assert.deepEqual(ambli.place, {
    district: "AHMEDABAD", taluka: "DHANDHUKA", area: "AAMBALI", tp: null, books: ["agri", "na"],
    alias: "AMBLI", note: "dholera", gamtalOnly: true,
  });
  const sangasar = v.find((x) => x.name === "SANGASAR")!;
  assert.equal(sangasar.place.taluka, "BARWALA");
  assert.equal(sangasar.place.alias, undefined); // same name in 2011
  assert.deepEqual(sangasar.place.books, ["agri", "na"]);
});

test("dholeraVillages: Sodhi has no 2011 entry and carries the para 26 note", () => {
  const sodhi = dholeraVillages(index).find((x) => x.name === "SODHI")!;
  assert.deepEqual(sodhi.place, { district: "AHMEDABAD", taluka: "DHANDHUKA", area: "SODHI", tp: null, books: [], note: "sodhi" });
});
