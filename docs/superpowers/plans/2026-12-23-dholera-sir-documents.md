# Dholera SIR Documents Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the TP 4 and TP 6 pages, an OP / FP / OP-FP plan switch, the Development Plan, GDCR and SIR Act pages, and a library of every Dholera SIR document.

**Architecture:**
- **Render script.** `scripts/render-tp-maps/build.mjs` becomes a list of plans. Each plan has an id, a source PDF, a rotation, a width and an optional mid width, and the script can render just the ids given on the command line.
- **Scheme records.** These gain `plans` (the OP and FP variants), each a `ZoomMap` with its own PDF.
- **Document records.** They live in `lib/seo/dholera-docs.ts`.
- **New routes.** Four static routes: `/dholera-development-plan`, `/dholera-gdcr`, `/gujarat-sir-act-2009` and `/dholera-sir-documents`.

**Tech Stack:** as in the earlier Dholera plans.

**Spec:** `docs/superpowers/specs/2026-12-23-dholera-sir-documents-design.md`

## Global Constraints

- Every earlier Dholera constraint holds:
  - no new dependencies
  - CSP unchanged
  - static prerender
  - metadata written out in full
  - copy gate: nothing pushed or deployed before the owner approves
  - facts only from the spec
- Status wording is only "draft sanctioned", with "subject to modifications" for TPS 3 to 6. Never "final scheme" or "preliminary".
- The GDCR and Act pages describe what each document is. They do not say what a buyer may build.
- Titles are 60 characters or fewer and descriptions 160 or fewer.

## Review Focus

1. **Tile ceiling on the new 12000 px renders.** No scheme or plan level mounts more than 12 tiles at any zoom on a phone, tablet or desktop. Owner: Task 2, a sweep over every real scheme and plan.
2. **Plan switch.** Switching OP to FP resets the zoom, fetches no tiles at k = 1, and the server HTML keeps the OP-FP preview as the indexed image. Owner: Task 3 and the headless check in Task 6.
3. **TPS-4 and TPS-6 copy.** Their FAQs and status never mention a final or preliminary scheme. Owner: Task 2 test, extending the TPS-1/2 guard.
4. **Uncovered villages now covered.** Bhangadh links to TP 4 and 6, Mahadevpura to TP 4, Mingalpur to TP 6, and "not covered" copy disappears from those pages. Owner: Task 2 test (update the village tests).
5. **Library downloads.** Every document entry's PDF exists in `public/` and every related-page link resolves to a real route. Owner: Task 4 test.

---

### Task 1: Render TPS-4, TPS-6, the OP and FP variants, and the land-use plan

**Files:** Modify `scripts/render-tp-maps/build.mjs` and `README.md`.

New ids and settings:

| Id | Source | Rotate | Width (mid) | Share image |
|---|---|---|---|---|
| `4` | `03_…/DTPS-4-OP-FP-PLAN.pdf` | −90 | 12000 (6000) | yes |
| `6` | `04_…/DTPS-6-OP-FP-PLAN.pdf` | +90 | 12000 (6000) | yes |
| `1-fp` | `05_…/FP-Plan-DTPS-1.pdf` | +90, scale 10 | 8000 | no |
| `3-op`, `3-fp` | `03_…` | −90 | 12000 (6000) | no |
| `4-fp` | `03_…` | −90 | 12000 (6000) | no |
| `5-op`, `5-fp` | `04_…` | −90 | 12000 (6000) | no |
| `6-op` | `04_…` | +90 | 12000 (6000) | no |
| `6-fp` | `04_…` | −90 | 12000 (6000) | no |
| `dp` | `02_…/Final_Proposed_Land_Use_Plan.pdf` | −90 | crop to the drawing, chosen by viewing | yes |

- [ ] Run `node build.mjs 4 6 1-fp 3-op 3-fp 4-fp 5-op 5-fp 6-op 6-fp dp`.
- [ ] View the centre tile of 4 and 6, and one tile of the DP map. Plot numbers and zone labels must be readable.
- [ ] Check the size with `du`.
- [ ] Commit.

### Task 2: Scheme data for TPS-4, TPS-6 and the plan variants

**Files:** `lib/seo/dholera.ts`, `tests/dholera-data.test.ts`, `tests/tp-map-tiles.test.ts`, `tests/dholera-villages.test.ts`

**Interfaces:**
- `TpScheme.plans?: { kind: "op" | "fp"; label: string; map: ZoomMap; pdf: string }[]`
- `TpScheme.notification: string`
- TPS-3 gains `villages` areas and `totalAreaSqKm` 66.60.
- `DHOLERA_SCHEMES` runs in order 1 to 6.
- `DHOLERA_TITLE` and `DHOLERA_DESCRIPTION` cover TPS 1 to 6.

Tests, written first:
- the slugs are tps-1 to tps-6
- every tile of every level of every scheme and plan exists
- the ceiling sweep runs over every real scheme and plan level
- no text for any scheme matches `/final scheme|preliminary/i`
- the TPS-1/2 guard still holds
- `villageSchemes`: bhangadh → [4, 6], mahadevpura → [4], mingalpur → [6]
- the "not covered" test now has no villages

Steps:
- [ ] RED, then implement, then GREEN.
- [ ] Commit.

### Task 3: Plan switch in the viewer

**Files:** `components/ui/tp-map-plans.tsx` (client), and the two TP pages.

`TpMapPlans({ scheme, priority })` renders the buttons "OP & FP", "Original plots (OP)" and "Final plots (FP)" when `scheme.plans` exists. Each button sets `aria-pressed`. The viewer is keyed by the plan, so switching remounts it at k = 1. The download link follows the plan shown.

- [ ] `tsc` and eslint are clean.
- [ ] Commit.

### Task 4: Documents data

**Files:** `lib/seo/dholera-docs.ts`, `tests/dholera-docs.test.ts`, `scripts/render-tp-maps/copy-docs.mjs`

**Interfaces:**
- `DholeraDoc = { id; group; title; issuer; number?; date; language; pages; summary; file; related? }`
- `DHOLERA_DOCS`
- `DOCS_PATH = "/dholera-sir-documents"`
- `SIR_VILLAGE_AREAS: Record<string, number>`, the 22 villages from the declaration
- page constants for the DP, GDCR and Act pages

`copy-docs.mjs` copies each source PDF to `public/docs/dholera/<file>`.

Tests:
- every `file` exists
- every `related` is a known route
- the 22 areas sum to 879.3377 (±0.001)
- titles and descriptions fit their limits

- [ ] Commit.

### Task 5: Pages and wiring

**Files:**
- Create `app/dholera-development-plan/page.tsx`, `app/dholera-gdcr/page.tsx`, `app/gujarat-sir-act-2009/page.tsx` and `app/dholera-sir-documents/page.tsx`.
- Update `app/dholera-tp-scheme-map/page.tsx`, the scheme page, the home section, the village pages, the footer, `/areas`, the sitemap, `llms`, and `CONTENT_UPDATED`.

The village pages gain the village's area in the SIR declaration.

- [ ] `tsc`, eslint and tests pass.
- [ ] Commit.

### Task 6: Verification

- [ ] Close the CDP tabs and restart dev clean.
- [ ] Build in an isolated copy, not under the dev server.
- [ ] curl every new route for a 200.
- [ ] Headless checks:
  - phone: the master page has 0 tiles at load
  - TPS-4: the plan switch works
  - DP page: zoom in, zone labels readable
- [ ] Fresh-reviewer final review, then fix Critical and Important findings test-first (RED→GREEN).
