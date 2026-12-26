"use client";

// The step-by-step alternative to the search box: district, taluka, village or
// area, kind of number, number.
import { useMemo, useState, type FormEvent } from "react";
import type { DistrictData, NumberKind, Place } from "@/lib/jantri/types";
import { rowsOf } from "@/lib/jantri/lookup";
import { DHOLERA_TALUKA, dholeraVillages } from "@/lib/jantri/dholera-taluka";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import type { Picked } from "./calculator";
import { ErrorBox, Spinner, aliasOf, type Load } from "./shared";

const KINDS: Exclude<NumberKind, null>[] = ["survey", "block", "fp", "city-survey", "plot"];

const selectClass =
  "t-body w-full min-w-0 border-0 border-b border-[#cdc6b9] bg-transparent py-2.5 leading-tight focus:border-[#fe5545] focus:outline-none disabled:opacity-40";

export function Cascade({
  lang, index, districts, ensureDistrict, onShow,
}: {
  lang: Lang;
  index: Place[];
  districts: Record<string, Load>;
  ensureDistrict: (name: string) => Promise<DistrictData | null>;
  onShow: (p: Picked, number: string, kind: NumberKind) => void;
}) {
  const [district, setDistrict] = useState("");
  const [taluka, setTaluka] = useState("");
  const [area, setArea] = useState("");
  const [kind, setKind] = useState<NumberKind>(null);
  const [num, setNum] = useState("");

  // district -> taluka -> area -> place (books merged)
  const tree = useMemo(() => {
    const m = new Map<string, Map<string, Map<string, Picked>>>();
    for (const p of index) {
      let ts = m.get(p.district);
      if (!ts) m.set(p.district, (ts = new Map()));
      let as = ts.get(p.taluka);
      if (!as) ts.set(p.taluka, (as = new Map()));
      const cur = as.get(p.area);
      const place: Picked = cur ?? { district: p.district, taluka: p.taluka, area: p.area, tp: p.tp, books: [] };
      if (!cur) as.set(p.area, place);
      if (!place.books.includes(p.book)) place.books.push(p.book);
      if (p.book === "na" && p.count === 0) place.gamtalOnly = true;
    }
    return m;
  }, [index]);
  const sorted = (it: Iterable<string>) => [...it].sort((a, b) => a.localeCompare(b));
  // Dholera taluka did not exist in 2011: its own entry lists the villages by today's names.
  const dholera = useMemo(() => dholeraVillages(index), [index]);
  const dholeraDistrict = dholera[0]?.place.district;
  const talukas = district ? sorted(tree.get(district)?.keys() ?? []) : [];
  const isDholera = taluka === DHOLERA_TALUKA;
  const areas: { value: string; label: string }[] = isDholera
    ? dholera.map((v) => ({ value: v.name, label: v.place.alias || v.place.area !== v.name ? `${v.name} (2011: ${v.place.area})` : v.name }))
    : district && taluka ? sorted(tree.get(district)?.get(taluka)?.keys() ?? []).map((a) => ({ value: a, label: a })) : [];
  const place: Picked | undefined = !area ? undefined
    : isDholera ? dholera.find((v) => v.name === area)?.place
    : tree.get(district)?.get(taluka)?.get(area);

  const load = district ? districts[district] : undefined;
  const kinds = useMemo(() => {
    if (!place || load?.status !== "ready") return [];
    const here = new Set(rowsOf(load.data, place, null).map((r) => r.kind));
    return KINDS.filter((k) => here.has(k));
  }, [place, load]);

  function show(e: FormEvent) {
    e.preventDefault();
    if (!place) return;
    const a = aliasOf(place);
    onShow({ ...place, books: [...place.books], ...(a?.note ? { note: a.note } : {}) }, num, kind);
  }

  return (
    <form onSubmit={show} className="flex min-w-0 flex-col gap-6 border-t border-[#cdc6b9]/60 pt-8">
      <p className="t-card">{t("search.stepByStep", lang)}</p>
      <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
        <Field id="c-district" label={t("field.district", lang)}>
          <select id="c-district" className={selectClass} value={district}
            onChange={(e) => { setDistrict(e.target.value); setTaluka(""); setArea(""); setKind(null); if (e.target.value) void ensureDistrict(e.target.value); }}>
            <option value="">{t("field.choose", lang)}</option>
            {sorted(tree.keys()).map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
        <Field id="c-taluka" label={t("field.taluka", lang)}>
          <select id="c-taluka" className={selectClass} value={taluka} disabled={!district}
            onChange={(e) => { setTaluka(e.target.value); setArea(""); setKind(null); }}>
            <option value="">{t("field.choose", lang)}</option>
            {district === dholeraDistrict && <option value={DHOLERA_TALUKA}>{t("taluka.dholera", lang)}</option>}
            {talukas.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </Field>
        <Field id="c-area" label={t("field.area", lang)}>
          <select id="c-area" className={selectClass} value={area} disabled={!taluka}
            onChange={(e) => { setArea(e.target.value); setKind(null); }}>
            <option value="">{t("field.choose", lang)}</option>
            {areas.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
          </select>
        </Field>
        <Field id="c-kind" label={t("field.numberKind", lang)}>
          <select id="c-kind" className={selectClass} value={kind ?? ""} disabled={!area}
            onChange={(e) => setKind((e.target.value || null) as NumberKind)}>
            <option value="">{t("numberKind.any", lang)}</option>
            {kinds.map((k) => <option key={k} value={k}>{t(`numberKind.${k}` as StringKey, lang)}</option>)}
          </select>
        </Field>
        <Field id="c-number" label={t("field.number", lang)}>
          <input id="c-number" className={selectClass} value={num} disabled={!area} inputMode="text" autoComplete="off"
            onChange={(e) => setNum(e.target.value)} />
        </Field>
        <div className="flex items-end">
          <button type="submit" disabled={!place}
            className="t-action w-full border border-[#161513] px-6 py-4 transition-colors duration-200 hover:bg-[#161513] hover:text-[#f6f4f0] disabled:pointer-events-none disabled:opacity-40">
            {t("cascade.show", lang)}
          </button>
        </div>
      </div>
      {load?.status === "loading" && <Spinner text={t("status.loadingDistrict", lang, { district })} />}
      {load?.status === "error" && (
        <ErrorBox lang={lang} text={t("status.errorDistrict", lang, { district })} detail={load.error} onRetry={() => void ensureDistrict(district)} />
      )}
    </form>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="t-meta text-[#161513]/70">{label}</label>
      {children}
    </div>
  );
}
