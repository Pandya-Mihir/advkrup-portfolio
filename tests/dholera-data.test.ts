import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  DHOLERA_DESCRIPTION,
  DHOLERA_FAQS,
  DHOLERA_SCHEMES,
  DHOLERA_TITLE,
  tileUrl,
} from "../lib/seo/dholera.ts";

const served = (path: string) => existsSync(`public${path}`);

test("every scheme's preview, PDF and tiles are in public/", () => {
  for (const s of DHOLERA_SCHEMES) {
    assert.ok(served(s.preview.src), s.preview.src);
    assert.ok(served(s.pdf), s.pdf);
    for (let r = 0; r < s.grid.rows; r++) {
      for (let c = 0; c < s.grid.cols; c++) assert.ok(served(tileUrl(s, r, c)), tileUrl(s, r, c));
    }
  }
});

test("every map says it is a draft TP scheme, by number", () => {
  for (const s of DHOLERA_SCHEMES) {
    assert.ok(s.alt.includes("Draft"), s.alt);
    assert.ok(s.alt.includes(`TP Scheme ${s.number}`), s.alt);
    assert.ok(s.status.length > 0);
    assert.ok(s.sourceUrl.startsWith("https://dholera.gujarat.gov.in/"));
  }
});

test("title and description fit search result limits", () => {
  assert.ok(DHOLERA_TITLE.length <= 60, `${DHOLERA_TITLE.length}`);
  assert.ok(DHOLERA_DESCRIPTION.length <= 160, `${DHOLERA_DESCRIPTION.length}`);
});

test("five to seven FAQs", () => {
  assert.ok(DHOLERA_FAQS.length >= 5 && DHOLERA_FAQS.length <= 7);
});

test("the status FAQ claims no current stage the sources do not establish", () => {
  const faq = DHOLERA_FAQS.find((f) => /final\?$/.test(f.q));
  assert.ok(faq, "status FAQ present");
  assert.doesNotMatch(faq.a, /not yet final/i);
  assert.match(faq.a, /check the current stage/i);
});
