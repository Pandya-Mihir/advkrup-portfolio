# Dholera TP Scheme Map page — design

Date: 2026-12-21
Status: approved by owner 2026-12-21

## Intent and why

Adv. Krupal Savjani is a land and revenue advocate in Ahmedabad. People who
search "dholera map", "dholera land map", "dholera tp scheme map" are mostly
plot buyers and investors in the Dholera Special Investment Region (DSIR) —
the same people who need title and TP-scheme verification before buying.

Goal: a page on advkrupalsavjani.in that ranks for those queries (web and
Google Images), shows the official TP scheme maps in a form usable on a phone,
and turns the visitor into an enquiry ("get your Dholera plot verified").

## Goals

- One indexable page, `/dholera-tp-scheme-map`, that owns the Dholera map
  query cluster.
- The two DSIRDA draft TP scheme maps the owner supplied (TPS-3, TPS-5),
  readable down to plot numbers through zoom and pan.
- Map images discoverable in Google Images (descriptive filenames, alt text,
  ImageObject schema).
- Original PDFs downloadable from the page.
- Real written content around the maps, drafted from public DSIRDA
  information, owner fact-checks before publish.
- A clear call to action to the contact page.

## Non-goals

- No GIS / interactive plot search (typing an FP number and jumping to it).
- No maps for TP-1, 2, 4, 6 now. The structure must make adding one a data
  entry, not a code change.
- No new npm dependencies.

## Anti-goals

- A page that is just an image: thin pages do not rank and read as doorway
  pages (see the comment at the top of `lib/seo/locations.ts`).
- Presenting draft schemes as final. Every map is labelled "Draft" with its
  source; final plot numbers can change.
- Presenting the page as official or DSIRDA-affiliated. Source is credited;
  no DSIRDA logo or branding.
- A map that crashes or freezes mobile Safari.
- Hurting Core Web Vitals on the page (multi-MB image in the initial load).

## Source material

`reference/dholera-map/` (not served):

- `DSIRDA_Draft_TPS-3_Plan3_OP_FP.pdf` — Draft TP Scheme 3 (3A, 3B, 3C-1,
  3C-2), Plan 3, Original Plot / Final Plot.
- `DSIRDA_Draft_TPS-5_Plan3_OP_FP.pdf` — Draft TP Scheme 5 (5A, 5B, 5C-1,
  5C-2), Plan 3, OP/FP.

Both are single-page A1 vector PDFs (2384 × 1684 pt) with a transparent
background (a naive render comes out black and hides the legend text). On
the map: green = original plot (OP) no., black = survey no., red = final plot
(FP) no., `D-N` = public purpose plots, orange = Gamtal (village settlement).

Title-block facts (from the PDFs themselves):

- TPS-3: "Draft Town Planning Scheme - 3", Plan 3 OP & FP. Part villages (8):
  Sodhi, Sangasar, Otariya, Cher, Panchi, Sandhida, Mundi, Dholera.
  "Submitted u/s 48(1) of the GTP & UD Act 1976 & u/s 17 of the GSIR Act
  2009".
- TPS-5: Draft TPS 5. Part villages (5): Panchi 4.53 sq km, Bavaliyari
  12.54, Sodhi 5.88, Sangasar 10.29, Hebatpur 41.51; total 74.75 sq km
  (7475 ha). "Sanctioned u/s 6(2)(iv) and u/s 17(2) of the Gujarat Special
  Investment Region Act, 2009 and u/s 48(2) of the GTP&UD Act, 1976 by the
  Apex Authority (GIDB) on 24-10-2013 vide notification no.
  SIRAA/08/2013/441".
- Research (official notifications): the TPS-3 draft was also sanctioned by
  GIDB on 24-10-2013 (notification SIRAA/06/2013/439), subject to
  modifications; the TPS-3 plan shown is the version as submitted. Sources:
  https://dholera.gujarat.gov.in/dtps3/18 and /dtps5/20.
- Both: key map of the 22 DSIR villages; "This plan should not be used for
  measurements"; "Scale: not to scale"; and "No part of this plan/document
  may be reproduced without prior permission in writing from DSIRDA".

**Reproduction decision (owner, 2026-12-21):** the owner was shown the
"no reproduction without permission" note and chose to publish the maps as
planned (option 3 of: seek permission first / draw our own map / publish).
The page credits DSIRDA, links the official source, and carries a
disclaimer.

Measured: rendered at 5× (11920 px wide) with a white background and
downscaled to 8000 px wide, plot numbers are legible; WebP q70 = 2.2 MB.
1600 px wide = 0.16 MB.

## Approaches considered

1. **High-res images with a zoom viewer + PDF download — chosen.** Rendered
   WebP, pan/zoom with `d3-zoom` (already installed via `d3`), images
   indexable in Google Images, PDF beside it. No new dependency.
2. pdf.js rendering the PDF in-page. Sharp at any zoom, but ~1 MB new
   dependency, slow on phones, and the map is invisible to Google Images.
3. Plain image + PDF link. Cheapest; unreadable on a phone, so visitors
   bounce — works against the reason for the page.

Owner picked 1.

## Design

### Route and content

- New static route `app/dholera-tp-scheme-map/page.tsx` (static routes win
  over `app/[slug]`; it is not a `LOCAL_PAGES` record because its shape —
  maps — differs).
- Scheme data in `lib/seo/dholera.ts`: one record per TP scheme (id, title,
  sub-schemes, villages covered, status "Draft", plan name, source, as-of
  date, image paths, dimensions, PDF path, alt text, short description).
  Adding TP-1/2/4/6 later = new record + rendered assets.
- Page reuses the site's existing look and parts: `Navbar`, `Footer`,
  `HeroReveal`/`FadeUp`, `JsonLd`, the FAQ section component, metadata
  pattern from `app/areas/page.tsx` (full `openGraph` and `twitter` objects,
  because in this Next version they replace the layout's rather than merge).
- Sections:
  1. H1 + lede (keyword-bearing: "Dholera TP Scheme Map — TPS-3 and TPS-5
     (Draft)").
  2. Map per scheme: viewer, caption (status, plan, source, as-of), legend
     explained in plain words, "Download PDF" link.
  3. What a TP scheme is in Dholera, and OP vs FP (why your survey number
     becomes a different final plot, and the deduction).
  4. Villages and sub-schemes covered by TPS-3 and TPS-5.
  5. How to check a Dholera plot before buying: 7/12 and 8A, survey → FP
     mapping, NA / land-use, deduction, pending objections, draft vs final.
  6. FAQ (5–7 questions, also as FAQPage schema).
  7. CTA: get your Dholera plot verified → `/contact`.
  8. Disclaimer: reproduced from DSIRDA public documents for reference;
     not official; drafts may change; verify with DSIRDA / revenue records.
- Copy drafted from public sources (DSIRDA site and notifications, Gujarat
  TP Act basics, Gujarat revenue record terms). Each factual claim is backed
  by a source noted in the plan so the owner can check it. Owner reviews the
  copy before it ships.

### Map viewer (`components/ui/tp-map-viewer.tsx`, client component)

- Initial view: 1600 px WebP preview (`loading="lazy"` except the first map),
  fitted to the container, with explicit width/height to avoid layout shift.
  This `<img>` is the one search engines index (real `src`, `alt`).
- Zoom: wheel / pinch / double-tap / +, −, reset buttons; drag to pan;
  clamped to the map bounds. Uses `d3-zoom` on a transformed wrapper.
- Detail: the 8000 px render is cut into a grid of tiles (about 2000 px
  each). Tiles load only after the zoom level passes the point where the
  preview goes soft, and only the tiles in view. This keeps mobile Safari
  away from decoding one ~45 MP image.
- Touch: one-finger vertical scroll on the page must still scroll the page
  when the map is not zoomed (do not trap scroll); pan once zoomed.
- Keyboard and screen-reader: buttons labelled; the map container has an
  accessible name; the legend and description are text, not only in the
  image.
- Optional "open full screen" mode is left to the builder.

### Assets

- A one-off, reproducible script (kept in the repo, e.g.
  `scripts/render-tp-maps.*`) renders each PDF with a white background at 5×
  (macOS CoreGraphics via `swift`, as used for the measurement) and uses
  `sharp` (already installed) to write the preview, the tiles and a share
  image. Output under `public/maps/dholera/`:
  - `dholera-tp-scheme-3-map.webp` (1600 w preview)
  - `dholera-tp-scheme-3-map-tiles/<row>-<col>.webp`
  - same for scheme 5
  - PDFs copied with SEO-friendly names:
    `dholera-draft-tp-scheme-3-op-fp-map.pdf`, `...-5-...pdf`.
- Assets are static files under `public/` and pass through the custom image
  loader untouched; plain `<img>` is fine. CSP already allows `img-src 'self'`.

### SEO wiring

- Metadata: title (absolute, under ~60 chars), description, keywords
  ("dholera map", "dholera tp scheme map", "dholera tp 3 map", "dholera tp 5
  map", "dholera land map", "dholera sir map"), canonical, OG/Twitter with
  the map as share image.
- JSON-LD via existing helpers: `webPageSchema`, `breadcrumbSchema`,
  `faqSchema`, plus an `ImageObject` per map (contentUrl, caption,
  creditText DSIRDA) — add a helper to `lib/seo/schema.ts`.
- `app/sitemap.ts`: add the page (priority 0.85, monthly). Image sitemap
  entries for the map images if this Next version's sitemap supports
  `images` (check `node_modules/next/dist/docs/`).
- Internal links: `/areas` (new entry), footer area/guide list, and the
  existing "Dholera belt" FAQ answer in `lib/seo/locations.ts` links or
  points to it; the land-due-diligence and land-acquisition service pages
  get a sentence linking to it where natural.
- `app/llms.txt` / `llms-full.txt`: include the page if they list site
  pages.
- Bump `CONTENT_UPDATED` in `lib/seo/site.ts`.

## Constraints

- Next 16.2 with breaking changes: read `node_modules/next/dist/docs/`
  before writing route/metadata/sitemap code.
- Dev server serves stale SSR; clear `.next` and verify in headless Chrome,
  not only `next build`.
- No new dependencies. CSP unchanged.
- Page must be statically prerendered (site is cached at Cloudflare).

## Calls made after the builder check

- **Source and rights:** owner downloaded both PDFs from the official
  Dholera / DSIRDA website (public documents). The page credits DSIRDA and
  links the official page they are published on (exact URL found during the
  build).
- **Status / as-of date:** verified against the DSIRDA website and the PDF
  title blocks during the build; the label follows the official status
  (Draft / Preliminary / Final) and the date it was published. Never shown
  without its status label — hard requirement.
- **Copy review is a blocking gate:** the page is built and committed
  locally, but not deployed until the owner approves the copy. Facts carry a
  source list in the plan for that review.
- **Villages per sub-scheme:** taken from DSIRDA sources and the maps' own
  labels (e.g. "ADJ. OTARIYA", "ADJ. SANGASAR"); unverified names are left
  out, not guessed.
- **Rendered assets are committed** under `public/maps/dholera/` (about
  7 MB total including PDFs). The render script is a documented manual,
  macOS-only step; the build never runs it.
- **Share image:** a 1200 × 630 crop of the TPS-3 map with the page title,
  written by the same script.
- **Dependencies:** `d3` is a declared dependency; import `d3-zoom` /
  `d3-selection` through it. `sharp` is used only by the one-off script
  (transitive via Next); not added to `package.json`.

## Left to the builder

- Exact tile size and zoom threshold for loading tiles.
- Exact copy wording (within the facts the owner approves).
- Full-screen mode, yes or no.
- Visual styling, within the existing design system
  (`reference/DESIGN.md`, existing pages).

## Verification

- `npm run lint`, `npm run build` pass.
- Headless Chrome at phone and desktop width: page renders, preview visible,
  zoom to plot level shows legible plot numbers, tiles load lazily (network
  panel), page still scrolls on touch when not zoomed, no console errors.
- Rich Results / schema: JSON-LD parses; FAQ and breadcrumb valid.
- Sitemap lists the page.
