"use client";

// The location step: search box, step-by-step cascade, and the picked place.
// The row logic is in lib/jantri/lookup.ts; the pieces are in this folder.
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { DistrictData, NumberKind, Place, Row } from "@/lib/jantri/types";
import { loadDistrict, loadIndex } from "@/lib/jantri/load";
import { parseQuery, searchPlaces, type Hit } from "@/lib/jantri/search";
import {
  chooseRow as chooseRowIn, gamtalOnlyPlaces, matchAll, preselected, rankFor, ratesFor, rowsOf, sideHint, type Side,
} from "@/lib/jantri/lookup";
import { typeOptions } from "@/lib/jantri/advice";
import { bookFor, isAgriLand } from "@/lib/jantri/deed";
import { chooseType, type PropertyForm } from "@/lib/jantri/form";
import { landOf, type Land } from "@/lib/jantri/land";
import { t } from "@/lib/jantri/strings";
import type { CalcState, DholeraLinks, Picked } from "./calculator";
import { ErrorBox, PlaceLine, Spinner, errorText, placeKey, titleCase, type Load } from "./shared";
import { FindAllList, type FindAll } from "./find-all";
import { Cascade } from "./cascade";
import { PlacePanel } from "./place-panel";

type Searched = { q: string; number: string; kind: NumberKind; hint: Side | null; hits: Hit[]; gujarati: boolean };

// ---------- component ----------

export function LocationStep({
  state,
  update,
  setProperty,
  initialVillage,
  dholeraLinks,
}: {
  state: CalcState;
  update: (patch: Partial<CalcState>) => void;
  setProperty: (p: Partial<PropertyForm>) => void;
  initialVillage: string;
  dholeraLinks: DholeraLinks;
}) {
  const { lang, picked, number, matches, rateResult, rowByHand } = state;
  // R32: para 22 ranks the matching rows by the chosen property type's rate.
  const { type: propType, agriClass } = state.property;
  const rank = rankFor(propType, agriClass);
  const [index, setIndex] = useState<Place[] | null>(null);
  const [indexError, setIndexError] = useState<string | null>(null);
  const [indexTry, setIndexTry] = useState(0);
  const [districts, setDistricts] = useState<Record<string, Load>>({});
  const [query, setQuery] = useState(initialVillage);
  const [searched, setSearched] = useState<Searched | null>(null);
  const [allHits, setAllHits] = useState(false);
  const [findAll, setFindAll] = useState<FindAll | null>(null);
  const [kind, setKind] = useState<NumberKind>(null);
  const [hint, setHint] = useState<Side | null>(null);
  const pickId = useRef(0);
  const placeRef = useRef<HTMLDivElement>(null);
  const didInitial = useRef(false);
  const gamtalOnly = useMemo(() => (index ? gamtalOnlyPlaces(index) : new Set<string>()), [index]);

  const hitToPicked = (h: Hit): Picked => ({
    district: h.district, taluka: h.taluka, area: h.area, tp: h.tp, books: h.books,
    ...(h.alias ? { alias: h.alias } : {}), ...(h.note ? { note: h.note } : {}),
    ...(gamtalOnly.has(placeKey(h)) ? { gamtalOnly: true } : {}),
  });

  // ----- loading -----

  useEffect(() => {
    let live = true;
    loadIndex().then(
      (p) => live && (setIndex(p), setIndexError(null)),
      (e: unknown) => live && setIndexError(errorText(e)),
    );
    return () => { live = false; };
  }, [indexTry]);

  async function ensureDistrict(name: string): Promise<DistrictData | null> {
    const cur = districts[name];
    if (cur?.status === "ready") return cur.data;
    setDistricts((s) => ({ ...s, [name]: { status: "loading" } }));
    try {
      const data = await loadDistrict(name);
      setDistricts((s) => ({ ...s, [name]: { status: "ready", data } }));
      return data;
    } catch (e) {
      setDistricts((s) => ({ ...s, [name]: { status: "error", error: errorText(e) } }));
      return null;
    }
  }

  // ----- picking a place and matching the number -----

  function apply(d: DistrictData, p: Picked, num: string, k: NumberKind, h: Side | null) {
    const found = matchAll(rowsOf(d, p, k), num);
    update({ picked: p, number: num, matches: found, rowByHand: false, rateResult: ratesFor(d, p, preselected(found, h, rank).rows) });
  }

  // `h`: the side the kind of number points to; the cascade's kind when not given.
  async function pick(p: Picked, num: string, k: NumberKind, h: Side | null = sideHint(k)) {
    const id = ++pickId.current;
    setKind(k);
    setHint(h);
    update({ picked: p, number: num, matches: [], rateResult: null, rowByHand: false });
    requestAnimationFrame(() => placeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    if (p.books.length === 0) return; // Sodhi: no 2011 rows
    const d = await ensureDistrict(p.district);
    if (d && id === pickId.current) apply(d, p, num, k, h);
  }

  function chooseRow(row: Row) {
    if (!picked) return;
    const load = districts[picked.district];
    if (load?.status !== "ready") return;
    update({ rowByHand: true, rateResult: ratesFor(load.data, picked, chooseRowIn(rateResult?.sources ?? [], row, matches, rank)) });
  }

  // R32: a new property type (or agri class) re-ranks the matching rows,
  // unless the user picked a row by hand. Only the type and class trigger it;
  // the rest is read as it stands.
  useEffect(() => {
    if (!picked || rowByHand || matches.length === 0) return;
    const load = districts[picked.district];
    if (load?.status !== "ready") return;
    const rows = preselected(matches, hint, rank).rows;
    const now = rateResult?.sources ?? [];
    if (rows.length === now.length && rows.every((r, i) => r.id === now[i].id)) return;
    update({ rateResult: ratesFor(load.data, picked, rows) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propType, agriClass]);

  // ----- search -----

  function runSearch(q: string, autoPick: boolean) {
    if (!index) return;
    const parsed = parseQuery(q);
    const hits = searchPlaces(index, q);
    const num = parsed.fp ?? parsed.cs ?? parsed.number ?? "";
    const k: NumberKind = parsed.fp ? "fp" : parsed.cs ? "city-survey" : null;
    const h = sideHint(k, parsed.tp !== undefined);
    setSearched({ q, number: num, kind: k, hint: h, hits, gujarati: /[઀-૿]/.test(q) });
    setAllHits(false);
    setFindAll(null);
    const clear = hits.length === 1 || (autoPick && hits.length > 0 && hits[0].score >= 100 && (hits[1]?.score ?? -1) < hits[0].score);
    if (clear) void pick(hitToPicked(hits[0]), num, k, h);
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    if (query.trim()) runSearch(query, false);
  }

  useEffect(() => {
    if (index && initialVillage && !didInitial.current) {
      didInitial.current = true;
      runSearch(initialVillage, true);
    }
    // runSearch reads only the index and the initial village here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, initialVillage]);

  // Same-named areas: the number can be run across all of them (A §13).
  const sameNamed = useMemo(() => {
    if (!searched || !searched.number || searched.hits.length < 2) return [];
    const first = searched.hits[0].area;
    return searched.hits.filter((h) => h.area === first && h.books.length > 0);
  }, [searched]);

  function runFindAll() {
    if (!searched) return;
    const places = sameNamed.map(hitToPicked);
    setFindAll({ number: searched.number, kind: searched.kind, hint: searched.hint, places });
    for (const p of places) void ensureDistrict(p.district);
  }

  // ----- render -----

  if (!index) {
    return indexError ? (
      <ErrorBox lang={lang} text={t("status.error", lang)} detail={indexError} onRetry={() => { setIndexError(null); setIndexTry((n) => n + 1); }} />
    ) : (
      <Spinner text={t("status.loading", lang)} />
    );
  }

  const hitsShown = searched ? (allHits ? searched.hits : searched.hits.slice(0, 8)) : [];
  const similar = searched && searched.hits.length > 0 && searched.hits[0].score < 70;

  // The land choice sets the property type; the effect on [propType, agriClass] re-ranks the rows.
  function chooseLand(l: Land) {
    const prop = state.property;
    if (l === "na" && landOf(prop.type) === "na") return;
    const book = rateResult ? bookFor(rateResult.sources, isAgriLand({ type: prop.type })) : "na";
    const opts = rateResult ? typeOptions(rateResult, book) : null;
    setProperty(chooseType(l === "farm" ? "agri" : "plot", prop, opts));
  }

  return (
    <div className="flex min-w-0 flex-col gap-12">
      {/* ── Search ── */}
      <form onSubmit={onSearch} className="flex min-w-0 flex-col gap-3" role="search">
        <label htmlFor="jantri-q" className="t-meta text-[#161513]/70">
          {t("search.label", lang)}
        </label>
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
          <input
            id="jantri-q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search.placeholder", lang)}
            autoComplete="off"
            className="t-body min-w-0 flex-1 border-0 border-b border-[#cdc6b9] bg-transparent py-3 leading-tight placeholder:text-[#161513]/35 focus:border-[#fe5545] focus:outline-none"
          />
          <button
            type="submit"
            className="t-action bg-[#fe5545] px-8 py-4 text-white transition-colors duration-200 hover:bg-[#161513]"
          >
            {t("search.button", lang)}
          </button>
        </div>
        <p className="t-body-sm text-[#161513]/60">{t("search.hint", lang)}</p>
      </form>

      {/* ── Search results ── */}
      {searched && (
        <div className="flex min-w-0 flex-col gap-4">
          {searched.hits.length === 0 ? (
            <div>
              <p className="t-body">{t("search.noResults", lang, { q: searched.q })}</p>
              {searched.gujarati && <p className="t-body-sm text-[#161513]/70">{t("search.tryEnglish", lang)}</p>}
            </div>
          ) : (
            <>
              <p className="t-meta">
                {similar ? t("search.similar", lang) : t("search.results", lang, { count: searched.hits.length })}
              </p>
              {sameNamed.length > 1 && (
                <button
                  type="button"
                  onClick={runFindAll}
                  className="t-action self-start border border-[#fe5545] px-4 py-3 text-left leading-snug text-[#fe5545] transition-colors duration-200 hover:bg-[#fe5545] hover:text-white"
                >
                  {t("match.findAll", lang, { number: searched.number, count: sameNamed.length })}
                </button>
              )}
              {findAll && (
                <FindAllList lang={lang} findAll={findAll} districts={districts} onPick={(p) => pick(p, findAll.number, findAll.kind, findAll.hint)} onRetry={runFindAll} />
              )}
              <ul className="flex min-w-0 flex-col divide-y divide-[#cdc6b9]/60 border-y border-[#cdc6b9]/60">
                {hitsShown.map((h) => {
                  const on = picked && placeKey(picked) === placeKey(h);
                  return (
                    <li key={placeKey(h)}>
                      <button
                        type="button"
                        onClick={() => pick(hitToPicked(h), searched.number, searched.kind, searched.hint)}
                        aria-pressed={!!on}
                        className={`block w-full min-w-0 px-1 py-4 text-left transition-colors duration-200 hover:text-[#fe5545] ${on ? "text-[#fe5545]" : ""}`}
                      >
                        <PlaceLine lang={lang} p={hitToPicked(h)} />
                        {h.note === "dholera" && (
                          <span className="t-body-sm mt-1 block text-[#161513]/70">
                            {t("dholera.note", lang, { taluka: titleCase(h.taluka) })}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!allHits && searched.hits.length > hitsShown.length && (
                <button type="button" onClick={() => setAllHits(true)} className="t-action self-start py-2 hover:text-[#fe5545]">
                  {t("match.showAll", lang, { count: searched.hits.length })}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Step by step ── */}
      <Cascade lang={lang} index={index} districts={districts} ensureDistrict={ensureDistrict} onShow={pick} />

      {/* ── The picked place ── */}
      <div ref={placeRef} className="scroll-mt-24">
        {picked && (
          <PlacePanel
            lang={lang}
            picked={picked}
            number={number}
            kind={kind}
            hint={hint}
            matches={matches}
            rateResult={rateResult}
            provisional={!rowByHand && propType === null}
            land={landOf(propType)}
            fpOn={state.fpOn}
            onLand={chooseLand}
            load={districts[picked.district]}
            links={dholeraLinks[placeKey(picked)]}
            onRetry={() => pick(picked, number, kind, hint)}
            onUseRow={chooseRow}
            onNumber={(n) => {
              const load = districts[picked.district];
              if (load?.status === "ready") apply(load.data, picked, n, kind, hint);
            }}
          />
        )}
      </div>
    </div>
  );
}
