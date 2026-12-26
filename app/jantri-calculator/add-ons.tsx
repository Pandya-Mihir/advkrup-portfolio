// "More…": parking, terrace, basement, mezzanine, adjoining land, old
// tenancy and EWS (A §6). Only the add-ons the engine applies to the type
// are offered: adjoining land for a flat, office or shop at a composite rate
// (GR para 12); old tenancy and EWS for a residential flat or house.
import type { AddOnsForm } from "@/lib/jantri/form";
import type { PropertyType } from "@/lib/jantri/value";
import { t, type Lang } from "@/lib/jantri/strings";
import { CheckField, NumberField } from "./form-controls";

export function AddOnsFields({
  lang, type, form, set,
}: { lang: Lang; type: PropertyType; form: AddOnsForm; set: (a: Partial<AddOnsForm>) => void }) {
  const composite = type === "flat" || type === "shop" || type === "office" || type === "bankhosp";
  const residential = type === "flat" || type === "house";
  return (
    <details className="group border-t border-[#cdc6b9]/60 pt-4">
      <summary className="t-action cursor-pointer py-2 hover:text-[#fe5545]">{t("addOns.title", lang)}</summary>
      <div className="mt-4 flex min-w-0 flex-col gap-8">
        {(["covered", "open"] as const).map((k) => (
          <fieldset key={k} className="min-w-0">
            <legend className="t-meta mb-3 text-[#161513]">{t(k === "covered" ? "addOn.coveredParking" : "addOn.openParking", lang)}</legend>
            <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
              <NumberField lang={lang} id={`a-${k}Cars`} label={t("addOn.cars", lang)} value={form[`${k}Cars`]} onChange={(v) => set({ [`${k}Cars`]: v } as Partial<AddOnsForm>)} />
              {/* The engine reads this as the area of each car's space, not the total. */}
              <NumberField lang={lang} id={`a-${k}Area`} label={t("addOn.areaPerCar", lang)} hint={t("addOn.areaPerCarHint", lang)}
                value={form[`${k}Area`]} onChange={(v) => set({ [`${k}Area`]: v } as Partial<AddOnsForm>)} />
            </div>
          </fieldset>
        ))}
        <div className="grid min-w-0 grid-cols-1 gap-6 sm:grid-cols-2">
          <NumberField lang={lang} id="a-terrace" label={t("addOn.terrace", lang)} value={form.terrace} onChange={(v) => set({ terrace: v })} />
          <NumberField lang={lang} id="a-basement" label={t("addOn.basement", lang)} value={form.basement} onChange={(v) => set({ basement: v })} />
          <NumberField lang={lang} id="a-mezzanine" label={t("addOn.mezzanine", lang)} value={form.mezzanine} onChange={(v) => set({ mezzanine: v })} />
          {composite && (
            <NumberField lang={lang} id="a-adjoining" label={t("addOn.adjoining", lang)} value={form.adjoining} onChange={(v) => set({ adjoining: v })} />
          )}
        </div>
        {residential && (
          <div className="flex flex-col gap-3">
            <CheckField id="a-oldTenancy" label={t("addOn.oldTenancy", lang)} checked={form.oldTenancy} onChange={(v) => set({ oldTenancy: v })} />
            <CheckField id="a-ews" label={t("addOn.ews", lang)} checked={form.ews} onChange={(v) => set({ ews: v })} />
          </div>
        )}
      </div>
    </details>
  );
}
