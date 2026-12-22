# Dholera TP scheme map pages — master + one page per map (design)

Date: 2026-12-22 · Status: approved by owner 2026-12-22
Extends: `2026-12-21-dholera-tp-map-design.md` (all its constraints, anti-goals and copy rules still apply).

## Why

The owner added two more DSIRDA OP/FP plans (DTPS-1, DTPS-2). One page carrying four schemes would have four schemes competing for one title. Each scheme gets its own indexable page so it can rank for its own queries ("dholera tp 2 map", "ambli tp map"), and the existing page becomes the master page.

## Approaches

- **A. Master page + one page per map — chosen by owner** ("a and one master page too").
- B. One long page with all four maps — rejected: one title for four schemes, heavy on phones.

## Design

- **Master — `/dholera-tp-scheme-map`** (URL unchanged): all four zoomable maps, each with a short summary and "Full details →"; overview of all six Dholera TP schemes (1, 2, 3, 5 hosted; 4 and 6 link to their official DSIRDA pages); village → scheme index for every village the four plans cover; existing shared sections (reading the map, OP vs FP, before you buy, FAQ, CTA, disclaimer).
- **Detail — `/dholera-tp-scheme-map/tps-1`, `/tps-2`, `/tps-3`, `/tps-5`** via one static-param route `app/dholera-tp-scheme-map/[scheme]/page.tsx` (`dynamicParams = false`). Each: own title / H1 / description / keywords / share image, the map, village + area table, sanction detail, what its legend shows, 3–4 scheme FAQs (FAQPage schema), links to master and sibling schemes, CTA, disclaimer. Shared explainer sections live on the master only; detail pages link to them (no duplicate copy).
- Nested URLs are the builder's call: Next cannot route `/dholera-tp-scheme-2-map` dynamically without one folder per scheme, and nesting gives the breadcrumb Home › Dholera TP Scheme Maps › TPS-2.

## New facts (title blocks of the owner's PDFs; official pages from the 2026-12-21 research)

- **DTPS-1**: Draft TP Scheme 1, Plan 3 OP & FP; part villages (4): Ambli 3517.96 ha, Kadipur 864.36, Bhadiyad 3.41, Gogla 755.09; total 5140.81 ha (51.41 sq km). Submitted u/s 48(1) GTP&UD Act 1976 and u/s 17 GSIR Act 2009; sanctioned u/s 48(2) GTP&UD Act and u/s 17(2) GSIR Act on 03-10-2012 by the Apex Authority (GIDB). Legend: existing State Highway No. 6; D-N = "public purpose plots allotted to DSIRDA". Drawing: "250 MT. EXPRESS WAY", "To Airport"; key map marks the proposed airport next to the scheme. Scale 1 cm = 150 m. Official page: https://dholera.gujarat.gov.in/dtps1/16
- **DTPS-2**: Draft TP Scheme 2; part villages (10): Kadipur 233.75 ha, Bhadiyad 961.53, Gorasu 1162.50, Otariya 664.02, Dholera 4094.41, Khun 1084.30, Bhimtalav 640.72, Rahatalav 1116.78, Mundi 133.45, Sandhida 142.83; total 10234.29 ha (102.34 sq km). Same submission and sanction wording, sanctioned 03-10-2012. Legend: existing State Highway No. 20 & 6, existing Naliya road. Scale 1 cm = 200 m. Official page: https://dholera.gujarat.gov.in/dtps2/17
- Official FAQ: activation area 22.54 sq km under TP 2A and 4A. DTPS-4: /dtps4/19, DTPS-6: /dtps6/21 (no plans hosted).
- **Not sourced for TPS-1/2**: deduction percentage, notification numbers, sub-schemes — not stated.

## Assets

- DTPS-1 (A4) and DTPS-2 (A3) are drawn sideways: rotate −90° after rendering.
- Measured legibility: DTPS-1 legible at 8000 px wide; DTPS-2 needs ~18000 px wide. Per-scheme `fullWidth` and `maxZoom` (12 for 8000 px, 27 for 18000 px); tiles stay 2000 px.
- A share image per scheme (1200 × 630) for each detail page.

## Verification

Same as the first spec, for all five pages; plus plot numbers legible at max zoom on a phone for DTPS-2, and at most 4 tiles mounted at its max zoom.
