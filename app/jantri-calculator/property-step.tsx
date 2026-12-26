"use client";

// Step 2: what the property is. The 9 types, each disabled when the rows in
// use print no rate for it (with A §4's advice); the chosen type's inputs;
// and, for a Dholera village, the final plot (F.P.) form instead.
import { useMemo, type ReactNode } from "react";
import type { Book } from "@/lib/jantri/types";
import type { RateResult } from "@/lib/jantri/rates";
import { chooseType, type PropertyForm } from "@/lib/jantri/form";
import { typeOptions, warningText } from "@/lib/jantri/advice";
import { PROPERTY_TYPES, type PropertyType, type Valuation } from "@/lib/jantri/value";
import { formatINR } from "@/lib/jantri/format";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import { PropertyFields } from "./property-fields";
import { CheckField, Notes } from "./form-controls";

export function PropertyStep({
  lang, rateResult, book, form, set, dholera, fpOn, onFpOn, valuation,
}: {
  lang: Lang;
  rateResult: RateResult | null;
  book: Book;
  form: PropertyForm;
  set: (p: Partial<PropertyForm>) => void;
  /** The Dholera F.P. form, for a Dholera village; null elsewhere. */
  dholera: ReactNode | null;
  fpOn: boolean;
  onFpOn: (on: boolean) => void;
  /** The current property's valuation, when a type is chosen. */
  valuation: Valuation | null;
}) {
  const opts = useMemo(() => (rateResult ? typeOptions(rateResult, book) : null), [rateResult, book]);

  const choose = (type: PropertyType) => set(chooseType(type, form, opts));

  return (
    <div className="flex min-w-0 flex-col gap-10">
      {dholera !== null && (
        <CheckField id="p-fp" label={t("dholera.fpOffer", lang)} checked={fpOn} onChange={onFpOn} />
      )}

      {fpOn && dholera}

      {!fpOn && opts && (
        <>
          <fieldset className="min-w-0">
            <legend className="t-card mb-5">{t("prop.title", lang)}</legend>
            <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PROPERTY_TYPES.map((type) => {
                const o = opts[type];
                const on = form.type === type;
                return (
                  <li key={type} className="min-w-0">
                    <button
                      type="button"
                      disabled={!o.ok}
                      aria-pressed={on}
                      onClick={() => choose(type)}
                      className={`t-body block h-full w-full min-w-0 border px-4 py-3 text-left leading-snug transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
                        on ? "border-[#fe5545] bg-white text-[#161513]" : "border-[#cdc6b9] bg-white/50 hover:border-[#fe5545]"
                      }`}
                    >
                      <span className="block break-words">{t(`prop.${type}` as StringKey, lang)}</span>
                      {!o.ok && o.advice && (
                        <span className="t-body-sm mt-1 block break-words text-[#161513]/70">{warningText(o.advice, lang)}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </fieldset>

          {form.type && opts[form.type] && (
            <PropertyFields lang={lang} form={form} set={set} opt={opts[form.type]} book={book} />
          )}
        </>
      )}

      {valuation && (
        <div className="flex min-w-0 flex-col gap-3 border-t border-[#cdc6b9]/60 pt-6">
          <p className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="t-meta">{t("result.jantriValue", lang)}</span>
            <span className="t-card tabular-nums">{formatINR(valuation.value)}</span>
          </p>
          <Notes items={valuation.warnings.map((w) => warningText(w, lang))} />
        </div>
      )}
    </div>
  );
}
