import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  DHOLERA_VILLAGES,
  VILLAGES_DESCRIPTION,
  VILLAGES_SHARE,
  VILLAGES_TITLE,
  getVillage,
  neighbourSlug,
  villageDescription,
  villageFaqs,
  villageKeywords,
  villagePath,
  villageSchemes,
  villageTitle,
} from "../lib/seo/dholera-villages.ts";

const served = (path: string) => existsSync(`public${path}`);
const v = (slug: string) => getVillage(slug)!;

test("every village's map, thumbnail, download and share image are in public/", () => {
  for (const x of DHOLERA_VILLAGES) {
    for (const path of [x.image.preview.src, x.thumb, x.download, x.share]) assert.ok(served(path), path);
  }
  assert.ok(served(VILLAGES_SHARE));
});

test("sixteen villages, one page each, in the spec's spelling", () => {
  assert.deepEqual(DHOLERA_VILLAGES.map((x) => x.slug), [
    "ambli", "bavaliyari", "bhadiyad", "bhangadh", "bhimtalav", "cher", "dholera", "gogla",
    "gorasu", "hebatpur", "kadipur", "khun", "mahadevpura", "mingalpur", "mundi", "otariya",
  ]);
  assert.equal(villagePath(v("khun")), "/dholera-village-maps/khun");
  assert.equal(getVillage("zankhi"), undefined);
});

test("titles, descriptions and FAQs fit search snippets", () => {
  assert.ok(VILLAGES_TITLE.length <= 60, VILLAGES_TITLE);
  assert.ok(VILLAGES_DESCRIPTION.length <= 160);
  for (const x of DHOLERA_VILLAGES) {
    assert.ok(villageTitle(x).length <= 60, villageTitle(x));
    assert.ok(villageDescription(x).length <= 160, `${x.slug}: ${villageDescription(x).length}`);
    assert.equal(villageFaqs(x).length, 3, x.slug);
  }
});

test("taluka as printed on each map: Barwala for Hebatpur, Dhandhuka for the rest", () => {
  for (const x of DHOLERA_VILLAGES) {
    assert.equal(x.taluka, x.slug === "hebatpur" ? "Barwala" : "Dhandhuka", x.slug);
    assert.equal(x.district, "Ahmedabad");
  }
});

test("villageSchemes: the hosted TP schemes covering each village, with areas", () => {
  const nums = (slug: string) => villageSchemes(v(slug)).map((p) => p.scheme.number);
  assert.deepEqual(nums("ambli"), [1]);
  assert.equal(villageSchemes(v("ambli"))[0].areaSqKm, 35.18);
  assert.deepEqual(nums("kadipur"), [1, 2]);
  assert.deepEqual(nums("otariya"), [2, 3]);
  assert.deepEqual(nums("bavaliyari"), [5]);
  for (const slug of ["bhangadh", "mahadevpura", "mingalpur"]) assert.deepEqual(nums(slug), [], slug);
});

test("a village no hosted plan covers is never placed in a particular scheme", () => {
  for (const slug of ["bhangadh", "mahadevpura", "mingalpur"]) {
    const text = [villageDescription(v(slug)), ...villageFaqs(v(slug)).map((f) => f.a)].join(" ");
    assert.doesNotMatch(text, /TP Scheme \d/, slug);
    assert.match(text, /not covered by TP Schemes 1, 2, 3 or 5/, slug);
  }
});

test("neighbourSlug links only villages that have a page, under either spelling", () => {
  assert.equal(neighbourSlug("Khun"), "khun");
  assert.equal(neighbourSlug("Bavliyari"), "bavaliyari");
  assert.equal(neighbourSlug("Rahtalav"), null);
  assert.equal(neighbourSlug("Ambli Na Bhatha"), null);
});

test("every other spelling is in the title or keywords", () => {
  for (const x of DHOLERA_VILLAGES) {
    for (const alt of x.altNames) {
      assert.ok(villageTitle(x).includes(alt) || villageKeywords(x).some((k) => k.includes(alt.toLowerCase())), alt);
    }
  }
});

test("no village lists itself as its own neighbour", () => {
  for (const x of DHOLERA_VILLAGES) assert.ok(!x.neighbours.some((n) => neighbourSlug(n) === x.slug), x.slug);
});

test("downloads carry no embedded content credentials (C2PA) from the copy we were given", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  for (const f of readdirSync("public/maps/dholera/villages").filter((n) => n.endsWith(".jpg"))) {
    assert.ok(!readFileSync(`public/maps/dholera/villages/${f}`).includes("c2pa"), f);
  }
});

test("every village's taluka is given as printed on the map, not as a current fact", () => {
  for (const x of DHOLERA_VILLAGES) {
    const where = villageFaqs(x)[0].a;
    assert.match(where, /as printed on the map/, x.slug);
  }
});

test("the meta description links to the TP map rather than claiming to contain it", () => {
  assert.match(villageDescription(v("kadipur")), /links to its Dholera TP Scheme 1 and TP Scheme 2 maps/);
});
