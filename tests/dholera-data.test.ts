import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  DHOLERA_ALL_SCHEMES,
  DHOLERA_DESCRIPTION,
  DHOLERA_FAQS,
  DHOLERA_SCHEMES,
  DHOLERA_TITLE,
  getScheme,
  schemePath,
  tileLevels,
  tileUrl,
  villageIndex,
} from "../lib/seo/dholera.ts";

const served = (path: string) => existsSync(`public${path}`);

test("every scheme's preview, share image, PDF and tiles are in public/", () => {
  for (const s of DHOLERA_SCHEMES) {
    for (const path of [s.preview.src, s.pdf, s.share]) assert.ok(served(path), path);
    for (let r = 0; r < s.grid.rows; r++) {
      for (let c = 0; c < s.grid.cols; c++) assert.ok(served(tileUrl(s, r, c)), tileUrl(s, r, c));
    }
  }
});

test("all six schemes hosted, one page each", () => {
  assert.deepEqual(DHOLERA_SCHEMES.map((s) => s.slug), ["tps-1", "tps-2", "tps-3", "tps-4", "tps-5", "tps-6"]);
  assert.equal(schemePath(DHOLERA_SCHEMES[1]), "/dholera-tp-scheme-map/tps-2");
  assert.equal(getScheme("tps-5")?.number, 5);
  assert.equal(getScheme("tps-7"), undefined);
});

test("TPS-4 and TPS-6 claim no stage beyond the sanctioned draft", () => {
  for (const s of DHOLERA_SCHEMES.filter((x) => x.number === 4 || x.number === 6)) {
    const text = [s.title, s.h1, s.description, s.statusDetail, ...s.legendNotes, ...s.faqs.flatMap((f) => [f.q, f.a])].join(" ");
    assert.doesNotMatch(text, /final scheme|preliminary|deduction|sub-scheme/i, s.slug);
    assert.match(s.statusDetail, /SIRAA\/0[79]\/2013\/44[02]/);
  }
});

test("a scheme's village areas add up to its total", () => {
  for (const s of DHOLERA_SCHEMES) {
    if (s.totalAreaSqKm === undefined) continue;
    const sum = s.villages.reduce((a, v) => a + (v.areaSqKm ?? 0), 0);
    assert.ok(Math.abs(sum - s.totalAreaSqKm) < 0.02, `${s.slug}: ${sum} vs ${s.totalAreaSqKm}`);
  }
  assert.equal(getScheme("tps-3")?.totalAreaSqKm, 66.6);
});

test("OP and FP plans: where the folder has them, with their files", () => {
  const kinds = (slug: string) => (getScheme(slug)?.plans ?? []).map((p) => p.kind);
  assert.deepEqual(kinds("tps-1"), ["fp"]);
  assert.deepEqual(kinds("tps-2"), []);
  assert.deepEqual(kinds("tps-3"), ["op", "fp"]);
  assert.deepEqual(kinds("tps-4"), ["fp"]);
  assert.deepEqual(kinds("tps-5"), ["op", "fp"]);
  assert.deepEqual(kinds("tps-6"), ["op", "fp"]);
  for (const s of DHOLERA_SCHEMES) {
    for (const p of s.plans ?? []) {
      assert.ok(served(p.pdf), p.pdf);
      assert.ok(served(p.map.preview.src), p.map.preview.src);
      for (const { grid, base } of tileLevels(p.map)) {
        for (let r = 0; r < grid.rows; r++) {
          for (let c = 0; c < grid.cols; c++) assert.ok(served(`${base}/${r}-${c}.webp`), `${base}/${r}-${c}.webp`);
        }
      }
    }
  }
});

test("every map says it is a draft TP scheme, by number", () => {
  for (const s of DHOLERA_SCHEMES) {
    assert.ok(s.alt.includes("Draft"), s.alt);
    assert.ok(s.alt.includes(`TP Scheme ${s.number}`), s.alt);
    assert.ok(s.h1.includes(`TP Scheme ${s.number}`), s.h1);
    assert.ok(s.status.length > 0);
    assert.ok(s.sourceUrl.startsWith("https://dholera.gujarat.gov.in/"));
  }
});

test("each page's title and description fit search result limits; 3–4 FAQs", () => {
  assert.ok(DHOLERA_TITLE.length <= 60, `${DHOLERA_TITLE.length}`);
  assert.ok(DHOLERA_DESCRIPTION.length <= 160, `${DHOLERA_DESCRIPTION.length}`);
  for (const s of DHOLERA_SCHEMES) {
    assert.ok(s.title.length <= 60, `${s.slug} title ${s.title.length}`);
    assert.ok(s.description.length <= 160, `${s.slug} description ${s.description.length}`);
    assert.ok(s.faqs.length >= 3 && s.faqs.length <= 4, `${s.slug} faqs ${s.faqs.length}`);
  }
});

test("master page has five to seven FAQs", () => {
  assert.ok(DHOLERA_FAQS.length >= 5 && DHOLERA_FAQS.length <= 7);
});

test("the status FAQ claims no current stage the sources do not establish", () => {
  const faq = DHOLERA_FAQS.find((f) => /final\?$/.test(f.q));
  assert.ok(faq, "status FAQ present");
  assert.doesNotMatch(faq.a, /not yet final/i);
  assert.match(faq.a, /check the current stage/i);
});

test("nothing is stated about TPS-1 and TPS-2 that their plans do not say", () => {
  for (const s of DHOLERA_SCHEMES.filter((x) => x.number <= 2)) {
    const text = [
      s.title, s.h1, s.description, s.statusDetail, ...s.keywords, ...s.legendNotes,
      ...s.faqs.flatMap((f) => [f.q, f.a]),
    ].join(" ");
    // No deduction figure, notification number, sub-scheme or
    // "subject to modifications" — none of those is on their plans.
    assert.doesNotMatch(text, /deduction|SIRAA|sub-scheme|\b[24]A\b|modification|activation/i, s.slug);
    assert.deepEqual(s.subSchemes, []);
  }
});

test("the master status FAQ keeps the TPS-3/5 caveats off TPS-1/2", () => {
  const faq = DHOLERA_FAQS.find((f) => /final\?$/.test(f.q))!;
  assert.doesNotMatch(faq.a, /each subject to modifications/);
  assert.match(faq.a, /your scheme or sub-scheme/);
});

test("village index lists every scheme a village falls in", () => {
  const byName = new Map(villageIndex().map((v) => [v.village, v.schemes]));
  assert.deepEqual(byName.get("Kadipur"), [1, 2]);
  assert.deepEqual(byName.get("Sodhi"), [3, 5]);
  assert.deepEqual(byName.get("Dholera"), [2, 3, 4]);
  assert.deepEqual(byName.get("Hebatpur"), [4, 5, 6]);
  assert.deepEqual(byName.get("Bhangadh"), [4, 6]);
  // The master description says "22 villages"; keep it true.
  assert.equal(byName.size, 22);
  assert.match(DHOLERA_DESCRIPTION, /22 villages/);
  const names = [...byName.keys()];
  assert.deepEqual(names, [...names].sort());
});

test("all six Dholera TP schemes are listed, each with its page", () => {
  assert.equal(DHOLERA_ALL_SCHEMES.length, 6);
  assert.deepEqual(DHOLERA_ALL_SCHEMES.filter((s) => s.slug === null).map((s) => s.number), []);
  for (const s of DHOLERA_ALL_SCHEMES) {
    assert.match(s.sourceUrl, new RegExp(`^https://dholera\\.gujarat\\.gov\\.in/dtps${s.number}/\\d+$`));
  }
});

test("every resolution level's tiles are in public/, coarsest first", () => {
  for (const s of DHOLERA_SCHEMES) {
    const levels = tileLevels(s);
    assert.deepEqual(levels.at(-1)?.grid, s.grid, s.slug);
    for (let i = 1; i < levels.length; i++) assert.ok(levels[i - 1].grid.fullWidth < levels[i].grid.fullWidth);
    for (const { grid, base } of levels) {
      for (let r = 0; r < grid.rows; r++) {
        for (let c = 0; c < grid.cols; c++) assert.ok(served(`${base}/${r}-${c}.webp`), `${base}/${r}-${c}.webp`);
      }
    }
  }
  assert.equal(tileLevels(getScheme("tps-2")!).length, 2);
});

test("TPS-2's small print gets a deeper zoom", () => {
  assert.equal(getScheme("tps-2")?.maxZoom, 40);
});

test("tileLevels: a single-image map has no tile levels", () => {
  const map = { ...DHOLERA_SCHEMES[0], tileBase: undefined, midTiles: undefined };
  assert.deepEqual(tileLevels(map), []);
});

test("the master status FAQ writes every notification number in full", () => {
  const faq = DHOLERA_FAQS.find((f) => /final\?$/.test(f.q))!;
  for (const n of ["SIRAA/06/2013/439", "SIRAA/07/2013/440", "SIRAA/08/2013/441", "SIRAA/09/2013/442"]) assert.ok(faq.a.includes(n), n);
});

test("facts-checked date is the day TPS-4 and TPS-6 were read", async () => {
  const { DHOLERA_UPDATED } = await import("../lib/seo/dholera.ts");
  assert.equal(DHOLERA_UPDATED, "2026-12-23");
});

test("zoomMapOf sends the viewer only what it draws", async () => {
  const { zoomMapOf } = await import("../lib/seo/dholera.ts");
  const keys = Object.keys(zoomMapOf(DHOLERA_SCHEMES[1])).sort();
  for (const k of keys) assert.ok(["alt", "grid", "maxZoom", "midTiles", "name", "preview", "tileBase"].includes(k), k);
  assert.ok(!("faqs" in zoomMapOf(DHOLERA_SCHEMES[1])));
});
