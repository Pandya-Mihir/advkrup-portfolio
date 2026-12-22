import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  ACT_DESCRIPTION,
  ACT_TITLE,
  DHOLERA_DOCS,
  DOC_GROUPS,
  DOCS_DESCRIPTION,
  DOCS_TITLE,
  DP_DESCRIPTION,
  DP_TITLE,
  GDCR_DESCRIPTION,
  GDCR_TITLE,
  LAND_USE_ZONES,
  SIR_TOTAL_SQ_KM,
  SIR_VILLAGE_AREAS,
} from "../lib/seo/dholera-docs.ts";

test("every document's PDF is in public/", () => {
  for (const d of DHOLERA_DOCS) assert.ok(existsSync(`public${d.file}`), d.file);
});

test("every related link points at a page that exists", () => {
  for (const d of DHOLERA_DOCS) {
    if (!d.related) continue;
    const href = d.related.href;
    const ok =
      /^\/dholera-tp-scheme-map\/tps-[1-6]$/.test(href) ||
      ["/dholera-village-maps", "/dholera-development-plan", "/dholera-gdcr", "/gujarat-sir-act-2009"].includes(href);
    assert.ok(ok, href);
  }
});

test("ids are unique and every document sits in a known group", () => {
  assert.equal(new Set(DHOLERA_DOCS.map((d) => d.id)).size, DHOLERA_DOCS.length);
  const groups = new Set(DOC_GROUPS.map((g) => g.id));
  for (const d of DHOLERA_DOCS) assert.ok(groups.has(d.group), d.id);
});

test("the 22 declared villages add up to the declared 879.3377 sq km", () => {
  assert.equal(Object.keys(SIR_VILLAGE_AREAS).length, 22);
  const sum = Object.values(SIR_VILLAGE_AREAS).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - SIR_TOTAL_SQ_KM) < 0.001, `sum ${sum}`);
});

test("page titles and descriptions fit search snippets", () => {
  for (const t of [DOCS_TITLE, DP_TITLE, GDCR_TITLE, ACT_TITLE]) assert.ok(t.length <= 60, t);
  for (const d of [DOCS_DESCRIPTION, DP_DESCRIPTION, GDCR_DESCRIPTION, ACT_DESCRIPTION]) assert.ok(d.length <= 160, d);
});

test("no document is described as a final or preliminary TP scheme", () => {
  for (const d of DHOLERA_DOCS) assert.doesNotMatch(`${d.title} ${d.summary}`, /final scheme|preliminary/i, d.id);
});

test("the land-use legend has its 15 zones", () => {
  assert.equal(LAND_USE_ZONES.length, 15);
});

test("chapter 10 regulates 14 zones; the coastal regulation zone is chapter 26", async () => {
  const { CHAPTER_10_ZONES } = await import("../lib/seo/dholera-docs.ts");
  assert.equal(CHAPTER_10_ZONES.length, 14);
  assert.ok(!CHAPTER_10_ZONES.includes("Coastal Regulation Zone"));
});

test("document copy says only what the scans say", async () => {
  const { GDCR_FAQS } = await import("../lib/seo/dholera-docs.ts");
  const text = DHOLERA_DOCS.map((d) => `${d.title} ${d.summary}`).join(" ");
  assert.doesNotMatch(text, /prepared, published and submitted/);
  assert.doesNotMatch(text, /start of TP Scheme 5/);
  assert.doesNotMatch(DHOLERA_DOCS.find((d) => d.id === "tp-1-2-sanction-1")!.title, /Schemes 1 and 2/);
  assert.match(DHOLERA_DOCS.find((d) => d.id === "airport-land")!.summary, /new, impartible and restricted tenure/);
  assert.doesNotMatch(GDCR_FAQS.map((f) => f.a).join(" "), /also issued the regulations in English/);
});
