"use client";

// The picked place: its notes and links, its rows by book and zone, and the check box.
import { useState } from "react";
import Link from "next/link";
import type { Book, NumberKind, Row } from "@/lib/jantri/types";
import { normNumber, type Match } from "@/lib/jantri/match";
import { currentRates, type RateResult } from "@/lib/jantri/rates";
import { landSection, type Land } from "@/lib/jantri/land";
import { formatINR } from "@/lib/jantri/format";
import { GROUPS, groupOf, notInNaBook, preselected, rowsOf, type Group, type Side } from "@/lib/jantri/lookup";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import type { DholeraLinks, Picked } from "./calculator";
import { ErrorBox, PlaceLine, Spinner, aliasOf, titleCase, type Load } from "./shared";
import { RowCard } from "./row-card";
import { CheckBox } from "./check-box";

const FEW = 12; // rows shown before "Show all"

const GROUP_BOOKS: Record<Group, Book[]> = { urban: ["corp", "np"], agri: ["agri"], na: ["na"] };

export function PlacePanel({
  lang, picked, number, kind, hint, matches, rateResult, provisional, land, fpOn, load, links, onRetry, onUseRow, onNumber, onLand,
}: {
  lang: Lang;
  picked: Picked;
  number: string;
  kind: NumberKind;
  /** The side the typed kind of number points to (R23). */
  hint: Side | null;
  matches: Match[];
  rateResult: RateResult | null;
  /** The rows in use are the para 22 pick before a property type is chosen (R32): labelled provisional where rows compete. */
  provisional: boolean;
  /** The land the property type stands for (landOf); null when it stands for none. */
  land: Land | null;
  /** The Dholera final-plot form is on: no land choice. */
  fpOn: boolean;
  load: Load | undefined;
  links: DholeraLinks[string] | undefined;
  onRetry: () => void;
  onUseRow: (r: Row) => void;
  onNumber: (n: string) => void;
  onLand: (l: Land) => void;
}) {
  const note = picked.note ?? aliasOf(picked)?.note;
  const inUse = rateResult?.sources ?? [];
  const inUseIds = new Set(inUse.map((r) => r.id));
  const n = normNumber(number);
  const rows = load?.status === "ready" ? rowsOf(load.data, picked, kind) : [];
  // R22: the NA book is printed here but not this number; R23: both sides print it.
  const notInNa = notInNaBook(rows, matches, number, inUse);
  const pickSide = inUse.length === 0 && preselected(matches, hint).pickSide;
  const ruralInUse = inUse.some((r) => groupOf(r.book) !== "urban");
  const naInUse = inUse.some((r) => r.book === "na");
  const urbanBooks = picked.books.some((b) => b === "corp" || b === "np");
  const showLand = rows.some((r) => r.book === "agri" || r.book === "na") && !pickSide && !inUse.some((r) => groupOf(r.book) === "urban") && !fpOn;
  const section = showLand && land ? landSection(rows, land, notInNa) : null;
  const gamtal = load?.status === "ready" ? load.data.gamtal[`${picked.taluka}|${picked.area}`] : undefined;
  const gamtalRates = gamtal && land === "na"
    ? currentRates({ gamtal }).rates
    : undefined;
  const gamtalText = gamtalRates
    ? (["gamtalResidential", "gamtalCommercial"] as const)
        .filter((k) => gamtalRates[k] !== undefined)
        .map((k) => `${t(`gamtal.${k}`, lang)} ${t("row.perSqm", lang, { amount: formatINR(gamtalRates[k] ?? 0) })}`)
        .join(", ")
    : "";
  const landNote = section?.derived ? t(land === "na" ? "land.naFromFarm" : "land.farmFromNa", lang) : "";

  return (
    <div className="flex min-w-0 flex-col gap-8 border-t-2 border-[#161513] pt-8">
      <div className="min-w-0">
        {urbanBooks ? <PlaceLine lang={lang} p={picked} /> : (
          <>
            <span className="t-card block break-words">{picked.alias ? `${titleCase(picked.alias)} · ${picked.area}` : picked.area}</span>
            <span className="t-meta mt-1 block break-words">
              {t("place.where", lang, { taluka: titleCase(picked.taluka), district: titleCase(picked.district) })}
              {picked.tp !== null && ` · ${t("row.tp", lang, { tp: picked.tp })}`}
            </span>
          </>
        )}
        {note === "dholera" && (
          <p className="t-body mt-3 border-l-2 border-[#fe5545] pl-4">{t("dholera.note", lang, { taluka: titleCase(picked.taluka) })}</p>
        )}
        {note === "sodhi" && <p className="t-body mt-3 border-l-2 border-[#fe5545] pl-4">{t("sodhi.note", lang)}</p>}
        {links && (
          <ul className="mt-4 flex flex-col gap-2">
            {links.village && (
              <li>
                <Link href={links.village} className="t-action text-[#161513] transition-colors duration-200 hover:text-[#fe5545]">
                  {t("dholera.villageMap", lang)} →
                </Link>
              </li>
            )}
            {links.schemes.map((s) => (
              <li key={s.n}>
                <Link href={s.href} className="t-action leading-snug text-[#161513] transition-colors duration-200 hover:text-[#fe5545]">
                  {t("row.tp", lang, { tp: s.n })}: {t("dholera.tpMap", lang)} →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showLand && (
        <div className="min-w-0">
          <p className="t-card mb-3">{t("land.q", lang)}</p>
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
            {(["farm", "na"] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={land === l}
                onClick={() => onLand(l)}
                className={`t-body block w-full min-w-0 border px-4 py-3 text-left leading-snug transition-colors duration-200 ${
                  land === l ? "border-[#fe5545] bg-white text-[#161513]" : "border-[#cdc6b9] bg-white/50 hover:border-[#fe5545]"
                }`}
              >
                {t(`land.${l}`, lang)}
              </button>
            ))}
          </div>
        </div>
      )}

      {picked.books.length > 0 && (
        load?.status === "error" ? (
          <ErrorBox lang={lang} text={t("status.errorDistrict", lang, { district: picked.district })} detail={load.error} onRetry={onRetry} />
        ) : load?.status !== "ready" ? (
          <Spinner text={t("status.loadingDistrict", lang, { district: picked.district })} />
        ) : (
          <>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="t-body-sm">{t(rows.some((r) => groupOf(r.book) === "urban") ? "place.findUrban" : "place.findRural", lang)}</p>
              {!n && <p className="t-body-sm text-[#161513]/60">{t("place.tip", lang)}</p>}
            </div>
            {pickSide && (
              <p role="status" className="t-body border-l-2 border-[#fe5545] pl-4">{t("match.pickSide", lang, { number: n })}</p>
            )}
            {section && land ? (
              <>
                {landNote && <p className="t-body-sm border-l-2 border-[#fe5545] pl-3">{landNote}</p>}
                {gamtalText && <p className="t-body-sm">{t("land.gamtal", lang, { rates: gamtalText })}</p>}
                <BookSection lang={lang} group={groupOf(section.book)} rows={rows.filter((r) => r.book === section.book)} number={n} notInNa={section.book === "na" && notInNa}
                  pickSide={pickSide} provisional={provisional} view={{ land, derived: section.derived }}
                  matches={matches.filter((m) => m.row.book === section.book)} inUse={inUseIds} onUseRow={onUseRow} onNumber={onNumber} />
              </>
            ) : GROUPS.map((g) => {
              const here = rows.filter((r) => groupOf(r.book) === g);
              if (here.length === 0) return null;
              return (
                <BookSection key={g} lang={lang} group={g} rows={here} number={n} notInNa={g === "na" && notInNa} pickSide={pickSide} provisional={provisional}
                  matches={matches.filter((m) => groupOf(m.row.book) === g)} inUse={inUseIds} onUseRow={onUseRow} onNumber={onNumber} />
              );
            })}
          </>
        )
      )}

      {rateResult && inUse.length > 0 && (
        <CheckBox lang={lang} picked={picked} number={n} rateResult={rateResult} notInNa={notInNa && ruralInUse && !naInUse} />
      )}
    </div>
  );
}

function BookSection({
  lang, group, rows, number, notInNa, pickSide, provisional, view, matches, inUse, onUseRow, onNumber,
}: {
  lang: Lang; group: Group; rows: Row[]; number: string; notInNa: boolean; pickSide: boolean; provisional: boolean; view?: { land: Land; derived: boolean }; matches: Match[]; inUse: Set<number>;
  onUseRow: (r: Row) => void; onNumber: (n: string) => void;
}) {
  const [all, setAll] = useState(false);
  const books = [...new Set(rows.map((r) => r.book))].filter((b) => GROUP_BOOKS[group].includes(b));
  const printed = matches.filter((m) => m.how !== "others");
  const best = printed.length ? printed : matches;
  const bestHow = best[0]?.how;
  const contenders = best.filter((m) => m.how === bestHow);
  const zones = new Set(contenders.map((m) => m.row.zone));
  // The pick is provisional only where several rows compete for it.
  const tentative = provisional && contenders.length > 1;
  const shown: { row: Row; match?: Match }[] = number && matches.length
    ? matches.map((m) => ({ row: m.row, match: m }))
    : rows.map((row) => ({ row }));
  const list = all ? shown : shown.slice(0, FEW);

  // Grouped by zone, in book order.
  const byZone = new Map<string, typeof list>();
  for (const s of list) byZone.set(s.row.zone, [...(byZone.get(s.row.zone) ?? []), s]);

  return (
    <section className="min-w-0">
      <h3 className="t-meta mb-3 text-[#161513]">{view ? t(`land.${view.land}`, lang) : books.map((b) => t(`book.${b}` as StringKey, lang)).join(" · ")}</h3>
      {number && printed.length > 0 && (
        <p className="t-body-sm mb-3">{t("match.rows", lang, { count: printed.length, number })}</p>
      )}
      {number && matches.length === 0 && (
        <p className="t-body-sm mb-3 border-l-2 border-[#fe5545] pl-3">
          {t(notInNa ? "match.notInNa" : "match.none", lang, { number })}
        </p>
      )}
      {/* While the side is still to be picked, nothing is preselected, so the para 22 note would mislead. */}
      {number && zones.size > 1 && !pickSide && (
        <p className="t-body-sm mb-3 border-l-2 border-[#fe5545] pl-3">{t("match.pickZone", lang)}</p>
      )}
      <div className="flex min-w-0 flex-col gap-6">
        {[...byZone].map(([zone, items]) => (
          <div key={zone || "-"} className="min-w-0">
            {zone && <p className="t-meta mb-2">{t("row.zone", lang, { zone })}</p>}
            <ul className="flex min-w-0 flex-col gap-3">
              {items.map(({ row, match }) => (
                <RowCard key={row.id} lang={lang} row={row} match={match} on={inUse.has(row.id)} provisional={tentative} view={view} onUse={() => onUseRow(row)} onNumber={onNumber} />
              ))}
            </ul>
          </div>
        ))}
      </div>
      {!all && shown.length > FEW && (
        <button type="button" onClick={() => setAll(true)} className="t-action mt-4 py-2 hover:text-[#fe5545]">
          {t("match.showAll", lang, { count: shown.length })}
        </button>
      )}
    </section>
  );
}
