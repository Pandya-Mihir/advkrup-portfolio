# Dholera TP scheme map assets

Turns the DSIRDA TP scheme PDFs in `reference/dholera-map/` into the files
the `/dholera-tp-scheme-map` page serves from `public/maps/dholera/`.

```bash
node scripts/render-tp-maps/build.mjs
```

- **macOS only.** Rendering uses CoreGraphics through `swift`
  (`render-pdf.swift`); resizing and tiling use `sharp`.
- **Manual step.** The output is committed. The site build never runs this,
  so it does not need to work on Linux or in CI.
- Run it again only when a source PDF changes or a scheme is added (add it
  to `SCHEMES` in `build.mjs`, then add its record in `lib/seo/dholera.ts`
  with the numbers the script prints).

Per scheme `N` it writes:

| File | What |
|------|------|
| `dholera-tp-scheme-N-map.webp` | 1600 px preview, the image the page and search engines see |
| `dholera-tp-scheme-N-map-tiles/R-C.webp` | 8000 px-wide render cut into 2000 px tiles, loaded only when zoomed in |
| `dholera-draft-tp-scheme-N-op-fp-map.pdf` | byte copy of the DSIRDA PDF, offered as a download |
| `dholera-tp-scheme-3-share.jpg` | 1200 × 630 link-preview image (TPS-3 only) |

It prints one JSON line per scheme (`fullWidth`, `fullHeight`, `cols`,
`rows`, preview size) for `lib/seo/dholera.ts`.
