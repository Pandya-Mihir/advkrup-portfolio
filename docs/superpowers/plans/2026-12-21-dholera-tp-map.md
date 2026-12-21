# Dholera TP Scheme Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `/dholera-tp-scheme-map`, a statically prerendered page that shows the DSIRDA TPS-3 and TPS-5 maps in a zoomable viewer with written content, FAQ, schema and internal links, so the site ranks for "dholera map" queries and converts visitors to enquiries.

**Architecture:** A one-off macOS script renders each PDF (white background, 5×) and writes a 1600 px WebP preview, an 8000 px-wide tile grid, a share image and a renamed PDF copy into `public/maps/dholera/`; these are committed. Scheme data lives in `lib/seo/dholera.ts`. A client viewer (`d3-zoom`) shows the preview and mounts only the visible detail tiles once zoomed past the preview's sharpness. The page is a static route that reuses the site's existing components and SEO helpers.

**Tech Stack:** Next 16.2 (App Router, breaking changes: read `node_modules/next/dist/docs/` before route/metadata/sitemap code), React 19, Tailwind 4, `d3` (declared dep; use `d3-zoom` + `d3-selection` through it), `sharp` (transitive, script only), Swift/CoreGraphics (macOS, script only), `node --test` (Node 26 native TS).

**Spec:** `docs/superpowers/specs/2026-12-21-dholera-tp-map-design.md`

## Global Constraints

- No new npm dependencies. CSP in `next.config.ts` unchanged.
- Page must be statically prerendered (Cloudflare cache). No `dynamic` APIs on the route.
- Every map is shown with its status label next to it ("Draft TP Scheme 3 — sanctioned 24-10-2013", "Draft TP Scheme 5 — sanctioned 24-10-2013", each with "subject to modifications in the notification"); never the map without the label.
- Credit "Dholera Special Investment Regional Development Authority (DSIRDA), Gandhinagar" and link the official source page. No DSIRDA logo/branding; nothing implying the page is official.
- Disclaimer on the page: reproduced from DSIRDA public documents for reference; not an official copy; not to scale and not for measurement (the maps' own note); drafts can change; verify with DSIRDA and the revenue record.
- Metadata pattern from `app/areas/page.tsx`: `title: { absolute }`, full `openGraph` and `twitter` objects (they replace the layout's, not merge).
- Copy is a blocking gate: commit locally, do not deploy/push until the owner approves the copy.
- Dev server serves stale SSR: `rm -rf .next` before verifying; verify in headless Chrome, not only `next build`.
- Write facts only from the "Sourced facts" section of Task 5; anything else is left out, not guessed.

## Review Focus

1. **Page scroll on a phone over an unzoomed map** — a one-finger vertical swipe must scroll the page, not get trapped. Owner: Task 4 (manual headless-Chrome touch check + `touch-action` assertion in the DOM).
2. **Desktop mouse wheel over the map** — plain wheel scrolls the page; only ctrl/⌘+wheel (trackpad pinch) zooms. Owner: Task 4 (`wheelFilter` unit test).
3. **Zoomed to the edge** — panning stops at the map bounds; no blank void beyond the image. Owner: Task 1 (`clampTransform` test) and Task 4.
4. **Mobile Safari memory** — at maximum zoom only the tiles in view are mounted (never all 12 at once at k = max on a phone viewport). Owner: Task 1 (`visibleTiles` test at max zoom) and Task 4.
5. **No JS / crawler view** — the preview `<img>` with real `src`, `alt`, `width`, `height` is in the server HTML, and the legend and status are text. Owner: Task 5 (curl the built page and grep).

---

### Task 1: Tile and zoom math (pure, tested)

**Files:**
- Create: `lib/tp-map/tiles.ts`
- Create: `tests/tp-map-tiles.test.ts`
- Modify: `package.json` (add `"test": "node --test tests/"`)
- Modify: `tsconfig.json` (add `"allowImportingTsExtensions": true` so tests can import `../lib/tp-map/tiles.ts`)

**Interfaces:**
- Produces (all exported from `lib/tp-map/tiles.ts`, no imports):
  - `type TileGrid = { fullWidth: number; fullHeight: number; tileSize: number; cols: number; rows: number }`
  - `type View = { x: number; y: number; k: number; viewportWidth: number; viewportHeight: number; displayWidth: number }` — `displayWidth` is the CSS width the map is drawn at when k = 1 (container width); display height = `displayWidth * fullHeight / fullWidth`.
  - `visibleTiles(view: View, grid: TileGrid): { row: number; col: number }[]` — tiles whose source rect intersects the viewport, row-major order.
  - `shouldLoadDetail(k: number, displayWidth: number, dpr: number, previewWidth: number): boolean` — true when `k * displayWidth * dpr > previewWidth * 1.25`.
  - `clampTransform(view: View): { x: number; y: number; k: number }` — keeps the scaled map covering the viewport (x in `[viewportWidth - displayWidth*k, 0]`, same for y with display height; if the scaled map is smaller than the viewport on an axis, centre it).
  - `MAX_ZOOM = 12`

- [ ] **Step 1: Write failing tests** in `tests/tp-map-tiles.test.ts` (`node:test`, `node:assert/strict`), with `grid = { fullWidth: 8000, fullHeight: 5651, tileSize: 2000, cols: 4, rows: 3 }`:
  - `visibleTiles` at `{x:0,y:0,k:1,viewportWidth:1000,viewportHeight:707,displayWidth:1000}` returns all 12 tiles.
  - at `k:8`, `x:0,y:0`, viewport 1000×707 → only `{row:0,col:0}`.
  - at `k:8`, `x:-4000,y:-2000` → exactly `[{row:1,col:1},{row:1,col:2}]` (source x 4000–5000, y 2000–2707).
  - phone at max zoom: `viewportWidth:360, viewportHeight:254, displayWidth:360, k:MAX_ZOOM`, any x/y within bounds → length ≤ 4.
  - `shouldLoadDetail(1, 1000, 2, 1600)` → true; `shouldLoadDetail(1, 600, 1, 1600)` → false; `shouldLoadDetail(4, 600, 1, 1600)` → true.
  - `clampTransform` with `k:2, x:+50` → x 0; with `x:-5000` (displayWidth 1000, viewport 1000) → x -1000; with `k:1` on a viewport taller than the map → y centres.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the four exports in `lib/tp-map/tiles.ts`.
- [ ] **Step 4: Run** `npm test` — Expected: all pass. Run `npx tsc --noEmit` — Expected: no errors.
- [ ] **Step 5: Commit** `git add lib/tp-map tests package.json tsconfig.json && git commit -m "Dholera map: tile and zoom math"`

---

### Task 2: Render script and committed assets

**Files:**
- Create: `scripts/render-tp-maps/render-pdf.swift` (CoreGraphics: args `<in.pdf> <out.png> <scale>`; fill white; draw page 1 mediaBox; print `width height`). The measurement version is at `/private/tmp/claude-501/-Users-thousandsunny-WorkSpace-Project-Website-KrupalPortFolio/af97d4de-ce59-4b11-a671-75852c358200/scratchpad/render.swift` — copy it.
- Create: `scripts/render-tp-maps/build.mjs` (sharp, `limitInputPixels: false`)
- Create: `scripts/render-tp-maps/README.md` (macOS-only manual step; command; what it writes; "the site build never runs this")
- Create (generated, committed): `public/maps/dholera/…`

**Interfaces:**
- Produces, per scheme number N ∈ {3, 5}:
  - `public/maps/dholera/dholera-tp-scheme-N-map.webp` — 1600 px wide, WebP q75.
  - `public/maps/dholera/dholera-tp-scheme-N-map-tiles/R-C.webp` — from the 5× render resized to 8000 px wide, cut into 2000 px tiles (edge tiles smaller), WebP q70; R = row, C = col, 0-based.
  - `public/maps/dholera/dholera-draft-tp-scheme-N-op-fp-map.pdf` — byte copy of the source PDF.
  - `public/maps/dholera/dholera-tp-scheme-N-share.jpg` (N = 3 only): 1200×630 crop of a dense plot area of the 8000 px render with a bottom band: "Dholera TP Scheme Map — TPS-3 & TPS-5 (Draft)" and "advkrupalsavjani.in", composited as SVG text; JPEG q80.
  - stdout JSON per scheme: `{ scheme, fullWidth, fullHeight, cols, rows, previewWidth, previewHeight }` — Task 3 copies these numbers.
- Sources: `reference/dholera-map/DSIRDA_Draft_TPS-3_Plan3_OP_FP.pdf`, `reference/dholera-map/DSIRDA_Draft_TPS-5_Plan3_OP_FP.pdf`.

- [ ] **Step 1:** Write the three script files. Run: `node scripts/render-tp-maps/build.mjs` — Expected: JSON for schemes 3 and 5 with `fullWidth: 8000`, `cols: 4`, `rows: 3`.
- [ ] **Step 2: Verify output:** `du -sh public/maps/dholera` — Expected: ≤ 12 MB. Open one centre tile and the preview with the Read tool — Expected: white background, legend text visible, plot numbers legible on the tile.
- [ ] **Step 3: Commit** `git add scripts/render-tp-maps public/maps/dholera && git commit -m "Dholera map: render script and map assets"`

---

### Task 3: Scheme data

**Files:**
- Create: `lib/seo/dholera.ts` (no `@/` imports except `import type { SiteFaq } from "./faqs"` and `import type { TileGrid } from "../tp-map/tiles"`, so tests can import it)
- Create: `tests/dholera-data.test.ts`

**Interfaces:**
- Consumes: `TileGrid` (Task 1); numbers from Task 2's JSON.
- Produces:
  - `type TpScheme = { id: "tps-3" | "tps-5" | string; number: number; name: string; status: string; statusDetail: string; subSchemes: string[]; villages: { name: string; areaSqKm?: number }[]; totalAreaSqKm?: number; plan: string; preview: { src: string; width: number; height: number }; grid: TileGrid; tileBase: string; pdf: string; alt: string; caption: string }`
  - `tileUrl(scheme: TpScheme, row: number, col: number): string` → `` `${scheme.tileBase}/${row}-${col}.webp` ``
  - `DHOLERA_SCHEMES: TpScheme[]` — TPS-3 then TPS-5, values from spec "Title-block facts".
    - TPS-3: status `"Draft (sanctioned)"`, statusDetail `"Draft sanctioned by the Apex Authority (GIDB) on 24-10-2013, notification no. SIRAA/06/2013/439, subject to the modifications in its Schedule. The plan shown is the OP/FP plan as submitted under s.48(1)."`, subSchemes `["3A","3B","3C-1","3C-2"]`, villages Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi, Dholera (no areas).
    - TPS-5: status `"Draft (sanctioned)"`, statusDetail `"Draft sanctioned by the Apex Authority (GIDB) on 24-10-2013, notification no. SIRAA/08/2013/441, subject to the modifications in its Schedule."`, subSchemes `["5A","5B","5C-1","5C-2"]`, villages with areas Panchi 4.53, Bavaliyari 12.54, Sodhi 5.88, Sangasar 10.29, Hebatpur 41.51; total 74.75.
    - `alt`: e.g. `"Dholera Draft TP Scheme 3 map (DSIRDA) — original plot and final plot plan covering Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi and Dholera"`; must contain "Dholera", "TP Scheme N" and "Draft".
  - `DHOLERA_PATH = "/dholera-tp-scheme-map"`, `DHOLERA_TITLE` (absolute title, ≤ 60 chars, e.g. `"Dholera TP Scheme Map — TPS-3 & TPS-5 (Draft)"`), `DHOLERA_DESCRIPTION` (≤ 160 chars), `DHOLERA_KEYWORDS` (spec list), `DHOLERA_SOURCES = { tps3: "https://dholera.gujarat.gov.in/dtps3/18", tps5: "https://dholera.gujarat.gov.in/dtps5/20" }` (also add `sourceUrl` to each `TpScheme`), `DHOLERA_UPDATED = "2026-12-21"`.
  - `DHOLERA_FAQS: SiteFaq[]` — 5–7 entries, written in Task 5 Step 1; Task 3 adds the export with the final entries in place.

- [ ] **Step 1: Write failing tests** in `tests/dholera-data.test.ts`:
  - every scheme: `existsSync("public" + preview.src)`, `existsSync("public" + pdf)`, and every `tileUrl(s, r, c)` for `r < grid.rows, c < grid.cols` exists under `public`.
  - every scheme: `alt` includes `"Draft"` and `` `TP Scheme ${number}` ``; `status` non-empty.
  - `DHOLERA_TITLE.length <= 60`, `DHOLERA_DESCRIPTION.length <= 160`.
  - `DHOLERA_FAQS.length` between 5 and 7.
- [ ] **Step 2: Run** `npm test` — Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `lib/seo/dholera.ts`.
- [ ] **Step 4: Run** `npm test` — Expected: pass. `npx tsc --noEmit` — clean.
- [ ] **Step 5: Commit** `git commit -m "Dholera map: scheme data"`

(Task 3 and Task 5 Step 1 can be done together: the FAQ text is copy.)

---

### Task 4: Map viewer component

**Files:**
- Create: `components/ui/tp-map-viewer.tsx` (`"use client"`)
- Modify: `lib/tp-map/tiles.ts` (add `wheelFilter`) and `tests/tp-map-tiles.test.ts`

**Interfaces:**
- Consumes: `TpScheme`, `tileUrl` (Task 3); `visibleTiles`, `shouldLoadDetail`, `clampTransform`, `MAX_ZOOM` (Task 1).
- Produces: `export function TpMapViewer({ scheme, priority = false }: { scheme: TpScheme; priority?: boolean })`
- Adds to `lib/tp-map/tiles.ts`: `wheelFilter(e: { type: string; ctrlKey: boolean; metaKey: boolean; button?: number; touches?: { length: number } }, k: number): boolean` — d3-zoom filter: wheel only with ctrl/meta; touchstart with 1 touch only when `k > 1`; 2+ touches always; mouse primary button always; dblclick always.

Behaviour:
- Container: `role="img"`-free `figure` with `aria-label={"Zoomable map: " + scheme.name}`; aspect ratio = preview width/height; overflow hidden; `touch-action: pan-y` when k = 1, `none` when k > 1 (set on the element after each zoom event, since d3-zoom sets `none` on attach).
- Inner layer `transform: translate(x px, y px) scale(k)`, `transform-origin: 0 0`, `will-change: transform`.
- Preview `<img src alt width height>` fills the layer; `loading={priority ? "eager" : "lazy"}`, `fetchPriority={priority ? "high" : undefined}`, `decoding="async"`.
- Tiles: when `shouldLoadDetail` is true, render absolutely positioned `<img>` for `visibleTiles(...)` only (unmount others), `alt=""`, positioned at `col*tileSize/fullWidth*100%` etc. Recompute on zoom end and on resize (`ResizeObserver`), not on every frame.
- `d3.zoom().scaleExtent([1, MAX_ZOOM]).filter(e => wheelFilter(e, currentK)).constrain(...)` using `clampTransform`.
- Controls (buttons, labelled): "Zoom in" (×2, animated 250 ms), "Zoom out" (÷2), "Reset". Hint text under the map: "Pinch, or use + and −, to zoom. Plot numbers: red = final plot, green = original plot, black = survey number." Hidden hint for desktop: "Ctrl/⌘ + scroll to zoom".
- Respect `prefers-reduced-motion`: no animated transitions on buttons.

- [ ] **Step 1: Write failing test** for `wheelFilter`: `({type:"wheel",ctrlKey:false,metaKey:false},1)` → false; `({type:"wheel",ctrlKey:true,metaKey:false},1)` → true; `({type:"touchstart",ctrlKey:false,metaKey:false,touches:{length:1}},1)` → false; same with `k=2` → true; `touches:{length:2}` at k=1 → true; `({type:"mousedown",ctrlKey:false,metaKey:false,button:0},1)` → true.
- [ ] **Step 2: Run** `npm test` — FAIL. **Step 3:** implement `wheelFilter`. **Step 4:** `npm test` — PASS.
- [ ] **Step 5: Implement** `TpMapViewer`. Mount it temporarily on the page from Task 5 (or build Task 5's page first, then this) — verification is in Task 7.
- [ ] **Step 6: Run** `npm run lint` and `npx tsc --noEmit` — clean.
- [ ] **Step 7: Commit** `git commit -m "Dholera map: zoomable map viewer"`

---

### Task 5: Page, copy and schema

**Files:**
- Create: `app/dholera-tp-scheme-map/page.tsx` (server component)
- Modify: `lib/seo/schema.ts` (add `imageObjectSchema`)
- Modify: `lib/seo/dholera.ts` (final `DHOLERA_FAQS`)

**Interfaces:**
- Consumes: Task 3 exports; `TpMapViewer` (Task 4); `Navbar`, `Footer`, `HeroReveal`, `FadeUp`, `WordReveal`, `JsonLd`, `FaqSection`, `webPageSchema`, `breadcrumbSchema`, `faqSchema`, `graph`, `PRACTICE`, `abs`.
- Produces: `imageObjectSchema(opts: { path: string; id: string; contentUrl: string; name: string; caption: string; width: number; height: number; creditText: string; acquireLicensePage?: string }): Json` → `{"@type":"ImageObject","@id":`${abs(path)}#${id}`, contentUrl: abs(contentUrl), name, caption, width, height, creditText, copyrightNotice: creditText }`.

Page sections, in order (section structure and classes copied from `app/areas/page.tsx`: `data-rail` sections, `t-eyebrow`, `t-section`, `t-lede`, `t-body`, colours `#f6f4f0` / `#eeebe5` / `#ece2cf`, accent `#fe5545`):
1. Hero: eyebrow "Dholera SIR · Town Planning"; display lines "Dholera," / "plot by plot."; H1 sub-line = `DHOLERA_TITLE`-equivalent keyword text "Dholera TP Scheme Map — Draft TPS-3 and TPS-5 (DSIRDA)"; lede: what the page is, that both maps are zoomable to plot level, and that this is a law practice that verifies Dholera titles.
2. One section per scheme (`id="tps-3"`, `id="tps-5"`): h2 `scheme.name`; status pill (`status` + `statusDetail`); `TpMapViewer` (`priority` for the first); caption; sub-schemes and villages list (with areas for TPS-5); "Download the PDF (DSIRDA)" link to `scheme.pdf` with `download`.
3. "Reading the map" — legend in words: red = FP number & boundary, green = OP number & boundary, black = survey number, D-N = public purpose plots, Gamtal, DP/TP roads, river/talav, DTPS and DSIRDA boundaries; "not to scale; not for measurement".
4. "Original plot vs final plot" — what a TP scheme does to a survey number (OP → reconstituted FP, deduction for roads and public purpose), with the deduction figure only if sourced.
5. "Before you buy a plot in Dholera" — checklist: 7/12 and 8-A extracts and mutation entries (VF-6); find the OP for the survey number and its FP on the scheme; whether the FP falls under a D-N (public purpose) or road; status of the scheme (draft / sanctioned / final) and any pending objections; NA / land-use permission; seller's title chain and power-of-attorney sales; with a link to `/land-due-diligence-in-gujarat`.
6. `FaqSection` with `DHOLERA_FAQS` (eyebrow "Dholera", title "Dholera map — common questions").
7. CTA band (copy the areas "Close" section pattern): eyebrow "Buying in Dholera?", h2 "Get the plot checked against the TP scheme and the revenue record before you pay.", "Initiate Consultation" → `/contact`, call link.
8. Source and disclaimer block (small text): credit + each scheme's `sourceUrl` link + disclaimer from Global Constraints.

JSON-LD: `graph(webPageSchema({ path, name: DHOLERA_TITLE, description, primaryImage: abs(preview3) }), breadcrumbSchema([Home, Areas Served /areas, Dholera TP Scheme Map]), faqSchema(DHOLERA_FAQS, path), ...DHOLERA_SCHEMES.map(s => imageObjectSchema(...)))`.

Metadata: `title: { absolute: DHOLERA_TITLE }`, description, keywords, `alternates.canonical`, full `openGraph` (type website, url, siteName, locale en_IN, images: share jpg 1200×630) and `twitter` (summary_large_image, @SavjaniKrupal).

**Sourced facts** (the only facts copy may state; each with its source):
- From the PDFs: everything under "Title-block facts" in the spec.
- Official listing pages: TPS-3 https://dholera.gujarat.gov.in/dtps3/18 ; TPS-5 https://dholera.gujarat.gov.in/dtps5/20 (the owner's PDFs are the "OP FP Plan DTPS-3/5" files there, renamed on download; sizes match).
- TPS-3 draft: DSIRDA declared intention 05-01-2012; draft submitted to GIDB 13-12-2012; GIDB (Apex Authority) sanctioned the draft on 24-10-2013, notification SIRAA/06/2013/439, "subject to the modifications enumerated in the Schedule". Source: tp3-notification.pdf on the TPS-3 page.
- TPS-5 draft: sanctioned 24-10-2013, notification SIRAA/08/2013/441, same wording. Source: tp5-notification.pdf on the TPS-5 page.
- Both notifications direct an average 50% deduction, except gauchar, water bodies, religious places, burial grounds/kabrastan and crematoria/samshan. (Do not state 40%.)
- TPS-3 notification: the Town Planning Officer must verify survey number, tenure, OP number, FP number and percentage deduction across the scheme documents and maps.
- DSIRDA has published preliminary schemes for some sub-schemes (3A, 5A PDFs on the official site). Copy may say "preliminary schemes are being sanctioned sub-scheme by sub-scheme; the FP and its area can change between the draft and the preliminary/final scheme" — no specific dates for 3B etc. (only an unofficial source has them).
- Stages under the Gujarat Town Planning and Urban Development Act, 1976: declaration of intention (s.41) → draft scheme (s.42, within nine months) → draft sanctioned by the State/Apex Authority (s.48) → preliminary and final schemes by the Town Planning Officer (s.52) → final sanction. In DSIR the Apex Authority is GIDB, acting under the Gujarat Special Investment Region Act, 2009.
- DSIR has 22 villages (TPS-3 key map). Activation area: 22.54 sq km under TP 2A and 4A (https://dholera.gujarat.gov.in/faqs).
- Not sourced — do not state: total DSIR area, taluka count, expressway details, zone names, any official survey-to-FP lookup tool. For survey → FP, copy says: find the OP for your survey number on the OP/FP plan, read the FP beside it, then confirm against the scheme documents with DSIRDA / the TPO.

- [ ] **Step 1: Write copy** for sections 1, 3, 4, 5, 8 and the 5–7 FAQs using only sourced facts. FAQ topics: what TPS-3/TPS-5 cover; how to find your FP from a survey number; draft vs sanctioned vs final; what D-N plots mean for a buyer; is the map to scale / can I measure from it; can you check a Dholera plot for me.
- [ ] **Step 2: Add** `imageObjectSchema` and build `page.tsx`.
- [ ] **Step 3: Verify server HTML:** `rm -rf .next && npm run build && npx next start -p 3100 &` then `curl -s localhost:3100/dholera-tp-scheme-map | grep -c 'dholera-tp-scheme-3-map.webp'` — Expected ≥ 1; grep for `"@type":"FAQPage"`, `"@type":"ImageObject"`, `Draft`, `dholera.gujarat.gov.in/dtps3/18` — all present. Stop the server.
- [ ] **Step 4: Commit** `git commit -m "Dholera map: page, copy and schema"`

---

### Task 6: Site wiring

**Files:**
- Modify: `app/sitemap.ts` (add page; `images: [abs(preview3), abs(preview5)]` per the Next 16 sitemap docs `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md`; priority 0.85, monthly, `lastModified: new Date(DHOLERA_UPDATED)`)
- Modify: `app/areas/page.tsx` (a card/link to the map page in the "By matter" section or a short "Dholera" block before "Close", using the page's existing link-card pattern)
- Modify: `components/ui/footer.tsx` (one more `<li>` in the "By Matter" list: "Dholera TP Scheme Map")
- Modify: `lib/seo/llms.ts` (a line under "## Key pages" for the map page; a short section in `llmsFullTxt` with the scheme facts)
- Modify: `lib/seo/locations.ts` (FAQ at line ~142 "Do you handle matters outside Ahmedabad city?": add `link: { href: "/dholera-tp-scheme-map", label: "Dholera TP scheme maps" }` if `LocalFaq` supports it — it is `{q,a}` only, so instead add one sentence to the `land-due-diligence-in-gujarat` and `land-acquisition-lawyer-in-gujarat` records' prose only if those records render links; otherwise skip — the footer and areas links are enough)
- Modify: `lib/seo/site.ts` (`CONTENT_UPDATED = "2026-12-21"`)

- [ ] **Step 1:** Make the edits.
- [ ] **Step 2: Verify:** `npm run build`, start on 3100, `curl -s localhost:3100/sitemap.xml | grep -A3 dholera` shows the URL and `<image:loc>` entries; `curl -s localhost:3100/llms.txt | grep -i dholera`; `curl -s localhost:3100/areas | grep -c dholera-tp-scheme-map` ≥ 1; any other page's footer contains the link.
- [ ] **Step 3: Commit** `git commit -m "Dholera map: sitemap, areas, footer and llms links"`

---

### Task 7: End-to-end verification (headless Chrome)

- [ ] **Step 1:** `rm -rf .next && npm run lint && npm test && npm run build` — all pass.
- [ ] **Step 2:** `npx next start -p 3100`, then headless Chrome (desktop 1440×900 and phone 390×844, DPR 3) on `/dholera-tp-scheme-map`:
  - screenshot both widths: hero, both maps with status labels, no layout shift, no console errors (CSP violations included).
  - zoom to max on TPS-3 via the "Zoom in" button: screenshot shows legible red/green/black plot numbers; network log shows only a subset of `…-tiles/*.webp` requested, and the DOM has ≤ 4 tile `<img>` at phone size.
  - at k = 1 on the phone viewport the map figure's computed `touch-action` is `pan-y`; after zoom-in it is `none`.
  - a plain wheel event over the map at desktop size scrolls the page (scrollY changes, map transform unchanged).
  - pan to a corner at max zoom: no blank area outside the image.
- [ ] **Step 3:** Paste results (screenshots paths, counts) into the hand-off. Do **not** push or deploy: owner reviews the copy first.
