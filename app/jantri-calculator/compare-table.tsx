// Every document whose duty follows from the jantri value alone, side by
// side, on the same figures (A §12.3; compareDocs). Lease, loan and auction
// documents need their own figures, so they are not listed.
import type { DocKey } from "@/lib/jantri/rules";
import type { CompareRow } from "@/lib/jantri/duty";
import { formatINR } from "@/lib/jantri/format";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import { articleOf } from "./document-step";

export type { CompareRow };

// A row whose price input is blank (an EWS deed with no allotment price) has no figures to show.
const money = (r: CompareRow, v: number) => (r.missing ? "—" : formatINR(v));

export function CompareTable({ lang, rows, current }: { lang: Lang; rows: CompareRow[]; current: DocKey }) {
  return (
    <section aria-labelledby="compare-title" className="min-w-0">
      <h3 id="compare-title" className="t-card mb-2">{t("compare.title", lang)}</h3>
      <p className="t-body-sm mb-4 text-[#161513]/70">{t("compare.note", lang)}</p>
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[20rem] border-collapse text-left">
          <thead>
            <tr className="t-meta border-b border-[#161513]">
              <th scope="col" className="py-2 pr-3 font-normal">{t("compare.doc", lang)}</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">{t("compare.stamp", lang)}</th>
              <th scope="col" className="py-2 pr-3 text-right font-normal">{t("compare.reg", lang)}</th>
              <th scope="col" className="py-2 text-right font-normal">{t("compare.total", lang)}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const art = articleOf(r.doc, lang);
              const on = r.doc === current;
              return (
                <tr key={r.doc} className={`t-body-sm border-b border-[#cdc6b9]/60 align-top ${on ? "bg-white text-[#fe5545]" : ""}`}>
                  <th scope="row" className="py-2 pr-3 font-normal">
                    <span className="block break-words">{t(`doc.${r.doc}` as StringKey, lang)}</span>
                    {art && <span className="block text-[#161513]/60">{art}</span>}
                  </th>
                  <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums">{money(r, r.stamp)}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums">{money(r, r.reg)}</td>
                  <td className="whitespace-nowrap py-2 text-right tabular-nums">{money(r, r.total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
