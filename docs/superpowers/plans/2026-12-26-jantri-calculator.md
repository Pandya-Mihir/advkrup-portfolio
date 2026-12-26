# Jantri and Stamp Duty Calculator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `/jantri-calculator` page that finds any Gujarat property in our own ASR-2011 data, values it at the current jantri, and computes stamp duty, registration fee and office charges for 32 document types, with Dholera final plots valued under GR para 24.

**Architecture:** A build script turns `reference/jantri/parsed/` into compact static JSON in `public/jantri/` (one place index plus one file per district). A pure TypeScript engine in `lib/jantri/` does every calculation and returns figures with their working lines. A client component renders the four steps. There is no server code.

**Tech Stack:** Next.js 16.2 App Router, React 19, Tailwind 4, TypeScript; tests use `node --test` with type stripping (Node 26).

**Spec:** `docs/superpowers/specs/2026-12-26-jantri-calculator-design.md`. Its rule sources are `docs/jantri/henil-patel-calculator-analysis.md` (cited as **A §n**) and `docs/jantri/GR_13042023_JANTRI_2023_GUIDELINES.md` (cited as **GR para n**).

## Global Constraints

- Read the relevant guide in `node_modules/next/dist/docs/` before writing any page or component code (AGENTS.md: this Next.js has breaking changes).
- `lib/jantri/*.ts`:
  - pure TypeScript with no React and no runtime dependencies;
  - import siblings by relative path with the `.ts` extension (`import { MULT } from "./rules.ts"`), never `@/`, so `node --test` runs them.
- Tests live in `tests/jantri-*.test.ts` and use `node:test` and `node:assert/strict`, as `tests/nav.test.ts` does. Run all with `npm test`.
- Rounding: duty = `ceilRupee(value × rate)` and fee = `ceilRupee(value × 0.01)`.
  - There is **no ₹100 step**.
  - Slab caps and fixed amounts apply after the percentage.
  - `ceilRupee` rounds to paise before taking the ceiling, so float noise cannot add a rupee.
- Multipliers on 2011 rates: land, agricultural, NA and gamtal ×2; residential flat ×1.8; office ×1.5; shop ×2. Construction uses the 2023 table (A §3.1) ×1.
- Derived rates are rounded to the nearest rupee per sq m, as in A §4 (0.65 × 1,206 = 784).
- No new npm dependencies, in the site or in `scripts/jantri/`.
- Never fetch, copy or ship the competitor's code, JSON or wording. Their numbers in A are test expectations only.
- The page carries `noindex` and is left out of the navbar, sitemap and Services page until every owner item in `rules.ts` is confirmed (Task 12).
- Page credit line, verbatim: "Rates: Annual Statement of Rates 2011 (GARVI, Government of Gujarat), at the multipliers of GR STP-122023-20-H.1 dated 13-04-2023. An estimate; the Sub-Registrar decides the value, duty and fee."
- Commit after each task on branch `jantri-calculator`. Never push.

## Review Focus

1. A value × rate that lands exactly on a whole rupee, e.g. ₹1,00,000 × 4.9 %, must give ₹4,900, not ₹4,901 from float noise. Test in Task 2.
2. Blank, zero or negative areas and a blank consideration give a value of 0 and a message, never `NaN` or a negative duty. Tests in Tasks 6 and 7.
3. Numbers typed with spaces, lower case, a trailing dot or Gujarati digits ("૧૯૪") match like "194". Test in Task 4.
4. A district file that fails to load shows a retry message, not a blank step. Check in Task 10.
5. Money in Indian grouping, ₹1,62,27,500, and areas over 1,00,000 sq m format correctly. Test in Task 2.

---

### Task 1: Data model and data build

**Files:**
- Create: `lib/jantri/types.ts`, `lib/jantri/data.ts`, `scripts/jantri/build.mjs`, `public/jantri/index.json`, `public/jantri/d/<DISTRICT>.json` (26 files, generated)
- Modify: `scripts/jantri/README.md` (add the build step)
- Test: `tests/jantri-data.test.ts`

**Interfaces:**
- Produces, in `types.ts`:
  ```ts
  export type Book = "corp" | "np" | "agri" | "na";
  export type RateKey = "openLand" | "flat" | "office" | "shop" | "industrial"
    | "agriIrrigated" | "agriNonIrrigated" | "kharaba" | "mineral"
    | "naResidential" | "naCommercial" | "naIndustrial" | "naMineral"
    | "gamtalResidential" | "gamtalCommercial";
  export type Rates = Partial<Record<RateKey, number>>;
  export type NumberKind = "city-survey" | "fp" | "block" | "plot" | "survey" | null;
  export type Category = "general" | "district-road" | "highway" | null;
  export type Row = { id: number; book: Book; taluka: string; area: string; tp: number | null;
    zone: string; kind: NumberKind; numbers: string; others: boolean; rates: Rates; // 2011 ₹/sq m
    category: Category; page: number };
  export type Place = { district: string; book: Book; taluka: string; area: string;
    tp: number | null; first: number; count: number };
  export type DistrictData = { district: string; rows: Row[];
    gamtal: Record<string, { residential?: number; commercial?: number }> }; // key `${taluka}|${area}`
  export type Line = { text: string; amount?: number; para?: string };
  ```
- Produces, in `data.ts`: `decodeIndex(json: unknown): Place[]` and `decodeDistrict(json: unknown): DistrictData`.
- File formats (`build.mjs` writes them, `data.ts` reads them). Book index order: `["corp","np","agri","na"]`.
  - `index.json`: `{"v":1,"places":[[district, bookIdx, taluka, area, tp|null, first, count], …]}`
  - `d/<DISTRICT>.json`: `{"v":1,"district":…,"rows":[[bookIdx, taluka, area, tp|null, zone, kind|null, numbers, others0or1, rates, category|null, page], …],"gamtal":{…}}`
  - `rates` holds only the keys present, with 2011 values. A row's `id` is its array index.
  - `DISTRICT` is the prefix of the parsed book name (`AHMEDABAD`, `PANCHMAHAL`, …).
  - Rows are grouped by place, so `first`/`count` address a contiguous slice.

- [ ] **Step 1: Write the failing test** `tests/jantri-data.test.ts`. It reads the files from disk with `fs` and decodes them with `data.ts`. Assertions:
  - Ahmedabad `corp` row, area `AMBAWADI- FINAL T.P.S NO - 21`, zone `21/1`: `tp === 21`, `kind === "fp"`, rates `{openLand:35000, flat:19250, office:33500, shop:57500, industrial:30500, agriIrrigated:20500, agriNonIrrigated:19650}`, `page === 1`.
  - Ahmedabad `agri` row in BARWALA / SANGASAR whose numbers contain `194`: `{agriNonIrrigated:59, agriIrrigated:61}`, page 54.
  - Ahmedabad `na` row in BARWALA / SANGASAR with `category:"general"`: `naResidential === 110`.
  - `gamtal["BARWALA|SANGASAR"]` is `{residential:170, commercial:225}`.
  - The SANGASAR NA rows contain no row with `category === null` and empty rates: the continuation `291, 292, 298` has been merged into the district-road row above it.
  - Every index place's slice `rows.slice(first, first+count)` has the place's book, taluka and area.
  - The index has `agri` places for DHANDHUKA/AAMBALI, DHANDHUKA/MAHEDEVPURA and BARWALA/`HEBATPUR(DEVPARA)`.
  - Sizes: `zlib.gzipSync(index.json).length < 300_000`; every district file gzipped `< 3_000_000`.
  - Total row count over all district files is 633,718, minus the merged continuation rows (the test reads the merge count from `public/jantri/build-report.txt`).
- [ ] **Step 2: Run** `node --test tests/jantri-data.test.ts`. Expected: FAIL (files missing).
- [ ] **Step 3: Write `scripts/jantri/build.mjs`** (plain Node ESM, reading `reference/jantri/parsed/*.json`). It must:
  - map parsed keys to `RateKey`:
    - urban `openLand…agriNonIrrigated` → same names;
    - agri `irrigated` → `agriIrrigated`, `nonIrrigated` → `agriNonIrrigated`, `kharaba` → `kharaba`, `mineral` → `mineral`;
    - NA `residential`/`commercial`/`industrial`/`mineral` → `naResidential`/`naCommercial`/`naIndustrial`/`naMineral`;
  - map the book from the file name (`AMC-Corporation…`/`Corporation` → corp, `Nagarpalika` → np, `Rural-Agriculture` → agri, `Rural-Non-Agriculture` → na);
  - parse `tp` from the area with `/T\.?\s*P\.?\s*S\.?\s*NO\.?\s*-?\s*(\d+)/i`, else null;
  - merge continuation rows: a row with `category === null`, no rates and not `others`, directly after a row of the same book, taluka and area. Append its numbers to that row with ", ", drop it, and log it;
  - write `public/jantri/build-report.txt` with: the merge count and each merged row (book, village, page); every number token containing `TO` that does not parse as `<int> TO <int>`; and the byte sizes, raw and gzipped.
- [ ] **Step 4: Check five merges by eye.** Render five merged rows' pages with `/private/tmp/claude-501/-Users-thousandsunny-WorkSpace-Project-Website-KrupalPortFolio/af97d4de-ce59-4b11-a671-75852c358200/scratchpad/renderpage <pdf> <page> <out.png>` (or any PDF viewer) and confirm each continuation belongs to the row above. If any does not, narrow the merge rule and ledger a Ruling.
- [ ] **Step 5: Implement `data.ts`**, run `node scripts/jantri/build.mjs`, then `node --test tests/jantri-data.test.ts`. Expected: PASS. If a size limit fails, shorten the encoding (for example per-district key tables) rather than raising the limit, and ledger it.
- [ ] **Step 6: Add the build step to `scripts/jantri/README.md`, then commit** `lib/jantri/types.ts lib/jantri/data.ts scripts/jantri/build.mjs scripts/jantri/README.md public/jantri tests/jantri-data.test.ts` with the message "Jantri data: compact per-district rate files and place index for the calculator".

### Task 2: Rules, units and formatting

**Files:**
- Create: `lib/jantri/rules.ts`, `lib/jantri/format.ts`
- Test: `tests/jantri-rules.test.ts`

**Interfaces:**
- Produces, in `rules.ts`, with a source comment on every entry (GR para, Schedule I article, or "A §n — owner item k"):
  - `MULT = { land: 2, resFlat: 1.8, office: 1.5, shop: 2, cons: 1 }`
  - `CONS: Record<"rcc"|"lb"|"semi"|"indrcc"|"indsh", { u: number; r: number }>`, values from A §3.1
  - `STAGE = { done: 1, ns: 0.5, ws: 0.7 }`, `DEPRECIATION = { perYear: 0.012, cap: 0.6 }`, `CARPET = 1.2`
  - `UNITS: Record<"sqm"|"sqft"|"sqyd"|"acre"|"hectare"|"guntha"|"vigha", number>`, values from A §3.2, and `type UnitKey = keyof typeof UNITS`
  - `type DocKey`: the 32 keys of A §7 (`sale`, `agrNo`, … `correct`)
  - `DOCS: Record<DocKey, DocRule>`, rows from A §7, where `DocRule = { article: string; sd?: number; sdFix?: number; slab?: "art6a" | "art14" | "art30"; rf?: number; rfFix?: number; rfMax?: number; rfArea?: { corp: number; np: number; rural: number }; base: "mv" | "share" | "jv" | "deal" | "loan" | "lease"; group: string }`
    - `releaseF.rfArea = { corp: 450, np: 300, rural: 150 }` (owner item 4)
  - `SLABS`, from A §7.1: `art6a` = ≤₹1 Cr 0.35 % cap ₹7,000; ₹1–10 Cr 0.35 % no cap; >₹10 Cr 0.70 % cap ₹21,00,000. `art14` = 0.25 % cap ₹5,000; 0.25 %; 0.50 % cap ₹15,00,000.
  - `LEASE`, from A §8; `OFFICE = { perPage: 20, minPages: 50, perCopy: 50 }`; `TDS = { threshold: 5_000_000, rate: 0.01 }`
  - `OWNER_ITEMS: { id: number; text: string; confirmed: boolean }[]`: the design's items 1–8, all `confirmed: false`
  - `ALL_CONFIRMED: boolean`
  - `DEFAULTS = { dholeraLandClass: "open" as "open" | "agri", multiSurvey: "highest" as "highest" | "split" }`
- Produces, in `format.ts`: `ceilRupee(x: number): number`, `formatINR(n: number): string` (rounds to the rupee, Indian grouping, "₹" prefix), `formatArea(sqm: number): string` (2 dp), `toSqm(area: number, unit: UnitKey): number`.

- [ ] **Step 1: Write the failing test.** Assertions:
  - `ceilRupee(100000 * 0.049) === 4900` (Review Focus 1)
  - `ceilRupee(1403325 * 0.049) === 68763`
  - `ceilRupee(1403325 * 0.01) === 14034`
  - `ceilRupee(1153845 * 0.049) === 56539`
  - `formatINR(16227500) === "₹1,62,27,500"`, `formatINR(999) === "₹999"`, `formatINR(2897181.3) === "₹28,97,181"`
  - `toSqm(1000, "sqft")` ≈ 92.90304; `toSqm(1, "vigha") === 1618.7426`
  - `Object.keys(DOCS).length === 32`
  - `DOCS.sale` deep-equals `{article:"20(a)", sd:4.9, rf:1, base:"mv", group:…}` on those fields
  - `ALL_CONFIRMED === false`, and `OWNER_ITEMS.length === 8`
- [ ] **Step 2: Run** `node --test tests/jantri-rules.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement both files.** Type out `DOCS` from the A §7 table, one entry per row.
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit** with the message "Jantri engine: rules tables, units and rupee formatting".

### Task 3: Current and derived rates

**Files:**
- Create: `lib/jantri/rates.ts`
- Test: `tests/jantri-rates.test.ts`

**Interfaces:**
- Consumes: `Row`, `Rates`, `Line` (Task 1); `MULT` (Task 2).
- Produces:
  `currentRates(src: { urban?: Row; agri?: Row; na?: Row; gamtal?: { residential?: number; commercial?: number } }): RateResult`, where
  `RateResult = { rates: Rates /* current ₹/sq m */; derived: Partial<Record<RateKey, string>> /* key → "17" | "18" | "19" | "25" | "1(1)" */; lines: Line[]; sources: Row[] }`.
- Order:
  1. multiply;
  2. para 25 on printed rates: if max(agriIrrigated, agriNonIrrigated) > naResidential, the agri field holding the max swaps with naResidential;
  3. urban only: if `naCommercial`/`naIndustrial` are missing, take them from `openLand` (para 1(1)). Urban `industrial` stays its own key;
  4. para 17;
  5. para 18 (only when no NA rate at all);
  6. para 19 (only when no agri rate).
- Swapping before deriving means para 17 works from the corrected NA rate. Para 25 can only bite when both rates are printed.

- [ ] **Step 1: Write the failing test.** Cases from A §4 and the spec, with rows built inline:
  - NA residential 110 (2011) only → naResidential 220, naCommercial 440, naIndustrial 330 (para 17), agriIrrigated 143, agriNonIrrigated 121 (para 19).
  - NA residential 603 only → naResidential 1206, agriIrrigated 784, agriNonIrrigated 663.
  - Agri 61/59 only (Sangasar 194, its NA row has no rates) → agriIrrigated 122, agriNonIrrigated 118; para 18 gives naResidential 183, naCommercial 305, naIndustrial 244; `derived.naResidential === "18"`.
  - Agri 320/335 → current 640/670 → naResidential 1005, naCommercial 1675, naIndustrial 1340.
  - Urban Ambawadi 21/1 → openLand 70000, flat 34650, office 50250, shop 115000, industrial 61000, naCommercial 70000 with `derived.naCommercial === "1(1)"`.
  - Para 25: agri 2011 150/100 with NA residential 120 → naResidential 300, agriIrrigated 240, agriNonIrrigated 200, `derived.naResidential === "25"`, naCommercial 600 (para 17 on the swapped rate).
  - Gamtal 170/225 → gamtalResidential 340, gamtalCommercial 450.
  - Every derived key has a `Line` whose text names its para.
- [ ] **Step 2: Run** `node --test tests/jantri-rates.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `currentRates`.**
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit** with the message "Jantri engine: current rates, GR paras 17, 18, 19 and 25".

### Task 4: Number matching

**Files:**
- Create: `lib/jantri/match.ts`
- Test: `tests/jantri-match.test.ts`

**Interfaces:**
- Consumes: `Row`, `DistrictData` (Task 1).
- Produces:
  - `normNumber(s: string): string`: Gujarati digits → ASCII, trim, upper-case, drop a trailing ".", collapse spaces.
  - `tokens(numbers: string): ({ kind: "one"; norm: string } | { kind: "range"; from: number; to: number })[]`
  - `matchNumber(rows: Row[], n: string): Match[]`, where `Match = { row: Row; how: "exact" | "part" | "parent" | "range" | "others"; token?: string }`. Results are ordered exact, part, parent, range, others. "others" rows are returned only when nothing else matched.
  - `villageRows(d: DistrictData, taluka: string, area: string): { agri: Row[]; na: Row[]; gamtal?: { residential?: number; commercial?: number } }`
  - `preselect(matches: Match[], rateOf: (r: Row) => number): Match | undefined`: picks the highest-rate match among the best `how` group (para 22).

- [ ] **Step 1: Write the failing test.** Assertions:
  - `"194"` matches `"193/PO/1, 193/PO/2, 194, 195."` as exact.
  - `"193"` matches the same list as two `part` matches.
  - `"75/11/P2"` matches `"75/11"` as parent; against `"75, 76"` it matches `"75"` as parent.
  - `" 194. "`, `"૧૯૪"` and `"194"` give the same result (Review Focus 3).
  - `"1035"` matches `"1033/A1 TO 1033/A6, 1030 TO 1040"` as range.
  - A row with `others:true` is returned with `how:"others"` only when no row matched otherwise.
  - `preselect` picks the higher rate of two exact matches in different zones.
- [ ] **Step 2: Run** `node --test tests/jantri-match.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `part` means token starts with `n + "/"`. `parent` means `n` starts with token + `"/"`; try the longest parent first.
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit** with the message "Jantri engine: survey, F.P. and city-survey number matching".

### Task 5: Place search and Dholera aliases

**Files:**
- Create: `lib/jantri/search.ts`, `lib/jantri/aliases.ts`
- Test: `tests/jantri-search.test.ts`

**Interfaces:**
- Consumes: `Place` (Task 1).
- Produces:
  - In `aliases.ts`: `ALIASES: { name: string; district: string; taluka: string | null; area: string | null; note?: "dholera" | "sodhi" }[]`
  - In `search.ts`:
    - `parseQuery(q: string): { words: string[]; tp?: number; fp?: string; cs?: string; number?: string }`
    - `guToLatin(s: string): string`
    - `searchPlaces(places: Place[], q: string): Hit[]`, where `Hit = { district: string; taluka: string; area: string; tp: number | null; books: Book[]; score: number; alias?: string; note?: "dholera" | "sodhi" }`
    - Places with the same district, taluka and area across books merge into one Hit.
- Dholera alias table. Today's or site spelling → 2011 entry, all in district AHMEDABAD, taluka DHANDHUKA unless marked:

  | Name(s) | 2011 area |
  |---|---|
  | AMBLI, AMBALI | AAMBALI |
  | BAVLIYARI, BAVALIYARI | BAVLIYARAI |
  | KAMIYALA | KAMIYANA |
  | MAHADEVPURA | MAHEDEVPURA |
  | MANGALPUR | MINGALPUR |
  | OTARIYA | OTTARIYA |
  | RAHATALAV | RAHTALAV |
  | SANDHIDA | SANDHIDHA |
  | HEBATPUR (BARWALA) | HEBATPUR(DEVPARA) |
  | SANGASAR (BARWALA) | SANGASAR |
  | SODHI | none (`area:null`, `note:"sodhi"`) |

  - The other 23 villages keep their names, each with `note:"dholera"`: Anandpur, Bhadiyad, Bhangadh, Bhimtalav, Buranpura, Cher, Dhanala, Dholera, Ganf, Gogla, Gorasu, Kadipur, Kamatalav, Kasindra, Khun, Mingalpur, Mundi, Navagam, Ottariya, Panchi, Pimpali, Shela, Valinda, Zankhi.
  - The query "dholera taluka", or "dholera" alone, also returns all 34 villages.

- [ ] **Step 1: Write the failing test** with a small inline `Place[]` fixture. Assertions:
  - `parseQuery("ambawadi tp 21 fp 25")` → `{words:["AMBAWADI"], tp:21, fp:"25"}`
  - `parseQuery("ambli 145")` → `{words:["AMBLI"], number:"145"}`
  - "ambli" → hit DHANDHUKA/AAMBALI with `alias:"AMBLI"` and `note:"dholera"`
  - "sangasar" → BARWALA/SANGASAR ranked above RANPUR/SANGANPUR
  - "sodhi" → a hit with `note:"sodhi"`
  - "dholera" → 34 hits
  - a one-letter typo ("sangsar") still finds SANGASAR
  - `guToLatin("સાંગાસર")` fuzzy-matches SANGASAR
  - agri and na places of one village come back as one hit with `books:["agri","na"]`
- [ ] **Step 2: Run** `node --test tests/jantri-search.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Scoring and the transliteration table are the implementer's choice.
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit** with the message "Jantri engine: place search, Gujarati input and Dholera village aliases".

### Task 6: Property valuation

**Files:**
- Create: `lib/jantri/value.ts`
- Test: `tests/jantri-value.test.ts`

**Interfaces:**
- Consumes: `RateResult` (Task 3); `CONS`, `STAGE`, `DEPRECIATION`, `CARPET` (Task 2); `toSqm` (Task 2); `Book`, `Line` (Task 1).
- Produces:
  - `valueProperty(p: PropertyInput, r: RateResult, ctx: { book: Book }): Valuation`, where `Valuation = { value: number; lines: Line[]; warnings: string[] }`.
  - `PropertyInput` is a union on `type`, with the field names of A §5 and §14 (`unit` is `UnitKey`):
    - `flat`: `area, unit, areaKind: "bu"|"cp"|"sbu", floor: 0|1|2|3, lift, top, age, addOns`
    - `shop`: `area, unit, areaKind, floor: "0"|"1"|"2"|"b", frontage, mall, age, addOns`
    - `office` and `bankhosp`: `area, unit, areaKind, floor: "0"|"1"|"2"|"b", age, addOns`
    - `house`: `land:{area,unit}, landUse: "res"|"com"|"gres"|"gcom"|"agri", built:{area,unit}, structure: "rcc"|"lb"|"semi", loc: "u"|"r", age, stage: "done"|"ns"|"ws", addOns`
    - `ind`: like `house`, with `structure: "indrcc"|"indsh"` and no `landUse`
    - `plot`: `area, unit, use: "res"|"com"|"ind"|"gres"|"gcom"`
    - `agri`: `area, unit, cls: "irr"|"nonirr"|"kharaba"|"mineral", newTenure`
    - `agri2na`: `area, unit, purpose: "res"|"ind"|"forestInd"|"afforest"`
  - `AddOns = { coveredParking?: { cars: number; area?: number }; openParking?: { cars: number; area?: number }; terrace?: number; basement?: number; mezzanine?: number; adjoining?: number; oldTenancy?: boolean; ews?: boolean }`. Areas are in sq m.
  - `defaultLoc(book: Book): "u" | "r"`: corp and np → u.
- Rules not in A:
  - parking area per car = max(stated, 8) (para 13);
  - `forestInd` → naIndustrial rate; `afforest` → max(agriIrrigated, agriNonIrrigated) (para 16; the choice of agri class is ours, ledger it);
  - a rate that is missing for the chosen use returns value 0 and a warning naming the advice of A §4, never `NaN`.

- [ ] **Step 1: Write the failing test.** Use the Ambawadi 21/1 `RateResult` from Task 3 unless stated. Assertions:
  - Flat 100 sq m bu, ground, age 0 → 3118500
  - Flat 150, age 20 → 4662900
  - Flat 150, floor 3, lift, top → 4937625
  - Flat 100 carpet → built-up 120 → 120 × 34650 × 1.0 = 4158000
  - Shop 150 ground with frontage → 17250000
  - Shop 150, 1st floor, no frontage → 150 × 115000 × 0.70 = 12075000
  - Shop in a mall on the 2nd floor → factor 1.0
  - Bankhosp 150: floor "0" → 17250000; floor "2" → 7537500; floor "b" → 6030000
  - House: plot 200 res + 150 RCC urban, age 0 → 16227500; age 10 → 16227500 − 267300
  - Flat add-ons:
    - covered parking 2 cars, no area → +55440
    - covered parking 1 car, area 5 → charged on 8 sq m: +27720
    - adjoining 50 → +1050000
    - old tenancy → −20 % of the running value
  - Agri on Sangasar 194 rates, 1 hectare irrigated → 1220000
  - Plot commercial on the NA-110 rates, 1000 sq m → 440000
  - agri2na ind 20000 sq m → value × 0.8, with a line naming para 16
  - Area 0, negative or `NaN` → value 0 and a warning (Review Focus 2)
- [ ] **Step 2: Run** `node --test tests/jantri-value.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `valueProperty`.** Depreciation applies to the construction part only. For composite types it is built-up × `CONS.rcc[loc]` × min(age × 1.2 %, 60 %). The add-on unit rate is the property's composite rate before size and floor factors (A §6).
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit** with the message "Jantri engine: valuation of the nine property types and add-ons".

### Task 7: Duty, fees and lease

**Files:**
- Create: `lib/jantri/duty.ts`, `lib/jantri/lease.ts`
- Test: `tests/jantri-duty.test.ts`

**Interfaces:**
- Consumes: `DOCS`, `SLABS`, `LEASE`, `OFFICE`, `TDS` (Task 2); `ceilRupee` (Task 2); `Book`, `Line` (Task 1).
- Produces:
  - `leaseDuty(l: LeaseInput, mv: number): { stamp: number; regBase: number; lines: Line[] }`, where `LeaseInput = { monthlyRent: number; months: number; premium?: number; deposit?: number; taxByTenant?: number; escalationPct?: number; use: "r" | "c" }`.
  - `dutyAndFees(doc: DocKey, jv: number, d: DocInput, ctx: { book: Book }): DutyResult`, where:
    - `DocInput = { consideration?: number; share?: number; loan?: number; lease?: LeaseInput; transferee: "m" | "f"; pages?: number; copies?: number; extraStamp?: number; advancePaid?: number; rep3?: boolean; agreementFeePaid?: boolean }`
    - `DutyResult = { valueForDuty: number; stamp: number; reg: number; office: number; total: number; lines: Line[]; notes: ("shortfall" | "tds" | "womanFee" | "ews")[]; tds?: number }`
  - `compareDocs(jv: number, d: DocInput, ctx: { book: Book }): { doc: DocKey; stamp: number; reg: number; total: number }[]`, covering documents with base mv, share or jv.
  - `deedValue(values: number[]): number`: the sum, used for several properties on one deed.
- Rules:
  - stamp is never below 0 after `advancePaid`;
  - a woman-only transferee pays fee 0 on documents with ad-valorem `rf`;
  - `rfArea` is picked by book (agri and na → rural);
  - the TDS note applies when consideration ≥ ₹50,00,000, with `tds = 1 % × max(consideration, valueForDuty)`;
  - office = max(pages ?? 0, 50) × 20 + copies × 50, and `extraStamp` is added to stamp;
  - `agreementFeePaid` on `sale` sets the fee to ₹100 (fee table Note 10(1)(a), owner item 6).

- [ ] **Step 1: Write the failing test.** Official rounding throughout:
  - sale, jv 3118500 → stamp 152807, reg 31185, office 1000, total 184992
  - sale, jv 4662900 → 228483 / 46629 / total 276112
  - sale, jv 5197500, consideration 6000000 → 294000 / 60000 / 355000; notes include "tds"; `tds === 60000`
  - sale, jv 5197500, woman → 254678 / 0 / 255678; notes include "womanFee"
  - sale, jv 17250000 → 845250 / 172500 / 1018750
  - sale, jv 1403325 → 68763 / 14034
  - sale, consideration 1403325 against jv 1000000 → stamp 68763
  - sale, consideration 1000000 against jv 1403325 → notes include "shortfall"
  - lease 20000/month, 36 months, residential, premium 500000 → stamp 27860, reg 7400
  - lease 20000/month, 36 months, 10 % escalation → total rent 794400 in the lines
  - mortNo, loan 20000000 → stamp 70000, reg 5000
  - partition, jv 5197500, share 50 → stamp 5000, reg 25988
  - releaseF on the np book → reg 300
  - sale, jv 3118500, `agreementFeePaid` → reg 100
  - `deedValue([3118500, 2850000])` = 5968500; sale on it with consideration 8000000 → 392000 / 80000
  - consideration blank and jv 0 → all zeros, no `NaN` (Review Focus 2)
- [ ] **Step 2: Run** `node --test tests/jantri-duty.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `lease.ts`** per A §8 and **`duty.ts`** per A §7 and §9, with the rounding of the Global Constraints.
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit** with the message "Jantri engine: stamp duty, registration fee, lease and office charges at GARVI rounding".

### Task 8: Dholera final plot valuation

**Files:**
- Create: `lib/jantri/dholera.ts`
- Test: `tests/jantri-dholera.test.ts`

**Interfaces:**
- Consumes: `RateResult` (Task 3); `DEFAULTS` (Task 2); `toSqm` (Task 2).
- Produces:
  `valueDholeraFP(input: { scheme: number; fp: string; fpArea: number; unit: UnitKey; agriClass: "irr" | "nonirr"; surveys: { number: string; rates: RateResult; area?: number }[] }, opts?: { landClass?: "open" | "agri"; multi?: "highest" | "split" }): Valuation | { error: "split-mismatch"; diffSqm: number } | { error: "no-rate"; survey: string }`
  - opts default to `DEFAULTS`;
  - the rate per survey is `naResidential` for "open" (printed or para 18) and the chosen agri class for "agri";
  - "highest" applies the highest rate to the whole F.P. area;
  - "split" needs Σ area = fpArea within 0.01 sq m.
  - The first line reads: "TPS {scheme} F.P. {fp} formed from survey {list} · F.P. has no rate in the 2011 jantri, so the survey-number rate applies (GR para 24)".

- [ ] **Step 1: Write the failing test.** Survey A is agri 61/59 only; survey B is agri 100/90 with NA residential 150 (2011). Assertions:
  - one survey (A), 1000 sq m, open → 183000; agri irr → 122000
  - A + B, open, highest → B's naResidential 300 × 1000 = 300000
  - A 400 + B 600, split, open → 400 × 183 + 600 × 300 = 253200
  - split with parts adding to 900 → `{error:"split-mismatch", diffSqm:100}`
  - the first line contains "GR para 24" and "TPS 2 F.P. 145"
- [ ] **Step 2: Run** `node --test tests/jantri-dholera.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit** with the message "Jantri engine: Dholera final plots valued through their survey numbers (GR para 24)".

### Task 9: Strings and data loading

**Files:**
- Create: `lib/jantri/strings.ts`, `lib/jantri/load.ts`
- Test: `tests/jantri-strings.test.ts`

**Interfaces:**
- Produces:
  - `type Lang = "en" | "gu"`
  - `STRINGS: Record<string, { en: string; gu: string }>`
  - `t(key: keyof typeof STRINGS, lang: Lang, vars?: Record<string, string | number>): string`
  - `GU_APPROVED = false`
  - `loadIndex(): Promise<Place[]>` and `loadDistrict(district: string): Promise<DistrictData>`: fetch `/jantri/index.json` and `/jantri/d/${district}.json`, cache in memory, and reject with an `Error` whose message names the file.
- Strings cover:
  - every step, field and option label;
  - the `bankhosp` label reads "Bank / hospital / nursing home" (GR para 7);
  - every property type, document, note and warning;
  - the credit line (verbatim in English);
  - the Dholera, Sodhi and "check this is your property" texts.
  
  English copy follows the site's plain style. Gujarati is a draft for owner approval.

- [ ] **Step 1: Write the failing test.** Assertions:
  - every key has non-empty `en` and `gu`;
  - `t` fills `{vars}`;
  - the credit line's `en` equals the Global Constraints text;
  - every `DocKey` and every `PropertyInput` type has a label key.
- [ ] **Step 2: Run** `node --test tests/jantri-strings.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement both files.**
- [ ] **Step 4: Run it.** Expected: PASS.
- [ ] **Step 5: Commit** with the message "Jantri calculator: English and draft Gujarati strings, data loader".

### Task 10: Page shell and the location step

**Files:**
- Create: `app/jantri-calculator/page.tsx` (server), `app/jantri-calculator/calculator.tsx` (client root), `app/jantri-calculator/location-step.tsx`
- Test: `tests/jantri-page.test.ts`

**Interfaces:**
- Consumes: Tasks 1–5 and 9.
- Produces: `<Calculator initialLang initialVillage />`, which holds the state `{ lang, picked: { district, taluka, area, tp, books } | null, number, matches, rateResult }` that Task 11 extends.
- The page:
  - `metadata.robots = ALL_CONFIRMED ? undefined : { index: false, follow: false }`;
  - title "Gujarat Jantri Rate & Stamp Duty Calculator";
  - reads `lang` and `village` from the page's `searchParams` (a Promise in this Next version; check the docs) and passes them down;
  - in development, while `!ALL_CONFIRMED`, shows a banner listing the unconfirmed `OWNER_ITEMS`;
  - shows the credit line.
- The location step:
  - a search box using `searchPlaces`, with number parsing;
  - the cascade district → taluka → village/area → number kind → number;
  - matches grouped by zone, with para 22 preselect and its reason;
  - when several areas share the searched name, "Find no. N in all K matching areas" runs the number across all of them (A §13);
  - the "check this is your property" box: village, taluka, district, T.P., zone, number, "ASR-2011, <book>, <district>, p. <page>", and whether to confirm on the F-form or the 7/12;
  - a Dholera note ("In the 2011 jantri this village is under Dhandhuka taluka") and the Sodhi para 26 note;
  - links to `/dholera-village-maps/<slug>` and `/dholera-tp-scheme-map/<n>` where the village has them (look up slugs in `lib/seo/dholera-villages.ts` and `lib/seo/dholera.ts`);
  - district loading shows a spinner; failure shows the error and a Retry button (Review Focus 4).

- [ ] **Step 1: Write the failing test** `tests/jantri-page.test.ts`. It reads `app/jantri-calculator/page.tsx` as text and asserts it references `ALL_CONFIRMED` for robots. It also asserts `lib/nav.ts` has no `/jantri-calculator` link yet.
- [ ] **Step 2: Run it.** Expected: FAIL (file missing).
- [ ] **Step 3: Implement** in the site's existing design language. Look at `app/dholera-village-maps/page.tsx` for the layout, typography and components used.
- [ ] **Step 4: Verify.**
  - Run `npm test` and `npx tsc --noEmit`: both pass.
  - Then `rm -rf .next && npm run dev`, and in Chrome (claude-in-chrome):
    - (a) "ambli 145" → AAMBALI hit with the Dholera note;
    - (b) "ambawadi tp 21 fp 25" → zone 21/1, page 1 in the check box;
    - (c) cascade AHMEDABAD → BARWALA → SANGASAR → 194 → agri row p. 54 and the NA district-road row;
    - (d) the `?lang=gu` labels switch to Gujarati;
    - (e) block `/jantri/d/AHMEDABAD.json` in DevTools → Retry message.
  - Take a phone-width screenshot (390 px) and check there is no horizontal scroll.
- [ ] **Step 5: Commit** with the message "Jantri calculator page: shell, search and the location step".

### Task 11: Property, document and result steps

**Files:**
- Create: `app/jantri-calculator/property-step.tsx`, `app/jantri-calculator/document-step.tsx`, `app/jantri-calculator/result.tsx`, `app/jantri-calculator/print.css` (or Tailwind `print:` utilities)
- Modify: `app/jantri-calculator/calculator.tsx`

**Interfaces:**
- Consumes: `currentRates`, `valueProperty`, `defaultLoc`, `dutyAndFees`, `compareDocs`, `deedValue`, `valueDholeraFP`, `DEFAULTS`, `t`.
- The property step:
  - lists the 9 types; types with no rate on the picked row are disabled with A §4's advice;
  - "More…" holds the add-ons;
  - unit pickers use `UNITS`;
  - for Dholera villages it adds "I have a final plot (F.P.) in a Dholera TP scheme", which opens the `valueDholeraFP` form: scheme, F.P., F.P. area, survey numbers (each looked up with `matchNumber` + `currentRates`), the agri class, and a split toggle.
- The document step: 32 documents grouped by `DocRule.group`, each labelled "Art. <article>"; inputs per `DocInput`; lease fields only for `lease`.
- The result: every `Line` with its para chip; value for duty; stamp, fee, office and total; notes; the compare table; "+ Add another property to this deed"; a Print button calling `window.print()`. The print stylesheet shows the working sheet only, with the credit line.

- [ ] **Step 1: Write the failing test.** Extend `tests/jantri-page.test.ts`:
  - `result.tsx` contains `window.print`;
  - the calculator passes `DEFAULTS` into `valueDholeraFP`.
  
  The behaviour itself is covered by Tasks 6–8; this guards the wiring.
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Verify** in Chrome, after `npm test` and `npx tsc --noEmit` pass:
  - Ambawadi 21/1 flat 100 sq m, ground, sale, man → ₹31,18,500 / ₹1,52,807 / ₹31,185 / ₹1,000 / total ₹1,84,992;
  - the same flat for a woman → fee ₹0;
  - Sangasar 194 agri 1 hectare irrigated → ₹12,20,000;
  - Dholera: Sangasar F.P. "TPS 5 F.P. 1", 1000 sq m, survey 194, open land → ₹1,83,000, with the para 24 line;
  - add a second property and check the combined value;
  - print preview shows only the sheet;
  - check the 390 px width.
- [ ] **Step 5: Commit** with the message "Jantri calculator page: property, document and result steps, Dholera final plots, print".

### Task 12: Launch switch — do not execute until the owner confirms

Run only after the owner confirms all 8 `OWNER_ITEMS`, the English copy and the Gujarati copy.

**Files:**
- Modify: `lib/jantri/rules.ts` (set `confirmed: true`; apply any corrected values with their tests first), `lib/jantri/strings.ts` (`GU_APPROVED = true`), `lib/nav.ts`, `app/services/page.tsx`, `app/sitemap.ts`, the Dholera village and TP pages (a "Jantri value of this village" link to `/jantri-calculator?village=<area>`)
- Test: `tests/nav.test.ts`, `tests/jantri-page.test.ts`

- [ ] **Step 1: Write the failing tests.**
  - The nav has `{ href: "/jantri-calculator", label: "Jantri Calculator" }`.
  - `ALL_CONFIRMED === true`.
  - The sitemap lists `/jantri-calculator`.
  - Invert the Task 10 nav assertion.
- [ ] **Step 2: Run** `npm test`. Expected: FAIL.
- [ ] **Step 3: Make the changes.** Check that the navbar still fits at seven links on short screens (commit 0528892 scaled the type for six).
- [ ] **Step 4: Run** `npm test`, then `npx tsc --noEmit`, then `npm run build`. Expected: all pass. The page HTML has no `noindex`.
- [ ] **Step 5: Commit** with the message "Jantri calculator: launch — menu, Services, sitemap and Dholera page links".
