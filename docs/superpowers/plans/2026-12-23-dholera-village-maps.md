# Dholera Village Maps Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish the 16 Government of Gujarat village survey maps as 16 village pages plus a master page, cross-linked with the TP scheme pages.

**Architecture:**
- Village records live in `lib/seo/dholera-villages.ts`.
- One static-param route renders the 16 pages; a master page lists them.
- `TpMapViewer` takes a narrower `ZoomMap` type, so a single-image map with no tiles can use it.
- A sharp script writes the assets.

**Tech Stack:** Next 16.2 (App Router), React 19, Tailwind 4, d3-zoom, sharp, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-23-dholera-village-maps-design.md`

## Global Constraints

- Every constraint in the 2026-12-22 plan still holds:
  - no new dependencies
  - CSP unchanged
  - static prerender
  - metadata written out in full, with openGraph and twitter
  - copy gate: nothing is pushed or deployed before the owner approves
- Facts come only from the spec table and from `villageIndex()`. Index-map neighbours come from the 2026-12-23 extraction, with unclear and clipped labels dropped.
- Titles are 60 characters or fewer, descriptions 160 or fewer, and each village has exactly 3 FAQs.
- The credit is the Government of Gujarat, and no third-party site is named.

## Review Focus

1. **A tile-less map at any zoom.** The viewer never requests a tile and never crashes when `pickLevel` gets an empty level list. Owner: Task 1 test.
2. **An unknown village slug** (`/dholera-village-maps/zankhi`). It returns 404. Owner: Task 6 curl.
3. **Villages in no hosted TP scheme** (Bhangadh, Mahadevpura, Mingalpur). The page says the hosted plans do not cover them and names no scheme. Owner: Task 3 test.
4. **Neighbour links.** A neighbour links to a village page only when that page exists; every other neighbour is plain text. Owner: Task 3 test (`neighbourSlug`).
5. **The master page on a phone with 16 thumbnails.** The thumbnails are lazy and small (480 px WebP), and the page has no console errors. Owner: Task 6.

---

### Task 1: Viewer accepts a tile-less map

**Files:**
- Modify `lib/seo/dholera.ts` (add the `ZoomMap` type and update `tileLevels`)
- Modify `lib/tp-map/tiles.ts` (`pickLevel` handles an empty list)
- Modify `components/ui/tp-map-viewer.tsx` (the prop becomes `map: ZoomMap`)
- Update the callers in the two TP pages and the tests

**Interfaces:**
- `ZoomMap = { name; alt; preview; grid; tileBase?; midTiles?; maxZoom? }`. `TpScheme` already satisfies it.
- `tileLevels(map: ZoomMap)` returns `[]` when there is no `tileBase`.
- `pickLevel([], …)` returns `null`.

- [ ] Write the failing tests:
  - `pickLevel([], 6, 360, 3, 1587) === null`
  - `tileLevels({…no tileBase}).length === 0`
- [ ] Run them and see them fail. Implement. Run them and see them pass; `tsc` is clean.
- [ ] Commit.

### Task 2: Village assets

**Files:**
- Create `scripts/render-tp-maps/build-villages.mjs`
- Update `scripts/render-tp-maps/README.md`

For each village the script writes to `public/maps/dholera/villages/`:
- `dholera-<slug>-village-map.webp`, 1587 px, quality 85
- `dholera-<slug>-village-map-thumb.webp`, 480 px
- `dholera-<slug>-village-map.jpg`, a copy of the original, for download
- `dholera-<slug>-village-map-share.jpg`, 1200×630: a parcel-area crop scaled to 1200×504, plus a band reading "<Name> Village Map — Dholera SIR" and "advkrupalsavjani.in"

It also writes `dholera-village-maps-share.jpg` from the Dholera crop.

- [ ] Run the script. View two share images and one thumbnail. Check the size with `du -sh`; expect 15 MB or less.
- [ ] Commit.

### Task 3: Village data

**Files:**
- Create `lib/seo/dholera-villages.ts`
- Create `tests/dholera-villages.test.ts`

**Interfaces:**
- `DholeraVillage = { slug; name; altNames: string[]; gujarati; taluka; district; neighbours: string[]; image: ZoomMap; download; share; thumb }`
- `VILLAGES_PATH = "/dholera-village-maps"`
- `DHOLERA_VILLAGES` holds 16 records, alphabetical.
- `villagePath(v)`, `getVillage(slug)`
- `villageSchemes(v): { scheme: TpScheme; areaSqKm?: number }[]`, built by matching `v.name` against the scheme records
- `neighbourSlug(name): string | null`
- `villageTitle(v)`, `villageDescription(v)`, `villageFaqs(v): SiteFaq[]` (3 each)
- Master constants: `VILLAGES_TITLE`, `VILLAGES_DESCRIPTION`, `VILLAGES_KEYWORDS`, `VILLAGES_FAQS`, `VILLAGES_SHARE`, `VILLAGES_UPDATED`

- [ ] Write the failing tests:
  - all assets exist
  - there are 16 slugs, as in the spec
  - titles are 60 characters or fewer and descriptions 160 or fewer
  - every village has 3 FAQs
  - Hebatpur's taluka is Barwala and the other 15 are Dhandhuka
  - `villageSchemes` gives ambli → [1] with 35.18 sq km, kadipur → [1, 2] and bhangadh → []
  - the FAQs for the three uncovered villages match no `/TP Scheme \d/` claim of coverage
  - `neighbourSlug("Rahtalav") === null` and `neighbourSlug("Khun") === "khun"`
  - every altName appears in the village's title or keywords
- [ ] Run them and see them fail. Implement. Run them and see them pass.
- [ ] Commit.

### Task 4: Pages

**Files:**
- Create `app/dholera-village-maps/page.tsx`
- Create `app/dholera-village-maps/[village]/page.tsx`
- Create `app/dholera-village-maps/disclaimer.tsx`

The sections follow the spec and copy the structure and classes of the TP pages. JSON-LD: WebPage, Breadcrumb, FAQPage and ImageObject; the master page adds ItemList.

- [ ] `tsc` and eslint are clean. Commit.

### Task 5: Cross-links and wiring

Update these files:
- `app/dholera-tp-scheme-map/page.tsx`: the village index links to the village maps.
- `app/dholera-tp-scheme-map/[scheme]/page.tsx`: village names link to their village pages.
- `app/page.tsx`: the home Dholera section links to the village maps.
- `components/ui/footer.tsx`
- `app/areas/page.tsx`
- `app/sitemap.ts`: 17 URLs, each with images.
- `lib/seo/llms.ts`
- `lib/seo/site.ts`: set `CONTENT_UPDATED`.

- [ ] Commit.

### Task 6: Verification

- [ ] `rm -rf .next && npm test && npm run build`; the lint count is still 18.
- [ ] Every village returns 200, and `/zankhi` returns 404.
- [ ] Headless Chrome, phone and desktop:
  - master: 0 console errors
  - a village page: zoom to 6× with Ctrl + wheel
  - screenshot: survey numbers readable on Khun
- [ ] Fresh-reviewer final review. Fix Critical and Important findings test-first (RED→GREEN).
