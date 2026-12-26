# Gujarat Jantri & Stamp Duty Calculator — Reverse-Engineered Specification

**Source analysed:** `https://advhenilpatel.com/jantri/` (Henil Patel & Associates, "Gujarat Jantri & Stamp Duty Calculator · current jantri, GR 13/04/2023")
**Analysed on:** 25 December 2026
**Purpose of this file:** a complete, implementation-ready description of how that page computes (1) the jantri (market) value of a property and (2) stamp duty, registration fee and office charges for a given document — so that an equivalent calculator can be built independently.

> **Companion file:** `GR_13042023_JANTRI_2023_GUIDELINES.md` — the GR and its 26-paragraph guidelines in English; §16 of this file cross-checks every rule against it and §17 lists the rules our build must add.
>
> **How this was produced.** The page is a single-file app (one ~207 KB inline script, no framework). Its code could not be dumped wholesale in this session, so the rules below were established by (a) reading the plain data tables that *could* be read from the page (`MULT`, `CONS`, `UNITS`, `TYPES`, `DOC_DEFAULTS`, `OFFICE_DEFAULTS`, `DOC_GROUPS`, `COM_TYPES`), (b) inspecting the JSON data files the page loads, and (c) running ~120 controlled calculations through the live UI and reading the "Full calculation" working lines it prints. Every numeric rule stated here was confirmed against at least one printed working line. Items that could **not** be confirmed are listed in §13 and marked **[PENDING]**.

---

## 0. One-paragraph summary of the method

```
jantri_value  = Σ over components ( area_sqm × applicable_rate_per_sqm × factors ) ± add-ons
value_for_duty = f(document type) — usually max(jantri_value [× share %], consideration)
value_for_duty = ceil_to_next_100(value_for_duty)
stamp_duty    = ceil( value_for_duty × rate )           (4.9 % for conveyance-type deeds)
reg_fee       = ceil( value_for_duty × 1 % )            (0 for woman-only transferee; caps for mortgages)
office        = page fee (max(pages,50) × ₹20) + copies × ₹50 + extra stamp paper + fixed office charges
total         = stamp_duty + reg_fee + office
```

All rates are the **2011 jantri book figures multiplied by the 13-04-2023 GR multipliers** (land ×2, residential flat ×1.8, office ×1.5, shop ×2, construction ×1). Where the book has no rate for a use, the rate is **derived** by the GR's own ratios (§4).

---

## 1. Architecture of the page

| Layer | What it is |
|---|---|
| UI | Single HTML page, vanilla JS (84 functions), 4 steps: 1 Location → 2 Property → 3 Document → 4 Result. English / Gujarati toggle (pure label translation). Print stylesheet for "Download PDF" (the PDF is the browser print of the working sheet). |
| Data | Static JSON under `/jantri/data/`: `jindex.json` (search index, all 26 districts, 36,380 place rows), `jantri.json` (rate rows for the "home" districts Ahmedabad + Gandhinagar, 40,371 rows), `j/<DISTRICT>.json` (rate rows for every other district, lazy-loaded on first use, e.g. `j/SURAT.json`), `ashant2023.json` (Ahmedabad city Disturbed Areas list). |
| Rules | Hard-coded tables in the script: `MULT`, `CONS`, `UNITS`, `TYPES`, `DOC_DEFAULTS` (32 document types), `OFFICE_DEFAULTS`, plus factor logic inside `calc()`, `landRates()`, `compositeDep()`, `addOns()`, `art30()`, `bondSlab()`, `feeFor()`, `officeFees()`. |
| State | `localStorage` key `hp-bci-agreed` (Bar Council disclaimer accepted). No server-side calculation; no API. |

---

## 2. Data model

### 2.1 `jindex.json` — place index (array of arrays)

```
[ district, book, taluka_or_authority, place_name, first_row_index, row_count, zone_tags ]
e.g. ["AHMEDABAD","Corporation","AMC","AMBAWADI- FINAL T.P.S NO - 21", 2, 12, ""]
     ["AHMEDABAD","Rural - Agriculture","BARWALA","SANGASAR", 4151, 30, ""]
     ["AHMEDABAD","Corporation","AMC","ASARWA - FINAL T.P.S NO - 8", 46, 9, "|GAMTAL ASARVA||GAMTAL JAHANGIRPUR|"]
```

* `first_row_index` / `row_count` point into that district's rate-row file.
* `zone_tags` lists gamtal / sub-area names inside the place, pipe-delimited, used for text matching.
* Districts are the **26 districts as they stood in 2011**. Newer districts are folded back into their parents, and the UI says so in the district dropdown: Ahmedabad (incl. Barwala & Ranpur → Botad), Banaskantha (incl. Vav-Tharad), Bhavnagar (incl. Botad), Jamnagar (incl. Devbhumi Dwarka), Junagadh (incl. Gir Somnath), Kheda (incl. Balasinor, Virpur → Mahisagar), Panchmahal (part of Mahisagar), Rajkot (incl. Morbi), Sabarkantha (incl. Aravalli), Surendranagar (incl. Halvad → Morbi), Vadodara (incl. Chhota Udepur). Likewise **Dholera taluka villages sit under BARWALA / DHANDHUKA**.

### 2.2 Rate rows — `jantri.json` and `j/<DISTRICT>.json` (array of 22-column arrays, all strings)

| Col | Meaning | Unit in file | Note |
|---|---|---|---|
| 0 | District (2011) | | |
| 1 | Jantri book | | one of `Corporation`, `Nagarpalika`, `Rural - Agriculture`, `Rural - Non Agriculture` |
| 2 | Taluka / authority | | `AMC`, `SURAT CITY`, `BARWALA`, … |
| 3 | Village / area name | | e.g. `AMBAWADI- FINAL T.P.S NO - 21` |
| 4 | Value zone | | `21/1`, `21/1/A`, `W/0/1`, blank for rural |
| 5 | Kind of number listed | | `FP. No`, `Survey No`, `City Survey No`, `C.S.NO.`, blank |
| 6 | Number list (free text) | | `"1, 2, 3, 5, … and all other plots included in the zone boundary."`, `"194."`, `"193/PO/1"` (PO = paiki) |
| 7 | Open land rate (2011) | ₹/sq m | urban books only |
| 8 | Residential flat composite rate (2011) | ₹/sq m | urban |
| 9 | Office composite rate (2011) | ₹/sq m | urban |
| 10 | Shop composite rate (2011) | ₹/sq m | urban |
| 11 | Industrial land rate (2011) | ₹/sq m | urban |
| 12 | Agricultural irrigated (*piyat*) (2011) | ₹/sq m | both urban & rural (rural books print per hectare; file holds per sq m) |
| 13 | Agricultural non-irrigated (*bin-piyat*) (2011) | ₹/sq m | |
| 14 | Kharaba (*bin-khedan-patra*) (2011) | ₹/sq m | rural, rare |
| 15 | Mineral land (2011) | ₹/sq m | rural, rare |
| 16 | NA residential (2011) | ₹/sq m | `Rural - Non Agriculture` book |
| 17 | NA commercial (2011) | ₹/sq m | rural NA book, sometimes printed |
| 18 | NA industrial (2011) | ₹/sq m | rural NA book, sometimes printed |
| 19 | Gamtal residential (2011) | ₹/sq m | rural NA book |
| 20 | Gamtal commercial (2011) | ₹/sq m | rural NA book |
| 21 | Page number in the printed jantri book | | shown as "jantri page N" |

Verified samples:

```
["AHMEDABAD","Corporation","AMC","AMBAWADI- FINAL T.P.S NO - 21","21/1","FP. No","1, 2, 3, 5, …","35000","19250","33500","57500","30500","20500","19650","","","","","","","","1"]
["AHMEDABAD","Rural - Agriculture","BARWALA","SANGASAR","","Survey No","194.","","","","","","61","59","","","","","","","","54"]
["AHMEDABAD","Rural - Non Agriculture","BARWALA","SANGASAR","","Survey No","1, 2, 3, …","","","","","","","","","","110","","","170","225","22"]
["AHMEDABAD","Rural - Agriculture","BARWALA","KHANBHADA","","Survey No","108.","","","","","","44","40","49","","","","","","","24"]   (col 14 = kharaba)
["AHMEDABAD","Rural - Agriculture","DHOLKA","SARODA","","Survey No","350, 355, 356.","","","","","","320","335","","270","","","","","","824"] (col 15 = mineral)
["AHMEDABAD","Nagarpalika","BARWALA","BARVALA","W/0/1","City Survey No","1163, 1164, …","1600","5650","12000","14500","1475","","","","","","","","","","1"]
```

### 2.3 `ashant2023.json` — Ahmedabad Disturbed Areas (Ashant Dhara) list

```json
{ "meta": { "title": "Ahmedabad City — Disturbed Areas (Ashant Dhara) notification",
            "no": "GHM/2023/M/132/RD/DAA/E-FILE/15/2023/9376/H.1 (Stamps)",
            "dated": "02/08/2023", "valid": "02/08/2023 to 01/08/2028", ... },
  "ps":    [ "KARANJ", ... 33 police-station names ],
  "main":  [ [sr, ps_ref, area_name, "", "", "2883 TO 2954 2971 TO 3049 …", n], ... 1174 rows ],   // city-survey number ranges
  "annex": [ [sr, area, society_name, tp_no, fp_no, "", "", n], ... 896 rows ] }                  // TP/FP based entries
```

---

## 3. The 2023 multipliers (`MULT`) and the "current rate"

Read directly from the page:

```js
const MULT = { land: 2, res_flat: 1.8, office: 1.5, shop: 2, cons: 1 };
```

| Rate in file (2011) | Current rate shown | Multiplier | Verified example |
|---|---|---|---|
| Open land (col 7), industrial land (col 11), all agri (cols 12–15), NA/gamtal land (cols 16–20) | × 2 | `land` | 35,000 → 70,000; 61 → 122; 110 → 220 |
| Residential flat (col 8) | × 1.8 | `res_flat` | 19,250 → 34,650 |
| Office (col 9) | × 1.5 | `office` | 33,500 → 50,250 |
| Shop (col 10) | × 2 | `shop` | 57,500 → 1,15,000 |
| Construction cost table (`CONS`) | × 1 (already 2023 figures) | `cons` | — |

The working line always shows the derivation, e.g. `Flat: 100 sq m × ₹34,650 (2011 ₹19,250 × 1.8) × 0.9 × 1`.

Per-acre display for agri: `rate_per_sqm × 4046.8564224` (e.g. ₹41,000/sq m → ₹16,59,21,113/acre).

### 3.1 Construction cost table (`CONS`, ₹ per sq m built-up, 2023)

```js
const CONS = {
  rcc:    { label: 'RCC frame structure',           u: 14850, r: 13650 },
  lb:     { label: 'Load bearing structure',        u: 12900, r: 11550 },
  semi:   { label: 'Semi pucca structure',          u:  9450, r:  8850 },
  indrcc: { label: 'Industrial RCC shed',           u: 17250, r: 16800 },
  indsh:  { label: 'Industrial sheet (patra) shed', u: 12750, r: 12300 }
};
// u = urban, r = rural. Chosen by the user ("Location: Urban / Rural"); the page pre-selects from the book.
```

### 3.2 Unit conversion (`UNITS`, to sq m)

```js
const UNITS = { sqm: 1, sqft: 0.09290304, sqyd: 0.83612736, acre: 4046.8564224,
                hectare: 10000, guntha: 101.17141056, vigha: 1618.7426 };   // vigha = 16 guntha
```
Full precision is kept internally (1,000 sq ft → 92.90304 sq m → value 28,97,181.3 → displayed ₹28,97,181); the display rounds area to 2 dp.

---

## 4. Derived rates when the row lacks one (GR paragraphs)

The page prints a "GR para N" chip beside every derived rate and a rule bullet in the working sheet. Confirmed ratios:

| Situation | Derived rate | Rule shown | Verified |
|---|---|---|---|
| Urban row, no separate commercial / industrial land rate | NA commercial = NA industrial = **open-land rate** | "open land = any non-agri use, para 1(1)" | Adajan TPS-10: open 38,500 → NA com 38,500, NA ind 38,500 |
| Rural NA book: only NA residential printed | NA commercial = **2.0 ×** NA res; NA industrial = **1.5 ×** NA res | para 17 | NA res 220 → 440 / 330; 1,206 → 2,412 / 1,809 |
| Rural NA book: only NA residential printed, agri needed | Irrigated = **0.65 ×** NA res; Non-irrigated = **0.55 ×** NA res | para 19 | 220 → 143 / 121; 1,206 → 784 / 663 (rounded to ₹1) |
| Rural Agriculture book: only agri printed, NA needed | base = **higher of irrigated & non-irrigated** (kharaba/mineral ignored); NA res = **1.5 ×**; NA commercial = **2.5 ×**; NA industrial = **2.0 ×** | para 18 | 122/118 → 183 / 305 / 244; 640/670 → 1,005 / 1,675 / 1,340 |
| Gamtal rate wanted but not in row | **No value** — message: take the zone on the map; if no rate there, the adjoining zone, highest if several (paras 20–23) | | |
| Kharaba / mineral wanted but not in row | No value — "take the adjoining zone — highest if several (para 23)" | | |
| Flat / office / shop wanted on a rural row | No value — "jantri has no flat rate here — choose Plot + construction (land at NA rate + construction)" | | |
| Number not printed in any row of the village | Rows still shown; banner: take the zone it falls in on the map (para 20); not in any zone → D.I.L.R. map (para 21); two zones → the higher (para 22); carved-out village → search the old village (para 26) | | Sangasar 465 (re-survey no.) not found in 2011 book |

> **Important limitation for Dholera / re-surveyed villages:** the data is the **2011 book keyed by old survey numbers**. New (promulgated) R.S. numbers are not in it; the user must map new → old (e.g. Sangasar R.S. 465 = old 75/11 P2) before looking up.

---

## 5. Property types and the jantri-value formula for each

`TYPES = flat, shop, office, house (plot + construction), plot (open plot / NA), agri, agri2na (agri → NA), ind (industrial shed), bankhosp (bank / hospital)`.
`COM_TYPES = shop, office, ind, bankhosp` (used for commercial-vs-residential decisions: parking %, basement %, lease residential/commercial auto-pick).

### 5.1 Flat (composite rate, col 8 × 1.8)

Inputs: area + unit; area kind (`bu` built-up / `cp` carpet / `sbu` super built-up); floor (0, 1, 2, 3+); age (years); lift (checkbox); top floor (checkbox); More: old tenancy, EWS, parking, terrace, basement, mezzanine, adjoining land.

```
built_up = area_sqm                     if kind = bu or sbu   (super built-up is treated as built-up)
         = area_sqm × 1.2               if kind = cp          ("Carpet 100 × 1.2 = built-up 120 sq m (para 4)")

size_factor (para 5)  : built_up ≤ 100 → 0.90 ;  101–200 → 1.00 ;  > 200 → 1.20
floor_factor (para 6) : without lift: ground 1.00, 1st 1.00, 2nd 0.95, 3rd+ 0.90
                        with lift   : 1.00 on every floor, except top floor → 0.95
                        (top-floor box has no effect without lift; floor rule already applies)

base_value   = built_up × flat_rate × size_factor × floor_factor
depreciation = built_up × CONS.rcc[u|r] × min(age × 1.2 %, 60 %)      (para 3)  ← on the construction part only
value        = base_value − depreciation + add-ons (§6)
```

Verified: 100 sq m, ground, age 0 → 100 × 34,650 × 0.9 × 1 = **₹31,18,500**. 150 sq m, age 20 → 51,97,500 − 150 × 14,850 × 24 % (= 5,34,600) = **₹46,62,900**. 150 sq m, 3rd floor, lift, top floor → × 0.95 = ₹49,37,625.

### 5.2 Shop (composite rate, col 10 × 2)

Inputs: area (bu / cp), floor (`0`, `1`, `2` = 2nd and above, `b` = basement), age, **has road frontage** (checkbox), **in mall / arcade / multiplex** (checkbox), More: parking, terrace, basement, mezzanine, adjoining land. No size factor.

```
factor (para 10):           with frontage   without frontage
   ground                       1.00            0.75
   1st                          0.75            0.70
   2nd and above                0.70            0.65
   basement (para 8)            0.80            0.80     (frontage / mall ignored)
   mall / arcade / multiplex    1.00 on any floor except basement (0.80)

value = built_up × shop_rate × factor − built_up × CONS.rcc × dep% + add-ons
```

### 5.3 Office (composite rate, col 9 × 1.5)

Floors 0 / 1 / 2+ → factor 1.00; basement → 0.80 (para 8). Depreciation on construction part as for flat. Add-ons at commercial percentages.

### 5.4 Bank / Hospital

Same inputs as office. **Ground and 1st floor → shop rate; 2nd floor and above → office rate; basement → office rate × 0.80.** (Verified: 150 sq m → 1,72,50,000 on ground/1st; 75,37,500 on 2nd; 60,30,000 in basement.)

### 5.5 Plot + construction (house / bungalow / building) — "composite by parts"

Inputs: plot/land area + unit; land use `lu2` (`res` open-land/NA-res rate, `com` NA commercial, `gres` gamtal res, `gcom` gamtal com, `agri` agri rate e.g. farmhouse); construction built-up area + unit; structure (`rcc`, `lb`, `semi`); location (`u` / `r`); age; stage (`done` complete, `ns` incomplete no slab = 50 %, `ws` incomplete with slab = 70 %); More: old tenancy, parking, terrace, basement, mezzanine.

```
land_value  = land_sqm × land_rate[lu2]                       (derived per §4 if absent; "agri" uses the irrigated rate)
cons_rate   = CONS[structure][location] × stage_factor        (1.00 / 0.50 / 0.70)
cons_value  = built_up_sqm × cons_rate
depreciation= cons_value × min(age × 1.2 %, 60 %)             (land is never depreciated)
value       = land_value + cons_value − depreciation + add-ons
```
Verified: 200 sq m × 70,000 + 150 × 14,850 = 1,40,00,000 + 22,27,500 = **₹1,62,27,500**; age 10 → −2,67,300.

### 5.6 Open plot / NA

Inputs: area; use (`res`, `com`, `ind`, `gres`, `gcom`). `value = area_sqm × rate[use]` (derived per §4). No size-based deductions were observed for residential, commercial or industrial plots up to 50,000 sq m.

### 5.7 Agri land

Inputs: area (any unit — acre, hectare, guntha, vigha typical); class (`irr`, `nonirr`, `kharaba`, `mineral`); "new / restricted tenure" checkbox (adds a tenure checklist note only — no change to value). `value = area_sqm × agri_rate[class]` (×2 of the 2011 figure, or derived 0.65/0.55 × NA res on NA-book rows). Working line prints the per-acre equivalent.

### 5.8 Agri → NA (land bought for non-agricultural purpose, para 16)

Inputs: area; purpose (`res` → open-land / NA-res rate, `ind` → industrial NA rate). **Industrial purpose with area > 10,000 sq m → 20 % deduction** (printed as a separate negative line; checklist says it applies only with the competent-authority order). No deduction for residential purpose.

### 5.9 Industrial shed

Land area × industrial land rate (col 11 × 2, or derived) + built-up × `CONS.indrcc|indsh[u|r]` × stage − depreciation on construction. Same structure as §5.5.

---

## 6. Add-ons (the "More…" section) — all verified

| Add-on | Residential (flat / house) | Commercial (`COM_TYPES`) | Rule | Working-line form |
|---|---|---|---|---|
| Covered parking | count × **8 sq m** × unit rate × **10 %** (or deed area × rate × 10 %) | count × 8 sq m × rate × **20 %** | para 13 | `Covered parking 2 × 8 sq m × ₹34,650 × 10%` |
| Open parking | count × 8 sq m × rate × **5 %** | count × 8 sq m × rate × **20 %** | para 13 | |
| Terrace area | area × rate × **40 %** | same | para 11 | |
| Basement area | area × rate × **40 %** | area × rate × **80 %** | para 8 | |
| Mezzanine area | area × rate × **70 %** | same | para 9 | |
| Adjoining open land | area × **open-land rate** × **30 %** | same | para 12 | `Adjoining open land 50 sq m × ₹70,000 × 30%` |
| Tenanted > 15 years (old tenancy) | **−20 %** of the market value so far (→ 80 %) | n/a (field not offered) | para 15 | separate negative line |
| EWS house under Govt scheme | no change to value; note: duty is on the allotment price entered as consideration | n/a | para 14 | bullet only |

"Unit rate" = the property's own composite rate **before** size/floor factors (e.g. ₹34,650 for the Ambawadi flat even when the flat itself is at × 0.9 × 0.9).

---

## 7. Document types and duty rules (`DOC_DEFAULTS`, 32 types)

Each type carries: `sd` (ad-valorem % of value) **or** `sdFix` (₹) **or** `slab` (a slab table); `rf` (% registration) **or** `rfFix` (₹), optional `rfMax`, `rfArea` (fee varies by area class); and `base` — what the value for duty is:

| `base` | Value for duty |
|---|---|
| `mv` | max( jantri value, consideration ) — "higher of jantri value and consideration" |
| `share` | max( jantri value × share %, consideration ) |
| `jv` | jantri value only (consideration ignored) |
| `deal` | consideration only ("purchase money") |
| `loan` | loan amount entered |
| `lease` | average annual rent (+ premium / deposit / tax, see §8) |

Groups and rules (all rates include the 40 % additional duty of Sec. 3A where it applies):

| Key | Document | Stamp duty | Registration fee | base | Notes printed by the page (paraphrased) |
|---|---|---|---|---|---|
| sale | Sale deed / Conveyance | 4.9 % | 1 % | mv | Art 20(a): 3.5 % + 40 %. If 1 % was already paid on a registered agreement with possession, fee table Note 10(1)(a) → ₹100 on the sale deed. |
| agrNo | Agreement to sell (no possession) | ₹300 | ₹100 | mv | Art 5(h); with possession it becomes a conveyance (Art 20 Expl. I). |
| agrPoss | Agreement to sell WITH possession | 4.9 % | 1 % | mv | Treated as conveyance; duty adjusted in later sale deed. |
| certSale | Certificate of sale (court / revenue auction) | 4.9 % | 1 % | **deal** | Art 17 — on the purchase money; blank consideration → ₹0. |
| exchange | Exchange deed | 4.9 % | 1 % | mv | Art 26 — on the property of greatest value. |
| giftFam | Gift — to family | 4.9 % | 1 % | mv | Art 28; page notes no lower rate / remission found. |
| gift | Gift — to others | 4.9 % | 1 % | mv | Art 28. |
| releaseF | Release — ancestral, family, Art 49(a) | ₹200 | ₹450 corporation / ₹300 municipality / ₹150 other (`rfArea`) | share | Only ancestral property among listed relatives. |
| release | Release — all other, Art 49(b) | 4.9 % | 1 % | share | On higher of consideration and market value of the share. |
| partition | Partition deed | **slab `art14`** (bond, no 40 %) | 1 % | share | Art 43 → Art 14 on the separated share(s), largest share left out. |
| settle | Settlement deed | 4.9 % | 1 % | mv | Art 52A(ii). |
| settleC | Settlement — religious / charitable | **slab `art6a`** | 1 % | mv | Art 52A(i): bond + 40 %. |
| will | Will | ₹0 | ₹100 | mv | Registration optional. |
| adopt | Adoption deed | ₹200 | ₹100 | mv | Art 3. |
| lease | Lease / rent / leave & licence | **`art30`** (§8) | 1 % | lease | Art 30 as amended 2025; Art 30A deleted. |
| leaseSur | Surrender of lease | ₹300 | ₹100 | mv | Art 55. |
| leaseTr | Transfer / assignment of lease | 4.9 % | 1 % | mv | Art 57. |
| mortNo | Mortgage WITHOUT possession | slab `art6a` | 1 %, **max ₹5,000** | loan | Art 36(b) = Art 6(1)(a) + 40 %; consortium cap ₹75 lakh + 40 %; collateral Art 36(c) ₹7,000. |
| mortPoss | Mortgage WITH possession | 4.9 % | 1 % | loan | Art 36(a). |
| eqMort | Equitable mortgage / deposit of title deeds | slab `art6a`; **half if repayable within 3 months** (`rep3`) | 1 %, max ₹5,000 | loan | Art 6(1) + 40 %. |
| chargeNo | Further charge (without possession) | slab `art6a` | 1 %, max ₹5,000 | loan | Art 27(b)(ii) + 40 %, on the further charge only. |
| reconv | Reconveyance / release of mortgage | ₹300 | ₹100 | mv | Art 48. |
| poaGen | POA — general, no power to sell | ₹300 | ₹100 | mv | Art 45(a)–(e),(h). |
| poaFam | POA — to sell, close family, no consideration | ₹300 | ₹100 | mv | Art 45(f)(ii)(a). |
| poaSale | POA — to sell, for consideration / non-relative | 4.9 % | 1 % | mv | Art 45(f)(i),(ii)(b); adjusted in later deed. |
| poaDev | POA — to developer / promoter | **3.5 %** | ₹100 | **jv** | Art 45(g); ₹100 if paid on the development agreement. |
| devAgr | Development agreement | **3.5 %** | ₹100 | **jv** | Art 5(ga). |
| firm | Partnership / LLP — property brought in | 4.9 % | 1 % | jv | Art 44(1)(b); cash capital 1 % max ₹10,000 extra. |
| firmDis | Partnership dissolution / retirement | 4.9 % | 1 % | jv | Art 44(3)(a); other cases ₹200. |
| trust | Declaration / revocation of trust | ₹300 | ₹100 | mv | Art 58. |
| cancel | Cancellation deed | ₹300 | ₹100 | mv | Art 16. |
| correct | Correction / rectification deed | ₹300 | ₹100 | mv | Art 5(h) if clerical; otherwise conveyance. |

`DOC_GROUPS` (UI grouping): Sale and agreement · Family · Lease · Loan and mortgage · Power of attorney and development · Partnership, trust, correction. Legacy keys `lease5/lease10/lease30` map to `lease`.

### 7.1 Slab tables (verified by probing)

**`art6a`** — Art 6(1)(a) as amended 2025, **including 40 %** (used by mortNo, eqMort, chargeNo, settleC):

| Value for duty | Rate | Cap |
|---|---|---|
| up to ₹1 crore | 0.35 % | ₹7,000 |
| ₹1 crore – ₹10 crore | 0.35 % | none |
| above ₹10 crore | 0.70 % | ₹21,00,000 |

(i.e. base 0.25 % / 0.25 % / 0.50 %, caps ₹5,000 / ₹15 lakh, × 1.4.) `rep3` → result ÷ 2.

**`art14`** — Art 14 bond **without** 40 % (used by partition):

| Value for duty | Rate | Cap |
|---|---|---|
| up to ₹1 crore | 0.25 % | ₹5,000 |
| ₹1 crore – ₹10 crore | 0.25 % | none |
| above ₹10 crore | 0.50 % | ₹15,00,000 |

Verified: ₹25,98,750 → ₹5,000; ₹7 Cr → ₹1,75,000; ₹21 Cr → ₹10,50,000; ₹700 Cr → ₹15,00,000.

### 7.2 Buyer / transferee

`buyer = m` (man, or man + woman jointly) → normal fee. `buyer = f` (only woman / women) → **registration fee ₹0**, printed as "Registration fee @ 0 — transfer to woman / women only (fee table Note 19)". Stamp duty is unchanged. Applies to every ad-valorem-fee document (verified on sale and gift).

### 7.3 Consideration handling (`deal`)

* `base = mv/share`: if consideration > jantri → "Value for duty — consideration (higher than jantri)"; else jantri value is used and a **deficit note** is printed: duty on the consideration vs duty on jantri, shortfall "recoverable under Sec 32A / 39 with penalty and interest".
* Consideration ≥ ₹50,00,000 → **TDS note**: 1 % (Income-tax Act 2025, Sec 393(1)) of the higher of consideration and stamp-duty value, Form 141, 20 % if seller has no PAN. Informational, not added to the total.
* Share % (`share`) multiplies the jantri value before comparison: "Value for duty — jantri value × 50% share".
* Duty already paid on agreement (`adv`) → line "Less: duty already paid on agreement" → "Stamp duty payable now".

---

## 8. Lease (Art 30) engine — verified

Inputs: monthly rent, term in months (hint "4.9 yrs = 58.8"), premium, security deposit, tax bill borne by tenant, rent increase % per year, total rent (auto), use (`auto` / `r` residential / `c` commercial; `auto` = residential for flat/house, commercial for `COM_TYPES`).

```
years          = term_months / 12
total_rent     = Σ yearly rent with annual escalation (e.g. 20,000/m, 36 m, 10 % → 2,40,000 + 2,64,000 + 2,90,400 = 7,94,400)
avg_annual     = total_rent / years                       (11 months → 2,20,000 / 0.92 = 2,40,000)
extras         = premium + security deposit + tax borne by tenant        (all treated as premium)

term < 1 yr      : fixed ₹700 (residential) / ₹1,400 (commercial)
1 – 5 yrs        : 1.4 % of avg_annual, min ₹1,400 res / ₹7,000 com
5 – 15 yrs       : 2.8 % of avg_annual, min ₹14,000
15 – 30 yrs      : 4.2 % of avg_annual, min ₹28,000
30 – 99 yrs      : 3.5 % of max(jantri value, consideration)      ← rent slabs no longer used
> 99 yrs         : 4.9 % of max(jantri value, consideration)
plus (slabs up to 30 yrs): 4.9 % × extras

registration fee = 1 % × (avg_annual + extras)            (verified: 2,40,000 + 5,00,000 → ₹7,400)
```

---

## 9. Office fees and extras (`OFFICE_DEFAULTS`)

```js
folio  : ₹20 per page
minpg  : 50 pages minimum           → page fee = max(pages, 50) × 20  (blank pages → ₹1,000)
endo   : ₹0 per endorsement         (placeholder "enter your office rate")
copy   : ₹50 per index / certified copy
scan   : ₹0, estamp : ₹0, other : ₹0   (placeholders)
```
`xsd` "Extra stamp paper — affidavit, indemnity (₹)" is added to **stamp** (total stamp duty line), `copies × 50` and page fee go to **registration & office fees**. Totals are shown as "Total stamp duty X · total registration & office fees Y" then "Total payable".

---

## 10. Rounding — the Henil Patel rule vs the official gARVI rule

What the Henil Patel page does (verified precisely):
1. Jantri value and every component line: computed at full precision, **displayed rounded to the nearest rupee** (28,97,181.3 → ₹28,97,181).
2. **Value for duty is rounded UP to the next ₹100 before any percentage is applied** (not displayed as rounded). Evidence: ₹14,03,325 → duty ₹68,767 = ceil(14,03,400 × 4.9 %); ₹11,53,845 → ₹56,542 and reg ₹11,539 (= 1 % of 11,53,900); ₹40,00,050 (consideration) → ₹1,96,005 / ₹40,001.
3. Stamp duty = ceil(rounded value × rate); registration = ceil(rounded value × 1 %).

**What the official gARVI calculators do (checked live on garvi.gujarat.gov.in, 25-12-2026) — use THIS in our build:**
* Stamp duty = **ceil( max(market value, consideration) × 4.9 % )** to the next rupee, **with no ₹100 step**: ₹14,03,325 → **₹68,763** (not 68,767); ₹11,53,845 → **₹56,539** (not 56,542); consideration ₹14,03,325 against MV ₹10,00,000 → ₹68,763 (higher figure taken).
* Registration fee = **ceil( value × 1 % )**: ₹14,03,325 → **₹14,034**.
* Slab caps and fixed amounts are applied after the percentage.

```python
import math
def stamp_duty(value, pct=4.9):          # official rule
    return math.ceil(value * pct / 100)
def reg_fee(value):
    return math.ceil(value * 0.01)
```
The ₹100 step on the Henil Patel page is therefore a **deviation from the Sub-Registrar's own figure** (it over-states duty by up to ₹5 and the fee by up to ₹1); our calculator must not copy it.

---

## 11. Multi-property deed ("+ Add another property to this deed")

Each added property stores its own jantri value (with its own row, type and factors). The result switches to "One deed · N properties": lines per property, **Combined jantri value = Σ**, "Consideration entered applies to the whole deed", value for duty = max(combined, consideration), then the normal duty/fee/office lines once. Verified: flat 31,18,500 + shop 28,50,000 = 59,68,500; consideration 80,00,000 → duty 3,92,000, reg 80,000.

---

## 12. Flags, checklist and the "Compare every document" table

### 12.1 Ashant Dhara (Disturbed Areas Act) — Ahmedabad only by number
* Ahmedabad city rows are matched against `ashant2023.json` by area name + city-survey ranges (`main`) or TP/FP (`annex`). Messages: "this number was not found, but parts of this area are in the list — confirm the society name and number with the Collector office", or a positive match. Notification 02/08/2023, in force to 01/08/2028.
* Other notified towns (e.g. Surat): "parts of this town are notified · period extended to 31/07/2031 · the number is not checked here".
* Per document: "Permission is needed for this document (Section 2(e) and Section 5)" for sale, gift (also family), exchange, lease (no minimum period), possession under agreement / POA, redevelopment with later transfer; **not needed** for mortgage to bank (Sec 9), own-use redevelopment (6B), notified rehabilitation schemes (6A); **"not named in the Act — ask the Collector"** for will/inheritance, release, partition/family settlement, auction certificate, trust and partnership deeds. Penalty text: transfer void (Sec 5), 3–5 years + fine ₹1 lakh or 10 % of jantri value (Sec 6D).

### 12.2 Checklist items (per property type)
* Every TP/FP row: *Town Planning scheme* — verify O.P./F.P. correspondence, F-form, betterment charges (AUDA/AMC/GUDA).
* flat / shop / office / bank: *Documents* — BU permission, society NOC & share certificate, latest tax bill, title chain.
* plot / house / ind: *Evidence to attach (Form I, entry 11)* — NA order / layout / tax bill / property card; approved plan, BU or tax bill (Notification 30/05/2023).
* agri / agri2na: *Tenure* — old/new tenure; new tenure needs Collector permission + premium on current jantri. agri2na adds *NA permission* — Sec 63AA order; industrial > 10,000 sq m 20 % deduction only with the order.
* Depreciation bullet always adds: proof of age = BU / completion certificate, else municipal tax bill (*vera pavti*).

### 12.3 Compare table
For the current property the page lists every `mv/share/jv`-based document with its stamp, registration and total (lease, loan and auction documents excluded: "need their own figures").

---

## 13. Search / location behaviour (what the lookup layer does)

* One box accepts `"<village> <number>"` in English or Gujarati; also `"<area> tp 21 fp 25"` / `"tps-10 fp 12"`. Tokens are split into words and numbers; `tp`/`tps` prefixes mark a T.P. number, `fp` an F.P. number, `cs` a city-survey number; a bare number is matched as survey / block / F.P. / C.S. according to the row's col 5.
* Phonetic + typo-tolerant matching in both scripts (functions `guSound`, `sndCost`, `typoCost`, `similar`) with a "Similar names" list; Gujarati aliases (`GUALIAS`); an "AMC / Corporation" style right-hand hint shows taluka · district and the books available.
* "Find no. N in all K matching areas" runs the number across every same-named place; the result header reads e.g. "AMRAIWADI- FINAL T.P.S NO - 27 · AMC — 2 rows with F.P. no. 292 · show all 8"; when several zones contain the number the user must pick the zone card.
* A row card shows: book badge (Corporation / Nagarpalika / Agriculture / NA land), T.P. no., number list with the hit highlighted, "All numbers ▾", rate chips (current ₹/sq m, per-acre for agri, "GR para N" for derived), and the hint that flat/office/shop rates exist only in urban value zones.
* Step-by-step alternative: District → Taluka → Village/area → Kind of number (Any / Survey-block / F.P. / City survey) → Number → Show.
* On pick, a "Check this is your property" box echoes village, taluka/district, T.P., zone, number and "Jantri book <name>, page <col 21>", plus whether the row lists F.P. nos. (use Form F / part plan) or survey nos. (use the 7/12).

---

## 14. End-to-end pseudocode

```python
def jantri_value(row, p):                       # p = property inputs
    R = current_rates(row)                      # cols × MULT, then derived per §4
    if p.type in ('flat','shop','office','bankhosp'):
        bu   = to_sqm(p.area, p.unit) * (1.2 if p.kind == 'cp' else 1)
        rate = {'flat':R.flat,'shop':R.shop,'office':R.office,
                'bankhosp': R.shop if p.floor in ('0','1') else R.office}[p.type]
        f = 1
        if p.type == 'flat':   f = size_factor(bu) * floor_factor(p.floor, p.lift, p.top)
        if p.type == 'shop':   f = shop_factor(p.floor, p.frontage, p.mall)      # basement 0.8
        if p.type in ('office','bankhosp') and p.floor == 'b': f = 0.8
        base = bu * rate * f
        dep  = bu * CONS['rcc'][p.loc] * min(p.age*0.012, 0.6)
        return base - dep + add_ons(p, unit_rate=rate, commercial=p.type != 'flat', open_land=R.open)
    if p.type in ('house','ind'):
        land = to_sqm(p.land) * land_rate(R, p.land_use or 'ind')
        cons = to_sqm(p.bu) * CONS[p.structure][p.loc] * {'done':1,'ns':.5,'ws':.7}[p.stage]
        return land + cons - cons*min(p.age*0.012,0.6) + add_ons(...)
    if p.type == 'plot':    return to_sqm(p.land) * land_rate(R, p.use)
    if p.type == 'agri':    return to_sqm(p.land) * agri_rate(R, p.cls)
    if p.type == 'agri2na':
        v = to_sqm(p.land) * (R.na_ind if p.use=='ind' else R.open)
        if p.use=='ind' and to_sqm(p.land) > 10000: v *= 0.8
        return v

def duty_and_fees(doc, jv, d):                  # d = document inputs
    D = DOC_DEFAULTS[doc]
    base = {'mv':    max(jv, d.deal), 'share': max(jv*d.share/100, d.deal), 'jv': jv,
            'deal':  d.deal, 'loan': d.loan, 'lease': lease_base(d)}[D.base]
    v = ceil100(base)
    sd = (D.sdFix if 'sdFix' in D else slab(D.slab, v) if 'slab' in D else ceil(v*D.sd/100))
    if doc == 'eqMort' and d.rep3: sd /= 2
    sd -= d.adv                                                   # duty already paid on agreement
    rf = 0 if d.buyer == 'f' and 'rf' in D else (D.rfFix if 'rfFix' in D else min(ceil(v*0.01), D.get('rfMax', inf)))
    office = max(d.pages or 0, 50)*20 + (d.copies or 0)*50
    return dict(value=v, stamp=sd + d.xsd, reg=rf, office=office, total=sd + d.xsd + rf + office)
```

---

## 15. Worked examples (all verified against the live page)

| # | Input | Jantri value | Duty | Reg | Total |
|---|---|---|---|---|---|
| 1 | Ambawadi TP21 zone 21/1, flat 100 sq m built-up, ground, no lift, age 0, sale, man | 100 × 34,650 × 0.9 = ₹31,18,500 | ₹1,52,807 | ₹31,185 | + ₹1,000 pages = ₹1,84,992 |
| 2 | same flat, 150 sq m, age 20 | 51,97,500 − 5,34,600 = ₹46,62,900 | ₹2,28,483 | ₹46,629 | ₹2,76,112 |
| 3 | same, 150 sq m, consideration ₹60 L | ₹51,97,500 (duty on 60 L) | ₹2,94,000 | ₹60,000 | ₹3,55,000 (+ TDS note ₹60,000) |
| 4 | same, woman buyer | ₹51,97,500 | ₹2,54,678 | ₹0 | ₹2,55,678 |
| 5 | Shop 150 sq m ground with frontage, Ambawadi | 150 × 1,15,000 = ₹1,72,50,000 | ₹8,45,250 | ₹1,72,500 | ₹10,18,750 |
| 6 | House: plot 200 sq m res + 150 sq m RCC urban | ₹1,62,27,500 | — | — | — |
| 7 | Sangasar (Barwala) row 194, agri irrigated 1 ha | 10,000 × 122 = ₹12,20,000 | — | — | — |
| 8 | Sangasar NA-book row, open plot commercial 1,000 sq m | 1,000 × 440 (2 × 220, para 17) = ₹4,40,000 | — | — | — |
| 9 | Lease 20,000/m, 36 m, residential, premium ₹5 L | — | 3,360 + 24,500 = ₹27,860 | ₹7,400 | — |
| 10 | Mortgage without possession, ₹2 Cr | — | ₹70,000 (0.35 %) | ₹5,000 (cap) | — |
| 11 | Partition, jantri ₹51,97,500, 50 % share | value ₹25,98,750 | ₹5,000 (cap) | ₹25,988 | — |

---

## 16. Verification against the GR of 13-04-2023 (done 25-12-2026)

The GR and its annexed *Guidelines for implementation of the Jantri (ASR) — 2023* were read in full (see `GR_13042023_JANTRI_2023_GUIDELINES.md`). Every rule the Henil Patel calculator applies traces to the GR exactly:

| Calculator rule | GR source | Verdict |
|---|---|---|
| Multipliers land ×2, flat ×1.8, office ×1.5, shop ×2 | Resolution 2(ક), 2(ખ) | ✔ exact |
| `CONS` table (14,850 / 13,650 …) and "construction × 1" | Resolution 2(ગ): 2011 guideline construction rates × 1.5 → the 2023 table in Guidelines para 2(અ) | ✔ exact (the table *is* the ×1.5 result) |
| Stage 50 % / 70 % | para 2(બ) | ✔ |
| Depreciation 1.2 %/yr, cap 60 %; tax bill as proof of age | para 3 | ✔ |
| Carpet × 1.2 | para 4 | ✔ |
| Flat size −10 % / nil / +20 % | para 5 | ✔ |
| Floor 95 % / 90 %, top floor with lift 95 % | para 6 | ✔ |
| Bank / hospital: G+1 shop, above office | para 7 | ✔ (GR adds *nursing home*) |
| Basement 40 % / 80 % | para 8 | ✔ |
| Mezzanine 70 % | para 9 | ✔ |
| Shop 100/75/70 and 75/70/65, mall no cut | para 10 | ✔ |
| Terrace 40 % | para 11 | ✔ |
| Adjoining land 30 % of open-land rate, composite-rate properties only | para 12 | ✔ |
| Parking 10/5 % res, 20/20 % com, 8 sq m per car | para 13 | ✔ but see gap 3 below |
| EWS → duty on allotment price | para 14 | ✔ |
| Tenanted > 15 yrs → 80 %, residential only | para 15 | ✔ |
| Agri→NA: open-land rate; industrial NA rate; >10,000 sq m −20 % | para 16 | ✔ (the 20 % cut is unconditional in the GR text once the land is bought for industry under permission; the order copy is an annexure requirement, not a condition of the rate) |
| Derived NA com ×2 / ind ×1.5 from NA res | para 17 | ✔ |
| Derived NA res ×1.5 / ind ×2 / com ×2.5 from max(irrigated, non-irrigated) | para 18 | ✔ |
| Derived irrigated ×0.65 / non-irrigated ×0.55 from NA res | para 19 | ✔ |
| Missing number → zone map; not in zone → DILR; two zones → higher; zone without rate → adjoining highest; new village → old village | paras 20, 21, 22, 23, 26 | ✔ as advisory messages only |

**Open items that the GR settles:** `ERA` / `FORMULA` constants are presentation strings only (the "(2011 ₹19,250 × 1.8)" labelling follows Resolution point 2); urban vs rural construction rate = the *area* the property is in (para 2(અ) "શહેરી / ગ્રામ્ય વિસ્તાર") — default **urban for Corporation and Nagarpalika books, rural for the two Rural books**, user-overridable; the Agri→NA 20 % deduction stays automatic with an "annex Sec 63 order" flag.

**Still open (not decided by the GR):** the Art 49(a) release fee by area class (₹450 / ₹300 / ₹150 — book vs page mapping); the exact Ashant Dhara matching algorithm. The ₹100-step question is closed: the official calculators use no such step (§10, §18).

## 17. What our calculator must add — rules in the GR that the Henil Patel page does not implement — **[PENDING for build]**

1. **Para 24 — survey number inside a T.P. final plot with no F.P. rate → use the survey-number rate.** Not implemented there. **Directly relevant to Dholera (DSIRDA T.P. schemes): the 2011 book has no F.P. rates for Dholera, so every Dholera F.P. must be valued through its original survey number.** Build: F.P. → constituent survey number(s) map (from the DTPS Form F / the VF-7 "old survey no." column) → survey-row rate.
2. **Para 25 — if a zone's agricultural rate is higher than its NA rate, swap them.** Not implemented there. Build: after deriving `R`, `if max(irr, nonirr) > na_res: swap`.
3. **Para 13 minimum 8 sq m per car** — a deed area below 8 sq m must still be charged on 8 sq m. The page takes the deed area as typed; **[PENDING]** not verified below 8 sq m. Build: `area = max(deed_area, 8)` per car.
4. **Para 7 "nursing home"** — add to the Bank / Hospital type label.
5. **Para 16 forest-land cases** (industrial rate on allotment; agricultural rate on land given back for afforestation) — add as a land-use option under Open plot / Agri→NA.
6. **Para 14 Section 9 exemptions** — hook for notified remissions (e.g. women's / affordable-housing orders) rather than a hard-coded note.
7. **Para 22 two zones → higher** — the page shows both zone cards and leaves the choice to the user; build: when a number matches two rows of the same village, pre-select the higher and say why.
8. **Old → new survey mapping** (re-survey / promulgation numbers such as Sangasar R.S. 465 = old 75/11 P2) — the single biggest accuracy gap for the Dholera, Dhandhuka and Bavla work: without it the lookup fails or the user picks the wrong row. Build a per-village mapping table (VF-7 old-survey column; DILR promulgation sheets) in front of the 2011 lookup, and show both numbers on the result.
9. **Para 26 new villages** — the page only prints advice; build a carved-out-village alias table (e.g. Haripura ← Khadol) so the search lands on the old village automatically.
10. **Para 20 / 21 zone maps** — store the value-zone polygon or at least the zone's full number range per village so that an omitted number is resolved automatically instead of by a message.

11. **Rounding** — compute duty and fee the official way (§10): ceil to the rupee, no ₹100 step.
12. **Data source** — parse the official gARVI PDFs (§18) rather than re-using the third-party JSON; keep the book page number per row so the result can cite "ASR-2011, Rural-Agriculture, Ahmedabad, p. 54".
13. **Document list** — adopt the official 100-article list from the gARVI stamp-duty calculator, including the 2025 Art 6 split (6(1)(a)(i)/(ii), 6(1)(b), 6(2)(i)/(ii)) and 27(b)(ii)(a)/(b).

The 2011-book / old-survey-number limitation (§4) is inherent to the data, not a bug; items 1, 8 and 9 are how we remove it — and §18 shows the government's own tool has the same gap.

---

## 18. Official sources verified on gARVI (garvi.gujarat.gov.in, checked 25-12-2026 from the office PC)

**Regime in force.** The official "Jantry rate" page (`/ViewJantri_New.aspx`, site last updated 23-12-2026) is still headed *ANNUAL STATEMENT OF RATE – 2011* with the note that, under the Revenue Department GR of 04/02/2023, the rates fixed in the Jantri-2011 effective 18/04/2011 are taken at **two times** — i.e. the 2011 book + the 2023 GR multipliers remain the law. The **Draft Jantri 2024** exists only as an objections/suggestions GR dated 20-11-2024 (`/Download/HelpFile/Jantri2024 Vandha Suchan GR 20.11.2024.pdf`) and has not been brought into force. The official copy of the 2023 guidelines is `/PDF/GR_Jantry_2023.PDF` (identical to the GR in `GR_13042023_JANTRI_2023_GUIDELINES.md`).

**Primary data — the printed books as PDFs.** The viewer is a tree District → book → PDF (served via an ASP.NET postback that redirects to a static file). URL pattern, confirmed for Ahmedabad:

| Book | URL | Pages | Columns (all ₹ per sq m unless stated) |
|---|---|---|---|
| Corporation / Authority ("AMC - Corporation, AUDA-REVENUEandTP") | `/PDF/Corp/AHMEDABAD.pdf` | 733 | Value zone · Open land (ખુલ્લા પ્લોટ) · Land+construction: Residential flat/apartment · Office · Shop · Open plot (industrial) · Agri irrigated (પિયત) · Agri non-irrigated (બીન પિયત); then the F.P. / C.S. number list "… and all other plots included in the zone boundary" |
| Nagarpalika | `/PDF/NP/AHMEDABAD.pdf` | 157 | same eight columns; zones like W/0/1; City Survey No. lists |
| Rural – Agriculture | `/PDF/RURAL/AHMEDABAD-AGRI.pdf` | 1,431 | per village: Survey nos. · બિનપિયત (non-irrigated) · પિયત (irrigated) · બિનખેડાણપાત્ર ખરાબા · ખનિજ તત્વોવાળી · remark; figures printed as **₹ per acre with ₹/sq m in brackets**, e.g. `117360/- (29/-)` |
| Rural – Non-Agriculture | `/PDF/RURALNA/AHMEDABAD-NA.pdf` | 782 | per village header: **ગામતળ રહેણાંક** and **ગામતળ વાણિજ્ય** rates; rows: Survey nos. · બીનખેતી જમીન: રહેણાંક · વાણિજ્ય · ઔદ્યોગિક · ખનિજ તત્વોવાળી · remark |

Every row header reads "ASR – 2011 Final · તા.૧૮/૦૪/૨૦૧૧ ના સરકારશ્રીના મહેસુલ વિભાગના ઠરાવ અન્વયે અમલ માં આવેલ જંત્રી". These columns are exactly cols 7–13 (urban) and 12–20 (rural) of the Henil Patel JSON (§2.2), so **our dataset should be parsed from these official PDFs**, district by district (the other 25 districts follow the same pattern with their 2011 district name), and the Henil Patel JSON used only as a cross-check.

**Official stamp-duty calculator** (`/FrmStampDutyCalculation_New.aspx`): a 100-entry article list (Schedule I as amended — e.g. 5(g(a)) development agreement, 6(a)/6(b), 20(a)/(aa)/(b)/(c)/(d), 27(b)(ii)(a) up to ₹10 crore and (b) above, 30(a)/(b)/(c)/(A)/(d), 36(a)/(b)/(c), 44(1)(a)/(b)/(c), 44(2), 44(3)(a)/(b), 45(a–e)/(f)/(f(ii)(a))/(f(ii)(b))/(g)/(h), 48(A) record of transaction, 49(a)/(b), 52(A(i))/(A(ii))/(B(i))/(B(ii)), 56(a–d), 58(a)/(b)). For 20(a) it takes Market value + Consideration and returns duty on the higher at 4.9 %, rounded up to the rupee (see §10). Use its article list as the canonical list for our document dropdown.

**Official registration-fee calculator** (`/FrmRegistrationfeeCalculation_New.aspx`): 91 articles; its Art 6 entries are already the **2025 wording** — 6(1)(a)(i) deposit of title deeds repayable after 3 months up to ₹10 crore, 6(1)(a)(ii) exceeding ₹10 crore, 6(1)(b) repayable within 3 months, 6(2)(i)/(ii) pledge/hypothecation of movables up to / over ₹10 crore. For 20(a): consideration ₹14,03,325 → fee **₹14,034** (ceil of 1 %). No women's-exemption toggle on this screen (the exemption is applied from the party's gender at registration).

**Official "View Property Value" modal** (inside the stamp-duty calculator): District (current 34 districts incl. Botad, Morbi, Dev Bhumi-Dwarka, Gir Somnath, Mahisagar, Arvalli, Chhotaudepur, Vav-Tharad) → Taluka → Village → type (T.P/F.P-URBAN, City Survey-URBAN, Survey-URBAN, Block-URBAN, RURAL) → land type → survey/F.P. dropdown → shows j1 (composite/primary 2011 rate), j2 (open-land 2011 rate), c1 (construction rate 2011, e.g. 9,900 RCC), value zone → construction type, level (finished / with slab 70 % / without slab 50 %), shop frontage, bank/hospital/nursing-home/coaching/library, lift, top floor → floor-wise built-up with construction year (depreciation), mezzanine, basement, open land near the property, terrace, open / closed parking → market value, stamp duty, registration fee. **It is not a dependable reference:** for Ambawadi T.P. 21 F.P. 25 it returned j1 = 19,250 / j2 = 35,000 correctly, but once a construction type is chosen it values a flat at the *construction* rate (9,900 × 90 %) instead of the composite rate, shows 2011-basis figures, and doubles construction cost inconsistently with the 13/04/2023 GR. Treat it as a lookup aid for j1/j2/zone only.

**Dholera in the official system.** The modal lists taluka "Dholera" with 34 villages (Aambali, Anandpur, Bavliyarai, Bhadiyad, Bhangadh, Bhimtalav, Buranpura, Cher, Dhanala, Dholera, Ganf, Gogla, Gorasu, Hebatpur, Kadipur, Kamatalav, Kamiyana, Kasindra, Khun, Mahedevpura, Mingalpur, Mundi, Navagam, Ottariya, Panchi, Pimpali, Rahtalav, Sandhidha, Sangasar, Shela, Sodhi, Valinda, Zankhi), but under "Dholera → SANGASAR" the survey list is only *Gamtal / 0-Others* and j1 = 0; under "BARWALA → SANGASAR" all 340 old survey numbers are listed. So the government's own tool also keys Dholera land to the 2011 taluka and old survey numbers — the new → old mapping layer in §17 is unavoidable and is where our site can be better than both.

## 19. Legal references cited by the page (for cross-checking)

Gujarat Stamp Act 1958, Schedule I: Art 3, 5(h), 5(ga), 6(1)(a) (as amended 2025), 14, 16, 17, 20(a) & Expl. I, 26, 27(a)/(b), 28, 30 (as amended 2025; 30A deleted), 36(a)/(b)/(c), 43, 44(1)(b)/(3), 45(a)–(h), 48, 49(a)/(b), 52A(i)/(ii), 55, 57, 58; Sec 3A (40 % additional duty); Sec 32A / 39 (deficit). Registration fee table: Art 4(A), Art 5, Note 10(1)(a), Note 19 (women). Jantri GR SPT-122023-20.H.1 dated 13-04-2023; 2011 jantri guideline paras 1(1), 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20–23, 26. Disturbed Areas Act (Gujarat Prohibition of Transfer of Immovable Property…) Secs 2(e), 5, 6A, 6B, 6D, 9; Ahmedabad notification 02/08/2023. Income-tax Act 2025 Sec 393(1) (TDS 1 %, Form 141). Notification 30/05/2023 (Form I evidence).

*Estimate-only disclaimer on the source page: the Sub-Registrar decides the final value, duty and fee; rates come from the printed jantri books and the printed page should be checked before paying.*
