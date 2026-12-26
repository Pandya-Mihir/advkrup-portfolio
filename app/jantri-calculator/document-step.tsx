"use client";

// Step 3: which document, and its figures. The 32 documents are grouped as
// rules.ts groups them, each with its Schedule I article; only the inputs
// the chosen document uses are shown (form.ts docFields).
import { DOCS, type DocKey } from "@/lib/jantri/rules";
import { docFields, type DocForm } from "@/lib/jantri/form";
import { groupKey, t, type Lang, type StringKey } from "@/lib/jantri/strings";
import { CheckField, Field, NumberField, RadioField, inputClass, options } from "./form-controls";

const DOC_KEYS = Object.keys(DOCS) as DocKey[];
const GROUPS = [...new Set(DOC_KEYS.map((k) => DOCS[k].group))];

/** "Art 20(a)", or nothing for a will (no Schedule I article). */
export function articleOf(doc: DocKey, lang: Lang): string | null {
  const a = DOCS[doc].article;
  return doc === "will" ? null : t("doc.article", lang, { article: a });
}

export function DocumentStep({
  lang, form, set, ews, ewsMixed, deedCount,
}: {
  lang: Lang;
  form: DocForm;
  set: (p: Partial<DocForm>) => void;
  /** Every property on the deed is an EWS house (R28). */
  ews: boolean;
  /** Only some are (R28): the normal rule applies, with a warning. */
  ewsMixed: boolean;
  deedCount: number;
}) {
  const show = docFields(form.doc);
  const art = articleOf(form.doc, lang);
  const n = (k: keyof DocForm, label: StringKey, hint?: string) => (
    <NumberField lang={lang} id={`d-${k}`} label={t(label, lang)} hint={hint} value={form[k] as string} onChange={(v) => set({ [k]: v } as Partial<DocForm>)} />
  );

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <Field id="d-doc" label={t("doc.title", lang)}>
        <select id="d-doc" className={inputClass} value={form.doc} onChange={(e) => set({ doc: e.target.value as DocKey })}>
          {GROUPS.map((g) => (
            <optgroup key={g} label={groupKey(g) ? t(groupKey(g)!, lang) : g}>
              {DOC_KEYS.filter((k) => DOCS[k].group === g).map((k) => {
                const a = articleOf(k, lang);
                return <option key={k} value={k}>{t(`doc.${k}` as StringKey, lang)}{a ? ` · ${a}` : ""}</option>;
              })}
            </optgroup>
          ))}
        </select>
      </Field>
      {art && <p className="t-meta -mt-4">{art}</p>}

      <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
        {show.consideration && n("consideration", "field.consideration",
          [t("field.considerationHint", lang), deedCount > 1 ? t("deed.wholeDeed", lang) : ""].filter(Boolean).join(" "))}
        {show.share && n("share", "field.share", t("field.shareHint", lang))}
        {show.loan && n("loan", "field.loan")}
        {show.lease && (
          <>
            {n("monthlyRent", "field.monthlyRent")}
            {n("months", "field.months")}
            {n("premium", "field.premium")}
            {n("deposit", "field.deposit")}
            {n("taxByTenant", "field.taxByTenant")}
            {n("escalation", "field.escalation")}
          </>
        )}
        {show.saleOnly && n("advancePaid", "field.advancePaid")}
      </div>

      {show.lease && (
        <RadioField name="d-leaseUse" legend={t("field.leaseUse", lang)} value={form.leaseUse}
          options={options(lang, "leaseUse", ["r", "c"] as const)} onChange={(v) => set({ leaseUse: v })} />
      )}
      {(show.saleOnly || show.rep3) && (
        <div className="flex flex-col gap-3">
          {show.saleOnly && <CheckField id="d-agreementFeePaid" label={t("field.agreementFeePaid", lang)} checked={form.agreementFeePaid} onChange={(v) => set({ agreementFeePaid: v })} />}
          {show.rep3 && <CheckField id="d-rep3" label={t("field.rep3", lang)} checked={form.rep3} onChange={(v) => set({ rep3: v })} />}
        </div>
      )}
      {show.ews && ews && <p className="t-body-sm border-l-2 border-[#fe5545] pl-3">{t("field.ews", lang)}</p>}
      {show.ews && ewsMixed && <p className="t-body-sm border-l-2 border-[#fe5545] pl-3">{t("deed.ewsMixed", lang)}</p>}

      {show.transferee && (
        <RadioField name="d-transferee" legend={t("field.transferee", lang)} value={form.transferee}
          options={options(lang, "transferee", ["m", "f"] as const)} onChange={(v) => set({ transferee: v })} />
      )}

      <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-3">
        {n("pages", "field.pages", t("field.pagesHint", lang))}
        {n("copies", "field.copies")}
        {n("extraStamp", "field.extraStamp")}
      </div>
    </div>
  );
}
