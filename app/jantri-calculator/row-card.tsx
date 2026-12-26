// One jantri row: its numbers, how the number matched, its zone and its rates, in plain words.
import type { RateKey, Row } from "@/lib/jantri/types";
import type { Match } from "@/lib/jantri/match";
import { currentRates } from "@/lib/jantri/rates";
import { groupOf } from "@/lib/jantri/lookup";
import { LAND_KEYS, type Land } from "@/lib/jantri/land";
import { UNITS } from "@/lib/jantri/rules";
import { formatINR } from "@/lib/jantri/format";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";

const HOW_KEY: Record<Match["how"], StringKey> = {
  exact: "match.exact", part: "match.part", parent: "match.parent", range: "match.range", others: "match.others",
};
const AGRI_KEYS: RateKey[] = ["agriIrrigated", "agriNonIrrigated", "kharaba", "mineral"];

export function RowCard({
  lang, row, match, on, provisional = false, view, onUse, onNumber,
}: {
  lang: Lang; row: Row; match?: Match; on: boolean;
  /** In use as the para 22 pick before a property type is chosen (R32). */
  provisional?: boolean;
  /** The land the owner chose: show only its rates (derived ones too). Absent: the row's printed rates. */
  view?: { land: Land; derived: boolean };
  onUse: () => void; onNumber: (n: string) => void;
}) {
  const g = groupOf(row.book);
  const cur = currentRates({ [g]: row });
  // A land's rates in LAND_KEYS order (house before shop); the printed rates highest first.
  const keys = view
    ? LAND_KEYS[view.land].filter((k) => cur.rates[k] !== undefined)
    : (Object.keys(row.rates) as RateKey[]).sort((a, b) => (cur.rates[b] ?? 0) - (cur.rates[a] ?? 0));
  const long = row.numbers.length > 140;
  const rural = g !== "urban";
  const numbersKey = rural ? "row.surveyNos" : "row.nos";
  const meta = [
    row.category && row.category !== "general" ? t(`category.${row.category}` as StringKey, lang) : "",
    row.zone ? t("row.zone", lang, { zone: row.zone }) : "",
    row.tp !== null ? t("row.tp", lang, { tp: row.tp }) : "",
  ].filter(Boolean).join(" · ");
  const derivedText = (para: string) =>
    t(para === "18" ? "row.fromFarm" : para === "19" ? "row.fromNa" : para === "17" ? "row.fromHouse" : "rate.derived", lang, { para });
  return (
    <li className={`min-w-0 border bg-white/70 p-4 ${on ? "border-[#fe5545]" : "border-[#cdc6b9]/70"}`}>
      {row.numbers && (
        long ? (
          <details>
            <summary className="t-body cursor-pointer break-words text-[#161513] [overflow-wrap:anywhere]">
              {t(numbersKey, lang, { numbers: `${row.numbers.slice(0, 140)}…` })} <span className="t-action text-[#161513]">{t("row.allNumbers", lang)}</span>
            </summary>
            <p className="t-body mt-1 break-words text-[#161513] [overflow-wrap:anywhere]">{row.numbers}</p>
          </details>
        ) : (
          <p className="t-body break-words text-[#161513] [overflow-wrap:anywhere]">{t(numbersKey, lang, { numbers: row.numbers })}</p>
        )
      )}
      {match && (
        <p className="t-body-sm mt-2 text-[#161513]">{t(HOW_KEY[match.how], lang, { token: match.token ?? "" })}</p>
      )}
      {match?.parts && match.parts.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {match.parts.map((p) => (
            <button key={p} type="button" onClick={() => onNumber(p)}
              className="t-body-sm border border-[#161513]/30 px-2 py-0.5 hover:border-[#fe5545] hover:text-[#fe5545]">
              {p}
            </button>
          ))}
        </div>
      )}
      {meta && <p className="t-body-sm mt-2 text-[#161513]/60">{meta}</p>}
      <ul className="mt-3 flex flex-col gap-2">
        {keys.length === 0 && <li className="t-body-sm text-[#161513]/60">{t("row.noRate", lang)}</li>}
        {keys.map((k) => (
          <li key={k} className="t-body-sm bg-[#eeebe5] px-3 py-2">
            <p className="flex flex-wrap justify-between gap-x-4">
              <span>{t(`card.${k}` as StringKey, lang)}</span>
              <span className="tabular-nums">
                {t("row.perSqm", lang, { amount: formatINR(cur.rates[k] ?? 0) })}
                {row.book === "agri" && AGRI_KEYS.includes(k) && <> · {t("row.perAcre", lang, { amount: formatINR((cur.rates[k] ?? 0) * UNITS.acre) })}</>}
              </span>
            </p>
            {/* When every rate is worked out, the note above the section says so once. */}
            {view && !view.derived && cur.derived[k] && <p className="mt-0.5 text-[#161513]/60">{derivedText(cur.derived[k]!)}</p>}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        {on ? (
          <span className="t-action text-[#fe5545]">{t(provisional ? "row.selectedProvisional" : "row.selected", lang)}</span>
        ) : (
          <button type="button" onClick={onUse} className="t-action border border-[#161513]/30 px-4 py-2 hover:border-[#fe5545] hover:text-[#fe5545]">
            {t(rural ? "row.pickLand" : "row.pickArea", lang)}
          </button>
        )}
        <span className="t-meta">{t("row.jantriPage", lang, { page: row.page })}</span>
      </div>
    </li>
  );
}
