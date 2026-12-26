"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { Book, Line, Row } from "@/lib/jantri/types";
import type { Match } from "@/lib/jantri/match";
import type { RateResult } from "@/lib/jantri/rates";
import { loadDistrict } from "@/lib/jantri/load";
import { valueProperty, type Valuation } from "@/lib/jantri/value";
import { DEFAULTS } from "@/lib/jantri/rules";
import { fpRateLines, resolveSurveys, valued } from "@/lib/jantri/fp-surveys";
import { bookFor, deedDuty, deedEntries, forDeed, isAgriLand } from "@/lib/jantri/deed";
import {
  emptyDocForm, emptyFpForm, emptyPropertyForm, toPropertyInput, type DocForm, type FpForm, type PropertyForm,
} from "@/lib/jantri/form";
import { GU_APPROVED, t, type Lang, type StringKey } from "@/lib/jantri/strings";
import { LocationStep } from "./location-step";
import { PropertyStep } from "./property-step";
import { DholeraFP, fpOutcome } from "./dholera-fp";
import { DocumentStep } from "./document-step";
import { Result, type SheetProperty } from "./result";
import { aliasOf, errorText, placeKey, type Load } from "./shared";

/** A place in the 2011 books: one village or urban area, with the books it is printed in. */
export type Picked = {
  district: string;
  taluka: string;
  area: string;
  tp: number | null;
  books: Book[];
  /** Today's name, where the books spell it differently (Dholera aliases). */
  alias?: string;
  note?: "dholera" | "sodhi";
  /** The NA book holds only this village's gamtal rates, no rows. */
  gamtalOnly?: boolean;
};

/** A property already put on the deed ("+ Add another property to this deed"), frozen as it was valued. */
export type DeedEntry = {
  id: number;
  picked: Picked;
  number: string;
  what: { type: StringKey } | { scheme: string; fp: string };
  valuation: Valuation;
  /** The book that stands for this property in the duty engine (deed.ts bookFor). */
  book: Book;
  sources: Row[];
  rateLines: Line[];
  ews: boolean;
};

/**
 * The calculator's state, shared by every step. The location step fills
 * `picked`, `number`, `matches` and `rateResult`; the rows in use are
 * `rateResult.sources` (one urban row, or a rural village's agri and NA
 * rows). The property, Dholera F.P. and document forms hold the inputs as
 * typed (lib/jantri/form.ts converts them); `deed` holds the properties
 * already added to the deed. Valuations and duty are worked out on render.
 */
export type CalcState = {
  lang: Lang;
  picked: Picked | null;
  /** The number as the user typed it (survey, F.P., city survey...). */
  number: string;
  /** Every row that matched the number, across the place's books. */
  matches: Match[];
  /** Current rates from the rows in use; null until a row is in use. */
  rateResult: RateResult | null;
  /**
   * The user picked a row in use ("Use this row"). Until then the rows are
   * the para 22 pick, re-ranked by the property type's rate when the type
   * changes (R32); a row picked by hand stays.
   */
  rowByHand: boolean;
  property: PropertyForm;
  /** "I have a final plot (F.P.) in a Dholera TP scheme" is ticked. */
  fpOn: boolean;
  fp: FpForm;
  doc: DocForm;
  deed: DeedEntry[];
};

/** Site pages for a Dholera village, keyed `${district}|${taluka}|${area}` (2011 names). */
export type DholeraLinks = Record<string, { village?: string; schemes: { n: number; href: string }[] }>;

export function Calculator({
  initialLang,
  initialVillage,
  dholeraLinks,
}: {
  initialLang: Lang;
  /** `?village=`: free text put in the search box and searched on load (a name, not a slug). */
  initialVillage: string;
  dholeraLinks: DholeraLinks;
}) {
  const router = useRouter();
  const [state, setState] = useState<CalcState>({
    lang: initialLang,
    picked: null,
    number: "",
    matches: [],
    rateResult: null,
    rowByHand: false,
    property: emptyPropertyForm(),
    fpOn: false,
    fp: emptyFpForm(),
    doc: emptyDocForm(),
    deed: [],
  });
  const update = useCallback((patch: Partial<CalcState>) => setState((s) => ({ ...s, ...patch })), []);
  const setProperty = (p: Partial<PropertyForm>) => setState((s) => ({ ...s, property: { ...s.property, ...p } }));
  const setFp = (p: Partial<FpForm>) => setState((s) => ({ ...s, fp: { ...s.fp, ...p } }));
  const setDoc = (p: Partial<DocForm>) => setState((s) => ({ ...s, doc: { ...s.doc, ...p } }));
  const { lang, picked, number, rateResult, property, fp, doc, deed } = state;
  const propertyRef = useRef<HTMLElement>(null);
  const nextId = useRef(1);

  // ----- Dholera final plot: the village's rows, for its survey numbers -----
  const isDholera = !!picked && (picked.note ?? aliasOf(picked)?.note) === "dholera";
  const fpActive = isDholera && state.fpOn;
  const district = picked?.district ?? "";
  const [fpLoad, setFpLoad] = useState<{ district: string; load: Load } | null>(null);
  const [fpTry, setFpTry] = useState(0);
  useEffect(() => {
    if (!fpActive || !district) return;
    let live = true;
    // Module-cached: resolves at once when the location step has loaded it.
    loadDistrict(district).then(
      (data) => live && setFpLoad({ district, load: { status: "ready", data } }),
      (e: unknown) => live && setFpLoad({ district, load: { status: "error", error: errorText(e) } }),
    );
    return () => { live = false; };
  }, [fpActive, district, fpTry]);
  const fpState = fpLoad?.district === district ? fpLoad.load : { status: "loading" as const };
  const fpData = fpState.status === "ready" ? fpState.data : null;
  const lookups = useMemo(
    () => (fpActive && fpData && picked ? resolveSurveys(fpData, picked, fp.surveys) : []),
    [fpActive, fpData, picked, fp.surveys],
  );
  const outcome = fpActive && fpData ? fpOutcome(fp, lookups) : null;

  // ----- the property being valued now -----
  const propBook = rateResult ? bookFor(rateResult.sources, isAgriLand({ type: property.type })) : "na";
  let current: DeedEntry | null = null;
  if (picked && fpActive) {
    if (outcome && "valuation" in outcome) {
      const used = lookups.filter(valued);
      const sources = [...new Map(used.flatMap((l) => l.rates?.sources ?? []).map((r) => [r.id, r])).values()];
      current = {
        id: 0, picked, number: used.map((l) => l.number).join(", "), what: { scheme: fp.scheme.trim(), fp: fp.fp.trim() },
        valuation: outcome.valuation, book: bookFor([], isAgriLand({ fpLandClass: fp.landClass ?? DEFAULTS.dholeraLandClass })),
        sources, rateLines: fpRateLines(lookups), ews: false,
      };
    }
  } else if (picked && rateResult) {
    const input = toPropertyInput(property, propBook);
    if (input) {
      current = {
        id: 0, picked, number, what: { type: `prop.${input.type}` as StringKey },
        valuation: valueProperty(input, rateResult, { book: propBook }), book: propBook,
        sources: rateResult.sources, rateLines: rateResult.lines, ews: "addOns" in input && !!input.addOns.ews,
      };
    }
  }

  // ----- the deed: every property added, plus the current one once it has a value -----
  const entries = deedEntries(deed, current);
  const { jv, ews, duty, compare, notes: deedNotes } = deedDuty(entries, doc);

  function addAnother() {
    if (!current || current.valuation.value <= 0) return;
    const entry = { ...current, id: nextId.current++ };
    setState((s) => ({
      ...s,
      deed: [...s.deed, entry],
      property: { ...emptyPropertyForm(), type: s.property.type },
      fp: { ...emptyFpForm(), scheme: s.fp.scheme, landClass: s.fp.landClass, multi: s.fp.multi },
    }));
    requestAnimationFrame(() => propertyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  const remove = (id: number) => setState((s) => ({ ...s, deed: s.deed.filter((e) => e.id !== id) }));

  const sheet: SheetProperty[] = entries.map((e) => ({
    key: e === current ? "current" : String(e.id),
    picked: e.picked,
    number: e.number,
    label: "type" in e.what
      ? t(e.what.type, lang)
      : [t("dholera.fpTitle", lang), e.what.scheme && t("row.tp", lang, { tp: e.what.scheme }), e.what.fp && `${t("dholera.fp", lang)} ${e.what.fp}`].filter(Boolean).join(" · "),
    valuation: forDeed(e.valuation, deedNotes),
    sources: e.sources,
    rateLines: e.rateLines,
    ...(e === current ? {} : { onRemove: () => remove(e.id) }),
  }));

  // The language lives in the state; the URL mirrors it so a Gujarati link can
  // be shared, and the server re-renders the page's own copy in that language.
  function toggleLang() {
    const next: Lang = lang === "en" ? "gu" : "en";
    update({ lang: next });
    const params = new URLSearchParams(window.location.search);
    if (next === "gu") params.set("lang", "gu");
    else params.delete("lang");
    const qs = params.toString();
    router.replace(`${window.location.pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
  }

  const showProperty = !!picked && (!!rateResult || isDholera);
  const links = picked ? dholeraLinks[placeKey(picked)] : undefined;

  return (
    <div lang={lang === "gu" ? "gu" : undefined}>
      <Step n={1} id="step-location" title={t("step.location", lang)} lang={lang}
        top={
          <button
            type="button"
            onClick={toggleLang}
            lang={lang === "en" ? "gu" : "en"}
            className="t-action border border-[#161513]/20 px-4 py-3 transition-colors duration-200 hover:border-[#fe5545] hover:text-[#fe5545]"
          >
            {t("lang.toggle", lang)}
          </button>
        }
      >
        {lang === "gu" && !GU_APPROVED && (
          <p className="t-body-sm -mt-4 mb-8 text-[#161513]/60">{t("lang.draft", lang)}</p>
        )}
        <LocationStep state={state} update={update} setProperty={setProperty} initialVillage={initialVillage} dholeraLinks={dholeraLinks} />
      </Step>

      {showProperty && (
        <Step n={2} id="step-property" title={t("step.property", lang)} lang={lang} sectionRef={propertyRef}>
          <PropertyStep
            lang={lang}
            rateResult={rateResult}
            book={propBook}
            form={property}
            set={setProperty}
            fpOn={fpActive}
            onFpOn={(on) => update({ fpOn: on })}
            valuation={fpActive ? (outcome && "valuation" in outcome ? outcome.valuation : null) : current ? forDeed(current.valuation, deedNotes) : null}
            dholera={isDholera ? (
              <DholeraFP
                lang={lang}
                fp={fp}
                set={setFp}
                load={fpState.status}
                onRetry={() => setFpTry((n) => n + 1)}
                district={district}
                schemes={links?.schemes.map((s) => s.n) ?? []}
                lookups={lookups}
                outcome={outcome}
              />
            ) : null}
          />
        </Step>
      )}

      {entries.length > 0 && (
        <>
          <Step n={3} id="step-document" title={t("step.document", lang)} lang={lang}>
            <DocumentStep lang={lang} form={doc} set={setDoc} ews={ews} ewsMixed={deedNotes.includes("ewsMixed")} deedCount={entries.length} />
          </Step>
          <Step n={4} id="step-result" title={t("step.result", lang)} lang={lang}>
            <Result lang={lang} properties={sheet} jv={jv} doc={doc.doc} duty={duty} deedNotes={deedNotes} compare={compare} onAdd={addAnother} />
          </Step>
        </>
      )}
    </div>
  );
}

function Step({
  n, id, title, lang, top, sectionRef, children,
}: {
  n: number; id: string; title: string; lang: Lang; top?: ReactNode;
  sectionRef?: React.Ref<HTMLElement>; children: ReactNode;
}) {
  return (
    <section
      ref={sectionRef}
      aria-labelledby={id}
      className={`scroll-mt-20 border-t border-[#cdc6b9]/40 px-6 py-12 md:px-12 md:py-16 ${n % 2 ? "bg-[#eeebe5]" : "bg-[#f6f4f0]"}`}
    >
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="t-meta">{t("step.n", lang, { n })}</p>
          {top}
        </div>
        <h2 id={id} className="t-section mb-8">{title}</h2>
        {children}
      </div>
    </section>
  );
}
