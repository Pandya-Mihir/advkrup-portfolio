# Gujarat jantri and stamp duty calculator — design

## Intent

Buyers, sellers and brokers search for "jantri rate <village>" and "stamp
duty calculator Gujarat". A competing advocate's page
(advhenilpatel.com/jantri) answers both: find the property, value it at the
jantri, and see the duty, fee and total for the deed. The owner wants the
same tool on this site, built from our own data, so that the practice is
where people land when they value Gujarat property, and so that Dholera
plots, the practice's speciality, are valued better here than anywhere
else.

## Decided by the owner (2026-12-25 / 26)

- Build it "just like their page": same features, our own design and code.
- Data is our own, parsed from the official GARVI PDFs. Their JSON may be
  spot-checked by hand for a few rows; it is never downloaded in bulk or
  shipped.
- English and Gujarati, as on their page.
- No GARVI permission email for now (see Risks).
- Scope as proposed on 2026-12-25, **with Dholera moved into phase 1**.
- Phase 2: old → new survey mapping outside Dholera, the Ashant Dhara
  (Disturbed Areas) check. Left out: value-zone maps.

## Sources (all in the repo)

| What | Where |
|---|---|
| Rule book: GR STP-122023-20-H.1 of 13-04-2023 and its 26-para guidelines, English rendering | `docs/jantri/GR_13042023_JANTRI_2023_GUIDELINES.md` |
| Feature and behaviour spec of the competing page, with the official GARVI checks | `docs/jantri/henil-patel-calculator-analysis.md` (cited below as **A §n**) |
| Parsed rate rows, 633,718, all 26 districts (2011 list), validated | `reference/jantri/parsed/*.json` (git-ignored; rebuilt by `scripts/jantri/`) |
| Existing Dholera pages to link to | `/dholera-tp-scheme-map/[scheme]`, `/dholera-village-maps/[village]`, data in `lib/seo/dholera.ts` |

Our rows were checked against A §2.2's samples: Ambawadi TP-21 zone 21/1
(35,000 / 19,250 / 33,500 / 57,500 / 30,500 / 20,500 / 19,650, p. 1),
Sangasar agri survey 194 (59 / 61, p. 54) and Sangasar NA (residential
110; gamtal 170 / 225, p. 22) all match.

## Goals

1. **Find the property.** One search box (village or area, optionally with
   a number: "ambli 145", "ambawadi tp 21 fp 25") and a step-by-step
   alternative: district → taluka → village/area → number kind → number.
   Behaviour per A §13, including "find this number in every same-named
   area" and the "check this is your property" box citing book and page.
2. **Value it** at the current jantri for every property type in A §5
   (flat, shop, office, bank/hospital/nursing home, plot + construction,
   open plot/NA, agricultural, agri → NA, industrial shed), with all
   add-ons in A §6 and several properties on one deed (A §11).
3. **Duty and fees** for the 32 document types in A §7, each labelled with
   its Schedule I article, with the slabs (A §7.1), the lease engine
   (A §8), office fees (A §9), the woman-transferee fee rule (A §7.2), the
   consideration, shortfall and TDS notes (A §7.3), and the compare table
   (A §12.3).
4. **Dholera** (below): every Dholera village findable under the name
   people use today, and a Dholera final plot valued through its original
   survey number as GR para 24 requires.
5. **Print / save as PDF** of the full working sheet, via the browser's
   print.
6. **Every figure shows its working**, as A §3 describes: the 2011 rate, the
   multiplier, each factor with its GR para, and the source ("ASR-2011,
   Rural – Agriculture, Ahmedabad, p. 54").

## Non-goals

- No server-side calculation, database, accounts or saved quotes.
- No value-zone maps (no source data exists). Paras 20–23 stay advisory
  messages, as on their page.
- No Ashant Dhara check and no old → new survey mapping outside Dholera
  (phase 2).
- Not the full 100-article official list. Only the 32 property documents.

## Anti-goals (a failure even if it works)

- A duty or fee figure that differs from the Sub-Registrar's for the same
  inputs. Rounding follows GARVI, **not** their page: duty =
  ceil(value × rate) to the rupee, fee = ceil(value × 1 %), with no ₹100
  step (A §10). Slab caps and fixed amounts apply after the percentage.
- Copying their code, data files, wording or layout.
- Going live before the owner has signed off the rules list below and the
  copy in both languages.
- A page that looks like an official government tool. It is an estimate,
  credited to GARVI's books, with the Sub-Registrar as the final word.

## Rules

The rules are A §3–§12 with these changes, all from the GR or GARVI:

- Rounding as above (A §10, §17.11).
- Para 25: before deriving any rate, if the printed max(irrigated,
  non-irrigated) > NA residential, swap them (A §17.2).
- Para 13: parking area per car = max(stated area, 8 sq m) (A §17.3).
- Para 7: the type is "Bank / hospital / nursing home" (A §17.4).
- Para 16: forest-land options under agri → NA. Allotted for industry →
  industrial rate. Handed back for afforestation → agricultural rate
  (A §17.5).
- Para 16: the 20 % deduction for industrial land over 10,000 sq m is
  automatic, with a note that the Sec 63 order must be annexed (A §16).
- Para 22: when a number is printed in two zones of the same area,
  pre-select the higher and say why. The user can still switch (A §17.7).
- Para 26: a carved-out village resolves to its old village through an
  alias table (A §17.9). Phase 1 covers the Dholera villages; others are
  added as found. The GR says "the village (rakba) as shown in the
  jantri", not "old village"; for a village formed after 2011 the 2011
  jantri lists only the old one, so this is an inference (owner item 8).
- Construction rate location defaults to urban for Corporation and
  Nagarpalika books and rural for the two Rural books, and the user can
  change it (A §16).
- Para 14 (Section 9 exemptions): kept as a note, not hard-coded.

### Rules the owner must confirm before launch

These come from A, not from text we hold. A wrong one under the owner's
name is the main risk, so each sits in one rules file, `lib/jantri/rules.ts`,
with a source comment, and the launch checklist lists them:

1. Every row of the A §7 document table: rate, fixed amount, fee, cap, and
   what the value for duty is.
2. Art 6(1)(a) and Art 30 "as amended 2025": the slab tables (A §7.1) and
   the lease engine (A §8).
3. Registration fee ₹0 for a woman-only transferee (fee table Note 19), and
   which documents it applies to.
4. Art 49(a) release fee by area class: ₹450 / ₹300 / ₹150. Proposed
   mapping: Corporation book → ₹450, Nagarpalika → ₹300, Rural → ₹150.
5. The TDS note: 1 % at ₹50 lakh and above, Income-tax Act 2025
   Sec 393(1), Form 141, 20 % without PAN.
6. Fee table Note 10(1)(a): ₹100 fee on a sale deed when 1 % was paid on a
   registered agreement with possession.
7. A survey on a district-road or highway row whose NA rate is not printed
   is valued as having no NA rate, so para 18 applies (see Lookup rules).
8. Para 26 read as "use the old village's row" for a village carved out
   after 2011 (the GR text says only "the village as shown in the
   jantri").

## Lookup rules (decided by me, from the data; the owner may correct)

**One survey, two rural books.** A rural number's rates come from two
rows: its row in the Rural – Agriculture book (agri rates) and its row in
the Rural – Non Agriculture book for the same district, taluka and village
(NA rates). The village's gamtal rates come from the NA book's village
header. The engine merges these into one rate set, then applies the
multipliers, applies para 25 to the printed rates (swap agri and NA when
agri is higher), then derives what is missing in this order: para 17 (NA
commercial/industrial from NA residential), para 18 (NA from agri, only if
no NA rate at all), para 19 (agri from NA residential, only if no agri
rate). Each derived figure is marked with its para.
A village present in only one book is still listed; the missing side is
derived or shown as "no rate printed".

**Category.** `general`, `district-road` and `highway` are value grids
printed in the NA book: a row's rates are used as printed whatever its
category, and the category is shown as a label ("on a district road").
1,133 road rows print **no** rate. In our data none of their numbers also
appears in a general row of the same village (0 of 3,994), so such a
number has agri rates but no NA rate, and para 18 applies. This is how
Sangasar 194 comes to ₹183. It is added to the owner's rules list (item 7).
104 rows have no category and no rate. They look like wrapped
continuations of the row above (e.g. Sangasar "291, 292, 298" after a
district-road row). The data build checks each against the rendered PDF
page and merges the true continuations into the row above. Any left over
are listed in the build report.

**Number matching.** Number lists stay text in the district files; the
engine tokenises them when a district loads (no expansion into the index).
A user number N matches a listed token T when:
- T = N (after trimming spaces, a trailing ".", and case);
- T is a part of N: T starts with N followed by "/". "193" finds
  "193/PO/1" and "193/PO/2", shown as parts to pick from;
- N is a part of T's holding: N starts with T followed by "/". "75/11/P2"
  falls back to "75/11", then to "75", and says so;
- N lies inside a "A TO B" range. 120 rows print ranges, some with lost
  separators ("4912TO49144916 TO 4919"). The build parses what it can and
  lists the rest in its report.

No match, but the area has a row marked "and all other plots in the zone"
(`others`): that row is offered as "covered by 'all other plots' of zone
X", below exact matches. No match at all: the rows are still shown, with
the para 20/21 advice (A §4).

**Urban areas.** The Ahmedabad Corporation book holds three authorities,
told apart by the `taluka` field: `AMC`, `AUDA - TP`, `AUDA - REVENUE`.
The T.P. scheme number is parsed out of the area name ("AMBAWADI- FINAL
T.P.S NO - 21" → 21) at data build into its own field; areas without one
("BODAKDEV - CITY", "AMBLI - DASKROI") have none. "ambawadi tp 21 fp 25"
matches area by name and T.P. field, then F.P. 25 among that area's rows
whose number kind is F.P. A bare number searched across a whole area
returns every matching row grouped by zone; para 22 pre-selects the
highest.

**Multi-survey Dholera F.P.** "Highest" compares the final current rate
under the chosen land class. The whole F.P. area takes that one rate. The
split option asks for an area per survey number; the parts must add up to
the F.P. area, and otherwise the page says by how much they differ.

**Unconfirmed rules.** Each entry in `rules.ts` has `confirmed: boolean`.
While any is false, the dev server shows a banner listing them, and the
page carries `noindex` and stays out of the navbar and sitemap. Launch
means the owner confirms each one and the flags are flipped.

**Gujarati search.** One-way: Gujarati script → a Latin approximation, then
the same fuzzy match as English. A Gujarati name that still finds nothing
gets "try the English spelling, as printed in the jantri" and the closest
English matches.

## Dholera

### Facts

- Dholera taluka did not exist in 2011. Its villages sit in the Ahmedabad
  rural books under **Dhandhuka**, with Hebatpur and Sangasar under
  **Barwala**. GARVI's own property-value tool does the same (A §18).
- 32 of the 33 villages in GARVI's Dholera taluka list have rows in our
  data, spelled as the 2011 book prints them. Examples: Aambali (Ambli),
  Bavliyarai, Kamiyana, Sandhidha, Rahtalav, Mahedevpura,
  "HEBATPUR(DEVPARA)". **Sodhi** has no rows. It is probably a village
  carved out after 2011 (para 26); its parent is not yet known.
- The 2011 books have **no F.P. rates** for the Dholera TP schemes, only
  survey-number rows. Para 24 therefore applies: a final plot is valued at
  the rate of the survey number(s) it was formed from.
- **No F.P. → survey register is published.** DSIRDA's site
  (dholera.gujarat.gov.in) offers only the OP-FP plan PDFs and the
  notifications for DTPS 1–6, checked 2026-12-26. The plans for schemes 3,
  4 and 6 carry text; schemes 1, 2 and 5 are scans. On the plans, survey,
  OP and FP numbers are told apart only by colour and position.

### What phase 1 does

1. **Dholera as a place.** Searching "Dholera" (taluka) or any of the 33
   village names in today's spelling or the site's spelling (Ambli,
   Otariya, Mingalpur…) lands on the right 2011 village. The alias table
   lives in `lib/jantri/aliases.ts`. Results say plainly: "In the 2011
   jantri this village is under Dhandhuka taluka."
2. **Final plot valuation (para 24).** A Dholera village result offers
   "I have a final plot (F.P.) in a Dholera TP scheme". The user enters:
   - the scheme and F.P. number, for the record only;
   - the F.P. area, which is the area valued;
   - the original survey number(s) it came from, from the F-form, the
     7/12, or the zone certificate.
   
   Each survey number is looked up in that village's rows. The working
   line reads: "TPS 2 F.P. 145 formed from survey 88, 89 · F.P. has no rate
   in the 2011 jantri, so the survey-number rate applies (GR para 24)". The
   section links to that village's map page and the scheme's TP map, whose
   "find your FP" guide shows how to read survey, OP and FP off the plan.
3. **Land class (owner decision, see below).** Para 1(1) treats land in a
   TP scheme as open land from the date the scheme's intention is
   declared, but Dholera's rows carry agricultural rates. The calculator
   applies whichever rule the owner picks, and states which and why.
4. **Sodhi.** It is searchable. The result explains para 26 and asks the
   user to look up the old village's survey number until the parent is
   confirmed.

### Pairing F.P. and survey numbers off the plans: considered, not done

The text-bearing plans (TPS 3, 4, 6) could be paired by colour and
proximity, but labels for adjoining plots sit close together, a plot formed
from "119+120" spans several holdings, the hosted plans are drafts, and
half the schemes are scans. A wrong pairing would give a confident wrong
value. If DSIRDA's F-form registers are obtained later, a lookup table
drops in front of step 2 without changing the rest.

## Approaches

**Data delivery** (owner approved A on 2026-12-25):

- **A. Static JSON + engine in the browser (chosen).** Small place index
  loaded with the page. Per-district rate files fetched on first use,
  cached by Cloudflare like the rest of the site. No server code. Builds in
  seconds, well inside the 30-minute deploy.
- B. Server API over a database: more moving parts on the SSH deploy, no
  gain at this size.
- C. A pre-built page per village (~30,000): best for search, but the build
  would exceed the deploy limit. Can come later for the top villages only.

**Dholera F.P.:** survey-number entry (chosen), versus pairing off the
plans (rejected, above), versus waiting for DSIRDA's registers (later
upgrade, not a blocker).

## How it is built

- **Data build:** `scripts/jantri/build.mjs` reads
  `reference/jantri/parsed/` and writes `public/jantri/`:
  - `index.json`: every place — district, book, taluka, area, row range,
    number kinds — plus the alias entries;
  - `d/<district>.json`: that district's rows, as compact arrays with the
    2011 rates, the number list, the category (general / district road /
    highway), the book page, and the NA book's gamtal rates per village.
  
  Rates stay 2011 figures; the engine applies the multipliers. The files
  are generated, committed, and rebuilt only when the pipeline re-runs.
- **Engine:** pure TypeScript in `lib/jantri/`, no React:
  - `units.ts`, `rules.ts` (every constant and table, with a GR-para or
    Act-article comment per entry), `rates.ts` (current rates, derived
    rates, para 25), `value.ts` (property types and add-ons), `duty.ts`
    (documents, slabs, fees, rounding), `lease.ts`, `search.ts`,
    `aliases.ts`;
  - each function returns figures together with its working lines, so the
    UI only renders.
- **Tests:** `tests/jantri-*.test.ts`, run with the existing
  `node --test`. Required cases:
  - every worked example in A §15, re-derived with official rounding;
  - each derived-rate rule (paras 17, 18, 19, 25), with A §4's numbers;
  - the GARVI rounding checks in A §10 (₹14,03,325 → duty ₹68,763, fee
    ₹14,034);
  - the build output against the three sample rows above;
  - a Dholera F.P. formed from two survey numbers.
- **Page:** `/jantri-calculator`, in the site's design language. A server
  component carries the SEO copy, FAQ and JSON-LD, and renders a client
  component. Four steps as in A §1 (location → property → document →
  result), collapsible on mobile, all in one page.
- **Language:** a toggle, mirrored in `?lang=gu` so a Gujarati link can be
  shared. Strings for both languages live in `lib/jantri/strings.ts`.
  Village and area names stay as the books print them (English). Gujarati
  typed in the search box is transliterated to Latin and fuzzy-matched.
- **Site links:** the navbar and the Services page, as for Dholera Maps;
  the Dholera village and TP pages link to the calculator with the village
  pre-filled (`/jantri-calculator?village=…`); sitemap entry.
- **Credit and disclaimer on the page:** "Rates: Annual Statement of Rates
  2011 (GARVI, Government of Gujarat), at the multipliers of GR
  STP-122023-20-H.1 dated 13-04-2023. An estimate; the Sub-Registrar
  decides the value, duty and fee."

## Left to the builder

- Exact compact JSON layout and how the index is split, if it is too large
  to load with the page. Target: index under ~300 KB gzipped, no district
  file over ~3 MB gzipped. Measure and report.
- Fuzzy-search algorithm and Gujarati transliteration table.
- Component structure, styling within the site's design system, and the
  print stylesheet.
- Default open/closed state of the "More…" add-ons.

## Owner decisions pending

The build carries a default for each, set in one place, so the answer is a
one-line change:

1. **Dholera land class.** Is a Dholera survey number inside a declared TP
   scheme valued at its agricultural rate (the row as printed), or at the
   open-land rate under para 1(1)? Open land would mean the NA book's rate
   for that survey if printed, else para 18 (1.5 × the higher agri rate).
   For Sangasar 194 (agri 61 / 59; its NA-book row, a district-road row,
   prints no rate) that is ₹122 agricultural against ₹183 open land
   (1.5 × 122) per sq m. Proposed default:
   open land, per para 1(1).
2. **F.P. formed from several surveys with different rates.** Value the
   whole F.P. at the highest (by analogy with para 22), or split it by
   each holding's share? Proposed default: highest, with an option to
   split by entered areas.
3. The rules list above.
4. GARVI's site policy asks for permission before reproducing its
   material, with the source acknowledged. The page credits GARVI. Whether
   to write to GARVI before launch is the owner's call.

## Risks

- Rates or duty rules may change (a new jantri, Stamp Act amendments). The
  pipeline re-runs on new books; `rules.ts` holds every rule in one place.
- An F.P. valued from the wrong survey number. The working line names the
  surveys used, and the "check this is your property" box asks the user to
  confirm them against the F-form.
- Reproducing GARVI's material without written permission (above).
