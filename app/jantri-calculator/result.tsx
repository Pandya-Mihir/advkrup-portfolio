"use client";

// Step 4: the working sheet. Each property on the deed with its rows, rates
// and valuation lines; the deed's combined value; the document's duty, fee,
// office charges and total with every line and its paragraph; the notes;
// then the compare table. The sheet (#jantri-sheet) is what prints
// (print.css): the buttons and the compare table stay on screen only, and
// the credit line and disclaimer print with it.
import type { Line, Row } from "@/lib/jantri/types";
import type { Valuation } from "@/lib/jantri/value";
import type { DutyResult } from "@/lib/jantri/duty";
import type { DocKey } from "@/lib/jantri/rules";
import { formatINR } from "@/lib/jantri/format";
import { paraLabel, warningText } from "@/lib/jantri/advice";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import type { Picked } from "./calculator";
import { CompareTable, type CompareRow } from "./compare-table";
import { articleOf } from "./document-step";
import { Notes } from "./form-controls";
import { titleCase } from "./shared";

export type SheetProperty = {
  key: string;
  picked: Picked;
  number: string;
  /** What the property is, in the page's language. */
  label: string;
  valuation: Valuation;
  /** The rows the rates came from, and the rate working. */
  sources: Row[];
  rateLines: Line[];
  onRemove?: () => void;
};

export function Result({
  lang, properties, jv, doc, duty, deedNotes, compare, onAdd,
}: {
  lang: Lang;
  properties: SheetProperty[];
  jv: number;
  doc: DocKey;
  duty: DutyResult;
  /** The deed's own notes (deed.ts deedDuty): mixed EWS, mixed agricultural land for TDS. */
  deedNotes: ("ewsMixed" | "tdsMixed")[];
  compare: CompareRow[];
  onAdd: () => void;
}) {
  const many = properties.length > 1;
  const art = articleOf(doc, lang);
  const notes = duty.notes.map((n) =>
    n === "tds" ? t("note.tds", lang, { amount: formatINR(duty.tds ?? 0) }) : t(`note.${n}` as StringKey, lang))
    .concat(deedNotes.map((n) => t(n === "ewsMixed" ? "deed.ewsMixed" : "note.tdsMixed", lang)));
  const missing: StringKey | null = duty.missing === "loan" ? "result.enterLoan"
    : duty.missing === "consideration" ? (duty.notes.includes("ews") ? "result.enterAllotment" : "result.enterSalePrice")
    : null;
  const totals: [StringKey, number, boolean?][] = [
    ["result.valueForDuty", duty.valueForDuty],
    ["result.stamp", duty.stamp],
    ["result.reg", duty.reg],
    ["result.office", duty.office],
    ["result.total", duty.total, true],
  ];

  return (
    <div className="flex min-w-0 flex-col gap-10">
      <div id="jantri-sheet" className="flex min-w-0 flex-col gap-8 border-2 border-[#161513] bg-white p-5 md:p-8 print:border-0 print:p-0">
        <h3 className="t-card">{t("page.title", lang)}</h3>
        {lang === "gu" && <p className="t-body-sm -mt-4 text-[#161513]/60">{t("lang.workingEnglish", lang)}</p>}
        {many && <p className="t-meta -mt-4">{t("deed.count", lang, { count: properties.length })}</p>}

        {properties.map((p, i) => (
          <section key={p.key} className="flex min-w-0 flex-col gap-3 border-t border-[#cdc6b9] pt-5 print:break-inside-avoid">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                {many && <p className="t-meta">{t("deed.property", lang, { n: i + 1 })}</p>}
                <p className="t-body break-words font-medium">{p.label}</p>
                <p className="t-body-sm break-words text-[#161513]/70">
                  {[p.picked.alias ? `${p.picked.area} (${titleCase(p.picked.alias)})` : p.picked.area, p.picked.taluka, p.picked.district,
                    p.number ? `${t("check.number", lang)} ${p.number}` : null].filter(Boolean).join(" · ")}
                </p>
              </div>
              {p.onRemove && (
                <button type="button" onClick={p.onRemove} className="t-action border border-[#161513]/30 px-3 py-2 hover:border-[#fe5545] hover:text-[#fe5545] print:hidden">
                  {t("deed.removeProperty", lang)}
                </button>
              )}
            </div>
            {p.sources.length > 0 && (
              <ul className="flex flex-col gap-0.5">
                {p.sources.map((r) => (
                  <li key={r.id} className="t-body-sm break-words text-[#161513]/70">
                    {t("result.source", lang, { book: t(`book.${r.book}` as StringKey, lang), district: titleCase(p.picked.district), page: r.page })}
                    {r.zone ? ` · ${t("row.zone", lang, { zone: r.zone })}` : ""}
                  </li>
                ))}
              </ul>
            )}
            {p.rateLines.length > 0 && (
              <>
                <h4 className="t-meta mt-2 text-[#161513]">{t("result.rates", lang)}</h4>
                <Lines lang={lang} lines={p.rateLines} />
              </>
            )}
            <h4 className="t-meta mt-2 text-[#161513]">{t("result.working", lang)}</h4>
            <Lines lang={lang} lines={p.valuation.lines} />
            <Notes items={p.valuation.warnings.map((w) => warningText(w, lang))} />
            <Total label={t("result.jantriValue", lang)} amount={p.valuation.value} />
          </section>
        ))}

        {many && (
          <div className="border-t-2 border-[#161513] pt-4">
            <Total label={t("deed.combined", lang)} amount={jv} strong />
          </div>
        )}

        <section className="flex min-w-0 flex-col gap-3 border-t border-[#cdc6b9] pt-5 print:break-inside-avoid">
          <p className="t-meta">{t("step.document", lang)}</p>
          <p className="t-body break-words font-medium">
            {t(`doc.${doc}` as StringKey, lang)}{art ? <span className="t-body-sm font-normal text-[#161513]/70"> · {art}</span> : null}
          </p>
          <Lines lang={lang} lines={duty.lines} />
        </section>

        {missing ? (
          <p role="status" className="t-body border-t-2 border-[#161513] pt-4 text-[#fe5545] print:text-[#161513]">{t(missing, lang)}</p>
        ) : (
          <dl className="flex min-w-0 flex-col border-t-2 border-[#161513] pt-2 print:break-inside-avoid">
            {totals.map(([k, v, strong]) => (
              <div key={k} className={`flex flex-wrap items-baseline justify-between gap-x-4 py-2 ${strong ? "border-t border-[#161513]" : "border-b border-[#cdc6b9]/50"}`}>
                <dt className={strong ? "t-card" : "t-body"}>{t(k, lang)}</dt>
                <dd className={`tabular-nums ${strong ? "t-card text-[#fe5545] print:text-[#161513]" : "t-body"}`}>{formatINR(v)}</dd>
              </div>
            ))}
          </dl>
        )}

        <Notes items={notes} />

        <div className="hidden flex-col gap-2 border-t border-[#cdc6b9] pt-4 print:flex">
          <p className="t-body-sm">{t("credit", lang)}</p>
          <p className="t-body-sm">{t("disclaimer", lang)}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row print:hidden">
        <button type="button" onClick={onAdd}
          className="t-action border border-[#161513] px-6 py-4 text-left transition-colors duration-200 hover:bg-[#161513] hover:text-[#f6f4f0]">
          + {t("deed.addProperty", lang)}
        </button>
        <button type="button" onClick={() => window.print()}
          className="t-action bg-[#fe5545] px-6 py-4 text-left text-white transition-colors duration-200 hover:bg-[#161513]">
          {t("result.print", lang)}
        </button>
      </div>

      <div className="print:hidden">
        <CompareTable lang={lang} rows={compare} current={doc} />
      </div>
    </div>
  );
}

function Lines({ lang, lines }: { lang: Lang; lines: Line[] }) {
  return (
    <ul lang="en" className="flex min-w-0 flex-col">
      {lines.map((l, i) => (
        <li key={i} className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-[#cdc6b9]/50 py-2">
          <span className="t-body-sm min-w-0 flex-1 basis-56 break-words">
            {l.text}
            {/* The chip is left out when the line already names its paragraph. */}
            {l.para && !l.text.includes(paraLabel(l.para, "en")) && (
              <span lang={lang === "gu" ? "gu" : "en"} className="t-body-sm ml-2 inline-block whitespace-nowrap bg-[#eeebe5] px-1.5 text-[#161513]/80 print:border print:border-[#cdc6b9]">
                {paraLabel(l.para, lang)}
              </span>
            )}
          </span>
          {l.amount !== undefined && <span className="t-body-sm shrink-0 tabular-nums">{formatINR(l.amount)}</span>}
        </li>
      ))}
    </ul>
  );
}

function Total({ label, amount, strong }: { label: string; amount: number; strong?: boolean }) {
  return (
    <p className="flex flex-wrap items-baseline justify-between gap-x-4">
      <span className={strong ? "t-card" : "t-meta text-[#161513]"}>{label}</span>
      <span className="t-card tabular-nums">{formatINR(amount)}</span>
    </p>
  );
}
