# Jantri data pipeline

Builds the practice's own jantri (Annual Statement of Rates 2011) dataset
from the official PDFs on GARVI, the Government of Gujarat's registration
portal (<https://garvi.gujarat.gov.in/ViewJantri_New.aspx>). Nothing is taken
from any other site.

The tools live apart from the site: `pdfjs-dist` is installed here, in
`scripts/jantri/node_modules`, not in the site's dependencies. Raw PDFs and
every intermediate file go to `reference/jantri/`, which git ignores.

```sh
cd scripts/jantri && npm install && cd ../..

node scripts/jantri/download.mjs        # 85 PDFs, ~250 MB, a few seconds apart
node scripts/jantri/extract.mjs         # text items with positions, per page
node scripts/jantri/parse.mjs           # rate rows per book
node scripts/jantri/validate.mjs        # checks; writes reference/jantri/report.txt
node scripts/jantri/build.mjs           # public/jantri/: index.json, d/<DISTRICT>.json, build-report.txt
```

`build.mjs` (Node builtins only) is the step that feeds the calculator. It
maps each book's rate columns to the calculator's rate keys, reads the TP
scheme number out of the area name, merges number lists the PDF wrapped onto
a row of their own (a rate-less, category-less row straight after a row of the
same book and village), groups rows by place and writes compact per-district
files. `public/jantri/` is committed; `build-report.txt` lists every merge, the
odd `TO` ranges and the file sizes. The tests in `tests/jantri-data.test.ts`
read these files.

## The books

GARVI lists one PDF per district and area type: 26 districts (the 2011
list) × Corporation or AMC/AUDA, Nagarpalika, Rural – Agriculture and
Rural – Non Agriculture, 85 in all. Rates are the 2011 base rates; the
13-04-2023 government resolution's multipliers are applied by the
calculator, not stored here.

## Two things that are not obvious

**The Ahmedabad AMC/AUDA book has no usable text.** Its fonts are per-page
subsets whose codes mean nothing on their own. Each font's
`/Encoding /Differences` names the glyph behind every code, as `/g36` or as
`/;` followed by that many `#` signs: the TrueType glyph number, which in the
standard Mac glyph order is ASCII n + 29. `extract.mjs` reads the original
codes from the page's drawing commands and decodes them that way. pdf.js's
own text layer cannot be used for this book (it turns code 32 into a space
whatever glyph it names, and adds spaces at gaps).

To check that decoding, the book was also read with macOS text recognition:

```sh
swiftc -O scripts/jantri/ocr.swift -o scripts/jantri/.ocr
scripts/jantri/.ocr reference/jantri/pdf/AHMEDABAD__AMC-Corporation-AUDA-REVENUEandTP.pdf \
  > reference/jantri/ocr/AHMEDABAD__AMC-Corporation-AUDA-REVENUEandTP.jsonl
node scripts/jantri/verify.mjs AHMEDABAD__AMC-Corporation-AUDA-REVENUEandTP
```

Every token the OCR read agrees with the decoded text except where the OCR
itself misread (a dropped "/", "P" read as "F", "6250" as "6251").

**Empty table cells are not in the text.** A rate's column is told from its
position: urban pages print their column numbers 1–8 in a row under the
headings, and the parser reads each page's column centres from it; rural
books have fixed column positions. `validate.mjs` checks the result: every
agricultural rate is printed per acre and per sq m, and the two must agree;
every other rate must sit near its column centre.

## Gujarati in the books

Headings and a few cell values are set in a legacy Gujarati font, so their
text is that font's ASCII codes. The parser recognises the few it needs:

| Legacy text | Gujarati | Meaning |
|---|---|---|
| `;FDFgI` | સામાન્ય | general |
| `HL<,F D]bIq VgI HL<,F DFU" p%FZ` | જીલ્લા મુખ્ય/અન્ય જીલ્લા માર્ગ ઉપર | on a major or other district road |
| `ZFQ8LIqZFHI nMZLDFU" p%FZ` | રાષ્ટ્રીય/રાજ્ય ધોરીમાર્ગ ઉપર | on a national or state highway |

Rows on highways and district roads often have no rates printed; they are
kept, with the category, as the book shows them. So are AMC/AUDA zones whose
rates the book refers to a TP scheme ("-/REFER T.P.S NO-…").
