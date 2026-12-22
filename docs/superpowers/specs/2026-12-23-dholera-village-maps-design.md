# Dholera village survey maps — design

## Intent

People search for a village's own land map ("ambli village map", "dholera
gam naksho", "kadipur survey number map"). The site already ranks for the
TP scheme maps; the owner wants the 16 village survey-number maps they
supplied on the site too, one page each, so each village name can rank,
and so a buyer can trace a survey number from the village map to its
original and final plot on the TP scheme map.

## Decided by the owner (2026-12-23)

- One page per village plus a master page listing all 16.
- Publish with a disclaimer, credited to the Government of Gujarat. Same
  approach as the DSIRDA maps.

## Source and facts

- Files: `reference/dholera-map/Dholera_SIR_Village_Map_<Village>.jpg`, 16
  JPEGs of 1587×1123 px. The combined PDF holds the same images and is not
  sharper.
- Every map is a Government of Gujarat "Village Map of Gujarat State"
  (ગુજરાત રાજ્યનો ગામ નકશો). Each is marked "For official use only" and
  bears the Government emblem. The Gujarati footer says the map is not to
  scale, cannot be relied on for measurement, gives approximate shape,
  size and location only, and that an authentic copy must be obtained from
  the DILR. There is no third-party watermark.
- The owner obtained them from a private real-estate website. That site
  is not named on our pages; the credit is the Government's.
- Taluka and district as printed: Dhandhuka, Ahmedabad on 15 maps;
  **Hebatpur: Barwala, Ahmedabad**.
- Index-map neighbours per village, as printed on the map. Labels the
  extraction marked unclear or clipped are left out.
- TP scheme membership comes from `villageIndex()` in `lib/seo/dholera.ts`.
  Three villages are in none of TP Schemes 1, 2, 3 or 5: Bhangadh,
  Mahadevpura and Mingalpur. The pages say only that the four plans hosted
  here do not cover them. They do not claim which scheme does.

| Slug | Page name | Also spelled (titles, keywords) | Gujarati | TP schemes |
|---|---|---|---|---|
| ambli | Ambli | Ambali | આંબળી | 1 |
| bavaliyari | Bavaliyari | Bavliyari | બાવલીયારી | 5 |
| bhadiyad | Bhadiyad | — | ભડીયાદ | 1, 2 |
| bhangadh | Bhangadh | Bhanagadh | ભાણગઢ | — |
| bhimtalav | Bhimtalav | — | ભીમતળાવ | 2 |
| cher | Cher | — | ચેર | 3 |
| dholera | Dholera | — | ધોલેરા | 2, 3 |
| gogla | Gogla | — | ગોગલા | 1 |
| gorasu | Gorasu | — | ગોરાસુ | 2 |
| hebatpur | Hebatpur | — | હેબતપુર | 5 |
| kadipur | Kadipur | — | કાદીપુર | 1, 2 |
| khun | Khun | — | ખુણ | 2 |
| mahadevpura | Mahadevpura | — | મહાદેવપુરા | — |
| mingalpur | Mingalpur | Mangalpur | મંગલપુર | — |
| mundi | Mundi | — | મુંડી | 2, 3 |
| otariya | Otariya | Ottariya | ઓતારીયા | 2, 3 |

Slugs use the site's existing spelling, which the TP data already uses.
The Gujarati readings come from small header text. They are spot-checked
against the images before publishing (checked 2026-12-23 on a header contact sheet).

## Pages

- `/dholera-village-maps` is the master page. It has:
  - the hero
  - 16 cards, each with a thumbnail, the village name in English and
    Gujarati, and its TP schemes
  - a village → TP scheme table
  - a short guide: "From survey number to final plot"
  - FAQ
  - CTA
  - disclaimer
- `/dholera-village-maps/<slug>` has 16 static pages, with
  `dynamicParams = false`. Each page has:
  - **Breadcrumb and hero:** the H1 is "<Name> village map — Dholera SIR"
    and the sub-line carries the Gujarati name, taluka and district.
  - **The map:** a zoomable viewer and a download of the original image.
  - **"<Name> in the Dholera TP schemes":** links to each TP scheme page,
    with the village's area in that scheme where it is known. If no
    hosted scheme covers the village, the page says so.
  - **"From survey number to final plot":** a shared guide. It shows how
    the survey number on this map appears in black on the TP scheme map,
    next to the original plot (green) and final plot (red).
  - **Neighbouring villages:** taken from the index map, each linked to
    its page where one exists.
  - **3 FAQs,** built from the village's own facts.
  - **Other village maps, a CTA and the disclaimer.**
- Titles are 60 characters or fewer and descriptions 160 or fewer. Every
  page has JSON-LD: WebPage, Breadcrumb, FAQPage and ImageObject.

## Cross-links

These existing pages link to the new ones:
- **The TP map master's "Find your village" table:** a village-map link
  on each row.
- **Each scheme page's villages table:** the village name links to its
  village page.
- **The home Dholera section:** a "Village survey maps" link.
- **The footer and `/areas`:** a "Dholera Village Maps" link.
- **The sitemap:** 17 URLs, each with its image.
- **`llms.txt` and `llms-full.txt`.**

## Assets and viewer

- A script (`scripts/render-tp-maps/build-villages.mjs`, using `sharp`)
  writes the following to `public/maps/dholera/villages/`:
  - `dholera-<slug>-village-map.webp`, 1587 px, as preview and viewer image
  - the original `.jpg`, renamed, as the download
  - `dholera-<slug>-village-map-share.jpg`, 1200×630, with a band that
    reads "<Name> Village Map — Dholera SIR" and "advkrupalsavjani.in"
  - a master share image
- `TpMapViewer` takes a narrower map type: name, alt, preview, grid,
  optional tiles and maxZoom. A map with no tile set shows only its
  preview. Village maps use `maxZoom` 6, which gives native pixels on a
  phone plus some margin. The image is never upscaled further than that.

## Disclaimer (village pages)

The disclaimer reads as follows:

> Maps: Government of Gujarat, "Village Map of Gujarat State". Each map is
> marked "For official use only". Reproduced for reference and
> identification only. This is not an official copy, and this site is not
> affiliated with the Government of Gujarat. The maps are not to scale and
> cannot be used for measurement. For any transaction, obtain a certified
> map from the District Inspector of Land Records (DILR) and check the
> revenue record.

## Constraints

- Every constraint from the earlier Dholera specs holds:
  - no new dependencies
  - CSP unchanged
  - static prerender
  - metadata written in full, with openGraph and twitter
  - copy gate: nothing is pushed or deployed before the owner approves
- Facts come only from this spec and the existing Dholera data.
- No survey-number ranges or counts are stated. Dense maps cannot be read
  reliably.

## Approaches considered

1. **One page per village plus a master page (chosen by the owner).** This
   gives 17 pages. Each village name can rank, and each village page
   links to its TP schemes.
2. **One combined page.** Less to maintain. It ranks only for the general
   query.
3. **A section on the TP master page.** Fewest pages and least reach.
   It would also make an already long page longer.

## Left to the builder

- Card and table layout, which should follow the existing Dholera pages.
- The share-image crop: a dense parcel area, not the legend.
- FAQ wording within the facts above.
