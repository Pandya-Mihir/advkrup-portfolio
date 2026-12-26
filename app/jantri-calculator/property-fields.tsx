// The inputs of one property type. Options a zone has no rate for are
// disabled (typeOptions); everything else is passed to form.ts as typed.
import type { Book } from "@/lib/jantri/types";
import type { PropertyForm } from "@/lib/jantri/form";
import type { TypeOption } from "@/lib/jantri/advice";
import { defaultLoc } from "@/lib/jantri/value";
import { t, type Lang } from "@/lib/jantri/strings";
import { AreaField, CheckField, NumberField, RadioField, SelectField, options } from "./form-controls";
import { AddOnsFields } from "./add-ons";

const FLAT_FLOORS = ["0", "1", "2", "3"] as const;
const SHOP_FLOORS = ["0", "1", "2", "b"] as const;

export function PropertyFields({
  lang, form, set, opt, book,
}: { lang: Lang; form: PropertyForm; set: (p: Partial<PropertyForm>) => void; opt: TypeOption; book: Book }) {
  const type = form.type;
  if (!type) return null;
  const loc = (
    <RadioField name="p-loc" legend={t("field.loc", lang)} value={form.loc || defaultLoc(book)}
      options={options(lang, "loc", ["u", "r"] as const)} onChange={(v) => set({ loc: v })} />
  );
  const age = (
    <NumberField lang={lang} id="p-age" label={t("field.age", lang)} hint={t("field.ageHint", lang)} value={form.age} onChange={(v) => set({ age: v })} />
  );
  const area = (
    <AreaField id="p-area" lang={lang} label={t("field.areaValue", lang)} value={form.area} unit={form.unit}
      onValue={(v) => set({ area: v })} onUnit={(u) => set({ unit: u })} />
  );

  if (type === "flat" || type === "shop" || type === "office" || type === "bankhosp") {
    const flat = type === "flat";
    const floor = flat ? (form.floor === "b" ? "0" : form.floor) : form.floor === "3" ? "2" : form.floor;
    const kindHint = form.areaKind === "cp" ? t("areaKind.cpHint", lang) : form.areaKind === "sbu" ? t("areaKind.sbuHint", lang) : undefined;
    return (
      <div className="flex min-w-0 flex-col gap-6">
        <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
          {area}
          <SelectField id="p-areaKind" label={t("field.areaKind", lang)} hint={kindHint} value={form.areaKind}
            options={options(lang, "areaKind", ["bu", "cp", "sbu"] as const)} onChange={(v) => set({ areaKind: v })} />
          <SelectField id="p-floor" label={t("field.floor", lang)} value={floor}
            options={flat ? options(lang, "floor.flat", FLAT_FLOORS) : options(lang, "floor.shop", SHOP_FLOORS, type === "bankhosp" ? opt.sub : undefined)}
            onChange={(v) => set({ floor: v })} />
          {age}
        </div>
        {flat && (
          <div className="flex flex-col gap-3">
            <CheckField id="p-lift" label={t("field.lift", lang)} checked={form.lift} onChange={(v) => set({ lift: v, ...(v ? {} : { top: false }) })} />
            {form.lift && <CheckField id="p-top" label={t("field.top", lang)} checked={form.top} onChange={(v) => set({ top: v })} />}
          </div>
        )}
        {type === "shop" && (
          <div className="flex flex-col gap-3">
            <CheckField id="p-frontage" label={t("field.frontage", lang)} checked={form.frontage} onChange={(v) => set({ frontage: v })} />
            <CheckField id="p-mall" label={t("field.mall", lang)} checked={form.mall} onChange={(v) => set({ mall: v })} />
          </div>
        )}
        {loc}
        <AddOnsFields lang={lang} type={type} form={form.addOns} set={(a) => set({ addOns: { ...form.addOns, ...a } })} />
      </div>
    );
  }

  if (type === "house" || type === "ind") {
    return (
      <div className="flex min-w-0 flex-col gap-6">
        <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
          <AreaField id="p-land" lang={lang} label={t("field.landArea", lang)} value={form.landArea} unit={form.landUnit}
            onValue={(v) => set({ landArea: v })} onUnit={(u) => set({ landUnit: u })} />
          <AreaField id="p-built" lang={lang} label={t("field.builtArea", lang)} value={form.builtArea} unit={form.builtUnit}
            onValue={(v) => set({ builtArea: v })} onUnit={(u) => set({ builtUnit: u })} />
          {type === "house" ? (
            <>
              <SelectField id="p-landUse" label={t("field.landUse", lang)} value={form.landUse}
                options={options(lang, "landUse", ["res", "com", "gres", "gcom", "agri"] as const, opt.sub)} onChange={(v) => set({ landUse: v })} />
              <SelectField id="p-structure" label={t("field.structure", lang)} value={form.structure}
                options={options(lang, "structure", ["rcc", "lb", "semi"] as const)} onChange={(v) => set({ structure: v })} />
            </>
          ) : (
            <SelectField id="p-structure" label={t("field.structure", lang)} value={form.indStructure}
              options={options(lang, "structure", ["indrcc", "indsh"] as const)} onChange={(v) => set({ indStructure: v })} />
          )}
          <SelectField id="p-stage" label={t("field.stage", lang)} value={form.stage}
            options={options(lang, "stage", ["done", "ws", "ns"] as const)} onChange={(v) => set({ stage: v })} />
          {age}
        </div>
        {loc}
        <AddOnsFields lang={lang} type={type} form={form.addOns} set={(a) => set({ addOns: { ...form.addOns, ...a } })} />
      </div>
    );
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
      {area}
      {type === "plot" && (
        <SelectField id="p-plotUse" label={t("field.plotUse", lang)} value={form.plotUse}
          options={options(lang, "plotUse", ["res", "com", "ind", "gres", "gcom"] as const, opt.sub)} onChange={(v) => set({ plotUse: v })} />
      )}
      {type === "agri" && (
        <>
          <SelectField id="p-agriClass" label={t("field.agriClass", lang)} value={form.agriClass}
            options={options(lang, "agriClass", ["irr", "nonirr", "kharaba", "mineral"] as const, opt.sub)} onChange={(v) => set({ agriClass: v })} />
          <div className="sm:col-span-2">
            <CheckField id="p-newTenure" label={t("field.newTenure", lang)} hint={form.newTenure ? t("field.newTenureHint", lang) : undefined}
              checked={form.newTenure} onChange={(v) => set({ newTenure: v })} />
          </div>
        </>
      )}
      {type === "agri2na" && (
        <SelectField id="p-purpose" label={t("field.purpose", lang)} hint={t("purpose.hint", lang)} value={form.purpose}
          options={options(lang, "purpose", ["res", "ind", "forestInd", "afforest"] as const, opt.sub)} onChange={(v) => set({ purpose: v })} />
      )}
    </div>
  );
}
