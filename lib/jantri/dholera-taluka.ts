// "Dholera (today's taluka)" in the step-by-step dropdowns. Dholera taluka did
// not exist in 2011: the books file its villages under DHANDHUKA (Hebatpur and
// Sangasar under BARWALA). The option lists the alias table's 33 villages by
// today's names, each opening its 2011 entry (Sodhi has none: para 26 note).
import type { Book, Place } from "./types.ts";
import { ALIASES } from "./aliases.ts";

/** The taluka option's value: lower case and a symbol, so it never equals a taluka the books print. */
export const DHOLERA_TALUKA = "~dholera";

export type DholeraVillage = {
  /** Today's name (aliases.ts). */
  name: string;
  /** The 2011 entry, shaped as the page's picked place. */
  place: {
    district: string; taluka: string; area: string; tp: number | null; books: Book[];
    alias?: string; note?: "dholera" | "sodhi"; gamtalOnly?: boolean;
  };
};

export function dholeraVillages(index: Place[]): DholeraVillage[] {
  return ALIASES.map((a): DholeraVillage => {
    const taluka = a.taluka ?? "";
    const area = a.area ?? "SODHI";
    const here = a.area === null ? [] : index.filter((p) => p.district === a.district && p.taluka === taluka && p.area === area);
    const books = [...new Set(here.map((p) => p.book))];
    return {
      name: a.name,
      place: {
        district: a.district, taluka, area, tp: here.find((p) => p.tp !== null)?.tp ?? null, books,
        ...(a.name !== area ? { alias: a.name } : {}),
        ...(a.note ? { note: a.note } : {}),
        ...(here.some((p) => p.book === "na" && p.count === 0) ? { gamtalOnly: true } : {}),
      },
    };
  }).sort((x, y) => x.name.localeCompare(y.name));
}
