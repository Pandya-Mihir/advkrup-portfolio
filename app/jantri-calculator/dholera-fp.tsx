"use client";

// A final plot (F.P.) in a Dholera TP scheme (GR para 24): the 2011 jantri
// prints no F.P. rate, so the plot takes the rate of the survey number(s) it
// was formed from. Each survey is looked up in the village's rural rows
// (lib/jantri/fp-surveys.ts) and its match shown before anything is valued.
import type { Valuation } from "@/lib/jantri/value";
import { valueDholeraFP } from "@/lib/jantri/dholera";
import { DEFAULTS } from "@/lib/jantri/rules";
import { toFpInput, type FpForm } from "@/lib/jantri/form";
import { readySurveys, replaceSurvey, valued, type SurveyLookup } from "@/lib/jantri/fp-surveys";
import { formatArea, formatINR } from "@/lib/jantri/format";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import { AreaField, Notes, NumberField, RadioField, TextField, options } from "./form-controls";
import { ErrorBox, Spinner, titleCase } from "./shared";

export type FpOutcome =
  | { valuation: Valuation }
  | { message: { key: StringKey; vars?: Record<string, string | number> } }
  | { unresolved: string[] } // R30: no value while any survey is part-only or has no row
  | null;

/** The final plot's valuation, with the owner's defaults (DEFAULTS) unless the user chose otherwise. */
export function fpOutcome(fp: FpForm, lookups: SurveyLookup[]): FpOutcome {
  // R30: every entered survey must be found (exact part picked, number printed or
  // covered) before the F.P. gets a value; the form names the ones still open.
  const ready = readySurveys(lookups);
  if (!ready.ready) return { unresolved: ready.unresolved };
  const r = valueDholeraFP(toFpInput(fp, ready.surveys), {
    landClass: fp.landClass ?? DEFAULTS.dholeraLandClass,
    multi: fp.multi ?? DEFAULTS.multiSurvey,
  });
  if (!("error" in r)) return { valuation: r };
  return r.error === "split-mismatch"
    ? { message: { key: "dholera.splitMismatch", vars: { diff: formatArea(r.diffSqm) } } }
    : { message: { key: "dholera.noRate", vars: { survey: r.survey } } };
}

// The row cards' wording for each kind of match.
const STATUS_KEY: Record<SurveyLookup["status"], StringKey> = {
  exact: "match.exact", range: "match.range", parent: "match.parent", others: "match.others",
  part: "dholera.partPick", none: "dholera.surveyNone",
};

export function DholeraFP({
  lang, fp, set, load, onRetry, district, schemes, lookups, outcome,
}: {
  lang: Lang;
  fp: FpForm;
  set: (p: Partial<FpForm>) => void;
  load: "loading" | "error" | "ready";
  onRetry: () => void;
  district: string;
  /** The village's TP schemes, offered as suggestions. */
  schemes: number[];
  lookups: SurveyLookup[];
  outcome: FpOutcome;
}) {
  const landClass = fp.landClass ?? DEFAULTS.dholeraLandClass;
  const multi = fp.multi ?? DEFAULTS.multiSurvey;
  const used = lookups.filter(valued);
  const rateKey = landClass === "open" ? "naResidential" : fp.agriClass === "irr" ? "agriIrrigated" : "agriNonIrrigated";

  return (
    <section aria-labelledby="fp-title" className="flex min-w-0 flex-col gap-6 border-l-2 border-[#fe5545] pl-4 md:pl-6">
      <h3 id="fp-title" className="t-card">{t("dholera.fpTitle", lang)}</h3>
      <p className="t-body-sm measure-wide text-[#161513]/80">{t("dholera.fpIntro", lang)}</p>

      <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-2">
          <NumberField lang={lang} id="fp-scheme" label={t("dholera.scheme", lang)} value={fp.scheme} onChange={(v) => set({ scheme: v })} />
          {schemes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {schemes.map((n) => (
                <button key={n} type="button" onClick={() => set({ scheme: String(n) })} aria-pressed={fp.scheme === String(n)}
                  className={`t-body-sm border px-2 py-0.5 hover:border-[#fe5545] hover:text-[#fe5545] ${fp.scheme === String(n) ? "border-[#fe5545] text-[#fe5545]" : "border-[#161513]/30"}`}>
                  {t("row.tp", lang, { tp: n })}
                </button>
              ))}
            </div>
          )}
        </div>
        <TextField id="fp-no" label={t("dholera.fp", lang)} hint={t("dholera.forRecord", lang)} value={fp.fp} onChange={(v) => set({ fp: v })} />
        <AreaField id="fp-area" lang={lang} label={t("dholera.fpArea", lang)} value={fp.fpArea} unit={fp.unit}
          onValue={(v) => set({ fpArea: v })} onUnit={(u) => set({ unit: u })} />
        <TextField id="fp-surveys" label={t("dholera.surveys", lang)} hint={t("dholera.surveysHint", lang)} value={fp.surveys}
          onChange={(v) => set({ surveys: v })} />
      </div>

      {load === "loading" && <Spinner text={t("status.loadingDistrict", lang, { district })} />}
      {load === "error" && <ErrorBox lang={lang} text={t("status.errorDistrict", lang, { district })} onRetry={onRetry} />}

      {lookups.length > 0 && (
        <ul className="flex min-w-0 flex-col gap-2">
          {lookups.map((l) => (
            <li key={l.number} className={`t-body-sm min-w-0 border bg-white/70 p-3 ${l.status === "exact" ? "border-[#cdc6b9]/70" : "border-[#fe5545]"}`}>
              <p className="t-meta text-[#161513]">{t("numberKind.survey", lang)} {l.number}</p>
              <p className="mt-1">{t(STATUS_KEY[l.status], lang, { survey: l.number, token: l.token ?? "" })}</p>
              {l.status === "part" && l.parts && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {l.parts.map((part) => (
                    <button key={part} type="button" onClick={() => set({ surveys: replaceSurvey(fp.surveys, l.number, part) })}
                      className="t-body-sm border border-[#161513]/30 px-2 py-0.5 hover:border-[#fe5545] hover:text-[#fe5545]">
                      {part}
                    </button>
                  ))}
                </div>
              )}
              {valued(l) && l.rows > 1 && <p className="mt-1">{t("dholera.severalRows", lang, { count: l.rows })}</p>}
              {valued(l) && l.rates && (
                <>
                  <p className="mt-1 break-words text-[#161513]/70">
                    {l.rates.sources.map((r) => t("result.source", lang, { book: t(`book.${r.book}` as StringKey, lang), district: titleCase(district), page: r.page })).join(" · ")}
                  </p>
                  {l.rates.rates[rateKey] !== undefined && (
                    <p className="mt-1 tabular-nums">
                      {t(`rate.${rateKey}` as StringKey, lang)}: {t("row.perSqm", lang, { amount: formatINR(l.rates.rates[rateKey]!) })}
                      {l.rates.derived[rateKey] && <span className="text-[#161513]/60"> · {t("rate.derived", lang, { para: l.rates.derived[rateKey]! })}</span>}
                    </p>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <RadioField name="fp-landClass" legend={t("dholera.landClass", lang)} value={landClass}
        options={options(lang, "landClass", ["open", "agri"] as const)} onChange={(v) => set({ landClass: v })} />
      {landClass === "agri" && (
        <RadioField name="fp-agriClass" legend={t("field.agriClass", lang)} value={fp.agriClass}
          options={options(lang, "agriClass", ["irr", "nonirr"] as const)} onChange={(v) => set({ agriClass: v })} />
      )}
      <p className="t-body-sm border-l-2 border-[#161513]/30 pl-3">
        {t(landClass === "open" ? "dholera.landClassOpen" : "dholera.landClassAgri", lang)}
      </p>

      {used.length > 1 && (
        <>
          <RadioField name="fp-multi" legend={t("dholera.multi", lang)} value={multi}
            options={options(lang, "multi", ["highest", "split"] as const)} onChange={(v) => set({ multi: v })} />
          {multi === "split" && (
            <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
              {used.map((l) => (
                <NumberField lang={lang} key={l.number} id={`fp-part-${l.number}`} label={`${t("dholera.surveyArea", lang, { survey: l.number })} (${t(`unit.${fp.unit}` as StringKey, lang)})`}
                  value={fp.areas[l.number] ?? ""} onChange={(v) => set({ areas: { ...fp.areas, [l.number]: v } })} />
              ))}
            </div>
          )}
        </>
      )}

      <p className="t-body-sm text-[#161513]/70">{t("check.fpSurveys", lang)}</p>

      {outcome && "message" in outcome && <Notes items={[t(outcome.message.key, lang, outcome.message.vars)]} />}
      {outcome && "unresolved" in outcome && <Notes items={[t("dholera.unresolved", lang, { surveys: outcome.unresolved.join(", ") })]} />}
    </section>
  );
}
