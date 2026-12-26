// "Check this is your property": the place, the number, the book and page of
// every row in use, where to confirm the number, and the current rates.
import type { NumberKind, RateKey, Row } from "@/lib/jantri/types";
import type { RateResult } from "@/lib/jantri/rates";
import { groupOf } from "@/lib/jantri/lookup";
import { formatINR } from "@/lib/jantri/format";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import type { Picked } from "./calculator";
import { titleCase } from "./shared";

const KIND_ADVICE: Partial<Record<Exclude<NumberKind, null>, StringKey>> = {
  fp: "check.fpRow", survey: "check.surveyRow", block: "check.surveyRow", "city-survey": "check.citySurveyRow",
};

export function CheckBox({
  lang, picked, number, rateResult, notInNa,
}: {
  lang: Lang; picked: Picked; number: string; rateResult: RateResult;
  /** The number is not in the NA book, so the NA rates came from para 18 (R22). */
  notInNa: boolean;
}) {
  const rows = rateResult.sources;
  const tp = picked.tp ?? rows.find((r) => r.tp !== null)?.tp ?? null;
  const zones = [...new Set(rows.map((r) => r.zone).filter(Boolean))];
  // The rural books carry no number kind: their rows list survey (or block) numbers.
  const adviceOf = (r: Row) => (r.kind ? KIND_ADVICE[r.kind] : groupOf(r.book) === "urban" ? undefined : "check.surveyRow");
  const advice = [...new Set(rows.map(adviceOf).filter((k): k is StringKey => !!k))];
  const keys = Object.keys(rateResult.rates) as RateKey[];
  const items: [string, string][] = [
    [t("check.village", lang), picked.alias ? `${picked.area} (${titleCase(picked.alias)})` : picked.area],
    [t("check.talukaDistrict", lang), `${picked.taluka}, ${picked.district}`],
    ...(tp !== null ? [[t("check.tp", lang), String(tp)] as [string, string]] : []),
    ...(zones.length ? [[t("check.zone", lang), zones.join(", ")] as [string, string]] : []),
    [t("check.number", lang), number || "—"],
  ];
  return (
    <section aria-labelledby="check-title" className="min-w-0 border-2 border-[#161513] bg-white p-5 md:p-7">
      <h3 id="check-title" className="t-card mb-5">{t("check.title", lang)}</h3>
      <dl className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
        {items.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="t-meta">{k}</dt>
            <dd className="t-body min-w-0 break-words">{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-5 flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.id} className="t-body-sm break-words">
            {t("result.source", lang, { book: t(`book.${r.book}` as StringKey, lang), district: titleCase(picked.district), page: r.page })}
          </li>
        ))}
      </ul>
      {advice.map((k) => (
        <p key={k} className="t-body-sm mt-3 border-l-2 border-[#fe5545] pl-3">{t(k, lang)}</p>
      ))}
      {notInNa && <p className="t-body-sm mt-3 border-l-2 border-[#fe5545] pl-3">{t("match.notInNa", lang, { number })}</p>}

      <h4 className="t-meta mb-2 mt-6 text-[#161513]">{t("result.rates", lang)}</h4>
      <ul className="flex flex-col gap-1">
        {keys.map((k) => (
          <li key={k} className="t-body-sm flex flex-wrap justify-between gap-x-4 border-b border-[#cdc6b9]/50 py-1">
            <span>{t(`rate.${k}` as StringKey, lang)}</span>
            <span className="tabular-nums">
              {t("row.perSqm", lang, { amount: formatINR(rateResult.rates[k] ?? 0) })}
              {rateResult.derived[k] && <span className="text-[#161513]/60"> · {t("rate.derived", lang, { para: rateResult.derived[k]! })}</span>}
            </span>
          </li>
        ))}
      </ul>
      <details className="mt-4">
        <summary className="t-action cursor-pointer py-2">{t("result.working", lang)}</summary>
        {lang === "gu" && <p className="t-body-sm mt-2 text-[#161513]/60">{t("lang.workingEnglish", lang)}</p>}
        <ul lang="en" className="mt-2 flex list-disc flex-col gap-1 pl-5">
          {rateResult.lines.map((l, i) => <li key={i} className="t-body-sm break-words">{l.text}</li>)}
        </ul>
      </details>
      <p className="t-body-sm mt-5 text-[#161513]/70">{t("check.notYours", lang)}</p>
    </section>
  );
}
