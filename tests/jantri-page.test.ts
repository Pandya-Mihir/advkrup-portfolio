import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("the calculator page is noindex until every owner item is confirmed", () => {
  const page = read("app/jantri-calculator/page.tsx");
  assert.match(page, /robots:\s*ALL_CONFIRMED\s*\?\s*undefined\s*:\s*\{\s*index:\s*false,\s*follow:\s*false\s*\}/);
});

// The menu link went in ahead of launch at the site owner's request; the page
// stays noindex and out of the sitemap until every owner item is confirmed.
test("the calculator page is in the menu but not the sitemap before launch", () => {
  assert.match(read("lib/nav.ts"), /\{ href: "\/jantri-calculator", label: "Jantri Calculator" \}/);
  assert.doesNotMatch(read("app/sitemap.ts"), /jantri-calculator/);
});

test("the client components never import the Dholera SEO data", () => {
  // lib/seo/dholera-villages.ts imports lib/seo/dholera.ts, which carries every
  // scheme's data: only the server page may import either.
  const files = readdirSync(new URL("../app/jantri-calculator/", import.meta.url))
    .filter((f) => f.endsWith(".tsx") && f !== "page.tsx");
  assert.ok(files.includes("location-step.tsx") && files.includes("calculator.tsx"), files.join(", "));
  for (const f of files) assert.doesNotMatch(read(`app/jantri-calculator/${f}`), /lib\/seo\/dholera/, f);
});

test("the result's Print button calls the browser's print", () => {
  assert.match(read("app/jantri-calculator/result.tsx"), /window\.print\(\)/);
});

test("the Dholera final plot is valued with the owner's defaults passed in explicitly", () => {
  // The call lives in the Dholera F.P. section; DEFAULTS must reach the call
  // itself, not only the initial value of a radio button.
  const src = read("app/jantri-calculator/dholera-fp.tsx");
  const call = /valueDholeraFP\(([\s\S]*?)\)\s*;/.exec(src);
  assert.ok(call, "valueDholeraFP is called");
  assert.match(call[1], /DEFAULTS\.dholeraLandClass/);
  assert.match(call[1], /DEFAULTS\.multiSurvey/);
});

test("the calculator renders the property, document and result steps", () => {
  const calc = read("app/jantri-calculator/calculator.tsx");
  for (const c of ["PropertyStep", "DocumentStep", "Result"]) assert.match(calc, new RegExp(`<${c}\\b`), c);
});

test("R35: the jantri data files are cached for a day, the CSP is unchanged", async () => {
  const { default: config } = await import("../next.config.ts");
  const rules = await config.headers!();
  const jantri = rules.find((r) => r.source === "/jantri/:path*");
  assert.ok(jantri, "a /jantri/:path* header rule");
  assert.deepEqual(jantri.headers, [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }]);
  const csp = rules.find((r) => r.headers.some((h) => h.key === "Content-Security-Policy"));
  assert.equal(csp?.source, "/((?!studio).*)");
  assert.match(csp!.headers.find((h) => h.key === "Content-Security-Policy")!.value, /default-src 'self'/);
});
