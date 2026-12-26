// Farm land or NA land: which type a village's land choice stands for, which
// rates its cards show, and which rural book's rows hold them.
import type { RateKey, Row } from "./types.ts";
import type { PropertyType } from "./value.ts";

export type Land = "farm" | "na";

/** agri -> "farm"; plot, house, agri2na, ind -> "na"; flat, shop, office, bankhosp, null -> null. */
export function landOf(type: PropertyType | null): Land | null {
  switch (type) {
    case "agri": return "farm";
    case "plot": case "house": case "agri2na": case "ind": return "na";
    default: return null;
  }
}

/** The rate keys a land shows on a card, in this order before sorting by rate. */
export const LAND_KEYS: Record<Land, RateKey[]> = {
  farm: ["agriIrrigated", "agriNonIrrigated", "kharaba", "mineral"],
  na: ["naResidential", "naCommercial", "naIndustrial", "naMineral"],
};

/**
 * Which rural book's rows to show for a land, and whether their cards show the land's rates
 * worked out from the other book (GR para 18 / 19) rather than printed.
 */
export function landSection(rows: Row[], land: Land, notInNa: boolean): { book: "agri" | "na"; derived: boolean } | null {
  const agri = rows.some((r) => r.book === "agri");
  const na = rows.some((r) => r.book === "na");
  if (land === "farm") return agri ? { book: "agri", derived: false } : na ? { book: "na", derived: true } : null;
  if (na && !notInNa) return { book: "na", derived: false };
  return agri ? { book: "agri", derived: true } : null;
}
