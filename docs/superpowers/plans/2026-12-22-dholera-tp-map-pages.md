# Dholera TP Scheme Map Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add DTPS-1 and DTPS-2, give each of the four hosted schemes its own page under `/dholera-tp-scheme-map/<slug>`, and turn `/dholera-tp-scheme-map` into the master page.

**Architecture:** Scheme records in `lib/seo/dholera.ts` grow per-page SEO fields and FAQs; one static-param route renders the four detail pages; the master page renders all four viewers plus an overview and a village index derived from the records. The render script gains per-scheme rotation, width and share images. The viewer takes a per-scheme max zoom.

**Tech Stack:** as in `docs/superpowers/plans/2026-12-21-dholera-tp-map.md` (Next 16.2 — read `node_modules/next/dist/docs/` for `generateStaticParams` / `generateMetadata` / `dynamicParams` before Task 5).

**Spec:** `docs/superpowers/specs/2026-12-22-dholera-tp-map-pages-design.md` (extends `docs/superpowers/specs/2026-12-21-dholera-tp-map-design.md`)

## Global Constraints

- Everything in the 2026-12-21 plan's Global Constraints still holds (no new deps, CSP unchanged, static prerender, status label next to every map, DSIRDA credit + disclaimer, metadata pattern with full openGraph/twitter, copy gate: no push/deploy before owner approval, facts only from the specs).
- Not stated for TPS-1/2: deduction %, notification numbers, sub-schemes.
- Detail titles ≤ 60 chars, descriptions ≤ 160 chars, 3–4 FAQs each.
- Shared explainer sections (reading the map, OP vs FP, before you buy) appear on the master only; detail pages link to `/dholera-tp-scheme-map#legend-title`, `#opfp-title`, `#buy-title`.

## Review Focus

1. **DTPS-2 at max zoom on a phone** — plot numbers legible and ≤ 4 tiles mounted. Owner: Task 1 (`visibleTiles` test at k = 27 on the 18000 grid) and Task 7 (screenshot).
2. **Unknown scheme slug** (`/dholera-tp-scheme-map/tps-4`, `/tps-9`) — 404, not a crash or empty page. Owner: Task 5 (curl status).
3. **Master page on a phone with four viewers** — still 0 tile requests at load and only the first preview eager. Owner: Task 7.
4. **Village index correctness** — a village in two schemes lists both (Kadipur → TPS-1, TPS-2; Sodhi → TPS-3, TPS-5). Owner: Task 3 test.
5. **Old URL** `/dholera-tp-scheme-map` keeps working and keeps its canonical. Owner: Task 7 (curl).

---

### Task 1: Per-scheme max zoom

**Files:** Modify `lib/tp-map/tiles.ts`, `components/ui/tp-map-viewer.tsx`, `tests/tp-map-tiles.test.ts`

**Interfaces:**
- Produces: `maxZoomFor(grid: TileGrid): number` = `Math.max(MAX_ZOOM, Math.round(MAX_ZOOM * grid.fullWidth / 8000))` (8000 → 12, 18000 → 27).
- Viewer uses `maxZoomFor(scheme.grid)` in `scaleExtent` instead of `MAX_ZOOM`.

- [ ] Step 1: failing tests — `maxZoomFor({...8000 grid})` → 12; `maxZoomFor({ fullWidth: 18000, fullHeight: 12726, tileSize: 2000, cols: 9, rows: 7 })` → 27; phone (360×254, displayWidth 360) at k = 27 on that grid, swept over x/y → `visibleTiles(...).length <= 4`.
- [ ] Step 2: `npm test` → FAIL (no export).
- [ ] Step 3: implement; wire viewer.
- [ ] Step 4: `npm test` → PASS; `npx tsc --noEmit` clean.
- [ ] Step 5: commit "Dholera map: per-scheme max zoom".

### Task 2: Render script — rotation, width, share images; render DTPS-1 and DTPS-2

**Files:** Modify `scripts/render-tp-maps/build.mjs`, `scripts/render-tp-maps/README.md`; generated `public/maps/dholera/…`

**Interfaces:**
- `SCHEMES` entries: `{ n, pdf, scale, rotate, fullWidth, shareCrop: { left, top, width, height } }` — n 1: `OP-FP-Plan-DTPS-1.pdf`, scale 10, rotate −90, fullWidth 8000; n 2: `OP-FP-Plan-DTPS-2.pdf`, scale 16, rotate −90, fullWidth 18000; n 3/5: unchanged (scale 5, rotate 0, 8000).
- Share image per scheme: `dholera-tp-scheme-N-share.jpg`, band text "Dholera TP Scheme N Map (Draft)" + "advkrupalsavjani.in". Crop chosen on a dense plot area of each render, not over the legend.
- Prints the JSON line per scheme as before.

- [ ] Step 1: edit script; run `node scripts/render-tp-maps/build.mjs` → JSON for 1, 2, 3, 5 (2: `fullWidth 18000`, `cols 9`).
- [ ] Step 2: view a centre tile of 1 and 2 and each share image with the Read tool — map upright, legend readable, plot numbers legible on tiles; `du -sh public/maps/dholera` (expect ≤ 25 MB).
- [ ] Step 3: commit "Dholera map: render DTPS-1 and DTPS-2, per-scheme share images".

### Task 3: Scheme data for four pages

**Files:** Modify `lib/seo/dholera.ts`, `tests/dholera-data.test.ts`

**Interfaces (added to `TpScheme`):** `slug: string` ("tps-1" … ; equals `id`), `title`, `h1`, `description`, `keywords: string[]`, `share: string`, `maxZoom` not stored (derived), `legendNotes: string[]`, `faqs: SiteFaq[]`, `sanctioned: string` (human date).
- `DHOLERA_SCHEMES` ordered 1, 2, 3, 5. TPS-1/2 values from the spec's "New facts"; status `"Draft (sanctioned)"`; statusDetail "Draft sanctioned by the Apex Authority (GIDB) on 03-10-2012 under s.48(2), GTP&UD Act 1976 and s.17(2), GSIR Act 2009." `subSchemes: []`.
- `schemePath(s: TpScheme): string` → `` `${DHOLERA_PATH}/${s.slug}` ``; `getScheme(slug: string): TpScheme | undefined`.
- `DHOLERA_ALL_SCHEMES: { number: number; sourceUrl: string; slug: string | null }[]` — 1–6, official URLs `/dtps1/16`, `/dtps2/17`, `/dtps3/18`, `/dtps4/19`, `/dtps5/20`, `/dtps6/21` on `https://dholera.gujarat.gov.in`; slug null for 4 and 6.
- `villageIndex(): { village: string; schemes: number[] }[]` — every village across hosted schemes, alphabetical, scheme numbers ascending. Normalise spellings to one form: "Bavaliyari", "Rahatalav".
- Master-level: `DHOLERA_TITLE = "Dholera TP Scheme Maps — TPS 1, 2, 3 & 5 (OP/FP)"`, description and keywords updated to cover all four; `DHOLERA_FAQS` first answer covers the four schemes' villages, status answer covers both sanction dates.

- [ ] Step 1: failing tests — assets exist for all four (existing test now iterates four); slugs `["tps-1","tps-2","tps-3","tps-5"]`; each `title.length <= 60`, `description.length <= 160`, `faqs.length` 3–4, `h1` includes `TP Scheme ${n}`; `villageIndex()` has Kadipur → [1,2], Sodhi → [3,5], Dholera → [2,3], Hebatpur → [5]; `DHOLERA_ALL_SCHEMES.length === 6` and slug null for 4 and 6; no TPS-1/2 text (`statusDetail`, FAQs) matches `/deduction|SIRAA/`.
- [ ] Step 2: `npm test` → FAIL. Step 3: implement. Step 4: `npm test` PASS, tsc clean.
- [ ] Step 5: commit "Dholera map: data for TPS-1, TPS-2 and per-scheme pages".

### Task 4: Master page

**Files:** Modify `app/dholera-tp-scheme-map/page.tsx`

- Hero H1 sub-line "Dholera TP Scheme Maps — Draft TPS 1, 2, 3 and 5 (DSIRDA)"; anchor links to the four sections.
- Per scheme section: status, statusDetail, viewer (`priority` only for the first), villages (names only), "Full details →" `schemePath(s)`, PDF link.
- New section "All Dholera TP schemes" (`id="all-schemes"`): six rows from `DHOLERA_ALL_SCHEMES` — hosted rows link to our page and the official page; 4 and 6 link to the official page only, text "Plan not hosted here".
- New section "Find your village" (`id="villages"`): `villageIndex()` as a table, each scheme number linking to its page.
- Shared sections unchanged; LEGEND row for D-N reads "Public purpose plots (on TPS-1: allotted to DSIRDA)". Grey bands added to the roads row ("Orange or grey bands").
- JSON-LD: add `ItemList` of the four detail pages (helper `itemListSchema(path, items: {name, path}[])` in `lib/seo/schema.ts`); ImageObject per scheme.
- [ ] Step 1: implement; `npx tsc --noEmit`, eslint on the file — clean.
- [ ] Step 2: build; `curl` master HTML: 4 `…-map.webp` previews, `"@type":"ItemList"`, `/dholera-tp-scheme-map/tps-2` link, "Kadipur" row, `dtps4/19` link.
- [ ] Step 3: commit "Dholera map: master page with four maps, scheme overview and village index".

### Task 5: Detail pages

**Files:** Create `app/dholera-tp-scheme-map/[scheme]/page.tsx`

- `dynamicParams = false`; `generateStaticParams` from `DHOLERA_SCHEMES` slugs; `generateMetadata` from the record (canonical `schemePath`, OG/Twitter with `s.share`).
- Sections: breadcrumb (Home › Dholera TP Scheme Maps › TPS-N) + hero (eyebrow, display "TP Scheme N," / "Dholera.", H1 `s.h1`, lede built from villages + total area + sanction date); status + viewer (priority) + PDF + official link; villages table (name, area sq km where known, share of total where computable); "What this plan shows" from `legendNotes`; links to master explainers; FAQ (`s.faqs`); "Other Dholera TP schemes" links (siblings); CTA band; disclaimer (same text as master).
- JSON-LD: WebPage, Breadcrumb, FAQPage, ImageObject.
- [ ] Step 1: implement; tsc + eslint clean.
- [ ] Step 2: build; for each slug `curl -s -o /dev/null -w "%{http_code}"` → 200; `/dholera-tp-scheme-map/tps-4` and `/tps-9` → 404; each page HTML has its own `<title>`, canonical, FAQPage, `Draft (sanctioned)`.
- [ ] Step 3: commit "Dholera map: one page per TP scheme".

### Task 6: Wiring

**Files:** Modify `app/sitemap.ts` (master + four, each with its preview as `images`), `lib/seo/llms.ts` (key-pages line per scheme page; full text per scheme), `app/areas/page.tsx` (Dholera block lists the four scheme links under the master link), `lib/seo/site.ts` (`CONTENT_UPDATED = "2026-12-22"`), `lib/seo/dholera.ts` (`DHOLERA_UPDATED = "2026-12-22"`).
- [ ] Step 1: edit. Step 2: build; sitemap has 5 dholera URLs with `<image:loc>`; llms.txt lists 5; `/areas` links all four.
- [ ] Step 3: commit "Dholera map: sitemap, llms and areas links for scheme pages".

### Task 7: Verification

- [ ] Step 1: `rm -rf .next && npm test && npm run build` — pass; lint count unchanged from main (18).
- [ ] Step 2: headless Chrome (terms pre-accepted, `scratchpad/e2e/` scripts): master on phone — 0 console errors, 0 tile requests at load; `/tps-2` on phone — zoom to max via button ×5, screenshot shows legible numbers, ≤ 4 tile `<img>`; retina desktop on master — 0 tiles at load; old `/dholera-tp-scheme-map` 200 with canonical unchanged.
- [ ] Step 3: final whole-branch review (fresh reviewer), fix Critical/Important with RED→GREEN.
