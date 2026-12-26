// Form controls shared by the property, Dholera F.P. and document steps, in
// the cascade's style: labels in t-meta, inputs underlined, no boxes.
import type { ReactNode } from "react";
import { UNITS, type UnitKey } from "@/lib/jantri/rules";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import { unreadable } from "@/lib/jantri/form";

const baseInput =
  "t-body min-w-0 border-0 border-b border-[#cdc6b9] bg-transparent py-2.5 leading-tight focus:border-[#fe5545] focus:outline-none disabled:opacity-40";
export const inputClass = `${baseInput} w-full`;

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="t-meta text-[#161513]/70">{label}</label>
      {children}
      {hint && <p className="t-body-sm text-[#161513]/60">{hint}</p>}
    </div>
  );
}

/** "Not a number" under a field whose text form.ts cannot read; it is not sent as a value. */
function NotNumber({ id, lang, value }: { id: string; lang: Lang; value: string }) {
  if (!unreadable(value)) return null;
  return <p id={`${id}-nan`} role="alert" className="t-body-sm border-l-2 border-[#fe5545] pl-3">{t("warn.notNumber", lang)}</p>;
}

/** A number typed as text: commas, spaces and Gujarati digits are allowed and read by form.ts. */
export function NumberField({
  id, lang, label, hint, value, onChange, placeholder,
}: { id: string; lang: Lang; label: string; hint?: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const bad = unreadable(value);
  return (
    <Field id={id} label={label} hint={hint}>
      <input id={id} type="text" inputMode="decimal" autoComplete="off" className={inputClass} value={value}
        aria-invalid={bad || undefined} aria-describedby={bad ? `${id}-nan` : undefined}
        placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      <NotNumber id={id} lang={lang} value={value} />
    </Field>
  );
}

export function TextField({
  id, label, hint, value, onChange,
}: { id: string; label: string; hint?: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <input id={id} type="text" autoComplete="off" className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export type Option<T extends string> = { value: T; label: string; disabled?: boolean };

export function SelectField<T extends string>({
  id, label, hint, value, options, onChange,
}: { id: string; label: string; hint?: string; value: T; options: Option<T>[]; onChange: (v: T) => void }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <select id={id} className={inputClass} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
      </select>
    </Field>
  );
}

/** Options keyed by engine value, labelled `${prefix}.${value}` in strings.ts. */
export function options<T extends string>(lang: Lang, prefix: string, values: readonly T[], ok?: Record<string, boolean>): Option<T>[] {
  return values.map((v) => ({ value: v, label: t(`${prefix}.${v}` as StringKey, lang), disabled: ok ? ok[v] === false : false }));
}

export function CheckField({
  id, label, hint, checked, onChange,
}: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="t-body flex cursor-pointer items-start gap-3">
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-[#fe5545]" />
        <span className="min-w-0">{label}</span>
      </label>
      {hint && <p className="t-body-sm pl-7 text-[#161513]/60">{hint}</p>}
    </div>
  );
}

export function RadioField<T extends string>({
  name, legend, value, options: opts, onChange,
}: { name: string; legend: string; value: T; options: Option<T>[]; onChange: (v: T) => void }) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="t-meta mb-2 text-[#161513]/70">{legend}</legend>
      {opts.map((o) => (
        <label key={o.value} className="t-body flex cursor-pointer items-start gap-3">
          <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={o.disabled}
            onChange={() => onChange(o.value)} className="mt-1 h-4 w-4 shrink-0 accent-[#fe5545]" />
          <span className="min-w-0">{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

const UNIT_KEYS = Object.keys(UNITS) as UnitKey[];

/** An area with its unit picker (every unit in UNITS). */
export function AreaField({
  id, lang, label, hint, value, unit, onValue, onUnit,
}: {
  id: string; lang: Lang; label: string; hint?: string; value: string; unit: UnitKey;
  onValue: (v: string) => void; onUnit: (u: UnitKey) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="t-meta text-[#161513]/70">{label}</label>
      <div className="flex min-w-0 gap-3">
        <input id={id} type="text" inputMode="decimal" autoComplete="off" className={`${baseInput} w-0 flex-1`} value={value}
          aria-invalid={unreadable(value) || undefined} aria-describedby={unreadable(value) ? `${id}-nan` : undefined}
          onChange={(e) => onValue(e.target.value)} />
        <select aria-label={`${label}: ${t("field.unit", lang)}`} className={`${baseInput} w-auto max-w-[45%] shrink-0`} value={unit}
          onChange={(e) => onUnit(e.target.value as UnitKey)}>
          {UNIT_KEYS.map((u) => <option key={u} value={u}>{t(`unit.${u}` as StringKey, lang)}</option>)}
        </select>
      </div>
      <NotNumber id={id} lang={lang} value={value} />
      {hint && <p className="t-body-sm text-[#161513]/60">{hint}</p>}
    </div>
  );
}

/** Engine warnings and page messages, one per line, marked like the location step's notes. */
export function Notes({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((w, i) => <li key={i} role="status" className="t-body-sm border-l-2 border-[#fe5545] pl-3">{w}</li>)}
    </ul>
  );
}
