// Shared types for the jantri (Annual Statement of Rates 2011) calculator.
// Rates are the 2011 base rates in rupees per sq m; the 2023 multipliers are
// applied by the calculator, never stored.

export type Book = "corp" | "np" | "agri" | "na";
export type RateKey = "openLand" | "flat" | "office" | "shop" | "industrial"
  | "agriIrrigated" | "agriNonIrrigated" | "kharaba" | "mineral"
  | "naResidential" | "naCommercial" | "naIndustrial" | "naMineral"
  | "gamtalResidential" | "gamtalCommercial";
export type Rates = Partial<Record<RateKey, number>>;
export type NumberKind = "city-survey" | "fp" | "block" | "plot" | "survey" | null;
export type Category = "general" | "district-road" | "highway" | null;
export type Row = { id: number; book: Book; taluka: string; area: string; tp: number | null;
  zone: string; kind: NumberKind; numbers: string; others: boolean; rates: Rates; // 2011 ₹/sq m
  category: Category; page: number };
export type Place = { district: string; book: Book; taluka: string; area: string;
  tp: number | null; first: number; count: number };
export type DistrictData = { district: string; rows: Row[];
  gamtal: Record<string, { residential?: number; commercial?: number }> }; // key `${taluka}|${area}`
export type Line = { text: string; amount?: number; para?: string };
