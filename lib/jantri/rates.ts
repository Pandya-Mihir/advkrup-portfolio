// Current (2023) rates from a property's printed 2011 rows, with the GR's
// fill-in rules. Rule text: GR paras 1(1), 17, 18, 19, 25; worked numbers: A §3, §4.
import type { Line, Rates, RateKey, Row } from "./types.ts";
import { MULT } from "./rules.ts";
import { formatINR } from "./format.ts";

export type RateResult = {
  rates: Rates; // current ₹ per sq m
  derived: Partial<Record<RateKey, string>>; // key -> "17" | "18" | "19" | "25" | "1(1)"
  lines: Line[];
  sources: Row[];
};

type Src = { urban?: Row; agri?: Row; na?: Row; gamtal?: { residential?: number; commercial?: number } };

const LABEL: Record<RateKey, string> = {
  openLand: "Open land", flat: "Flat", office: "Office", shop: "Shop", industrial: "Industrial",
  agriIrrigated: "Agri irrigated", agriNonIrrigated: "Agri non-irrigated", kharaba: "Kharaba", mineral: "Mineral",
  naResidential: "NA residential", naCommercial: "NA commercial", naIndustrial: "NA industrial", naMineral: "NA mineral",
  gamtalResidential: "Gamtal residential", gamtalCommercial: "Gamtal commercial",
};

// Controller decision: flat, office and shop have their own multiplier; every other key is land.
function multOf(key: RateKey): number {
  if (key === "flat") return MULT.resFlat;
  if (key === "office") return MULT.office;
  if (key === "shop") return MULT.shop;
  return MULT.land;
}

export function currentRates(src: Src): RateResult {
  const rates: Rates = {};
  const derived: Partial<Record<RateKey, string>> = {};
  const lines: Line[] = [];
  const sources = [src.urban, src.agri, src.na].filter((r): r is Row => !!r);

  const addPrinted = (key: RateKey, base: number) => {
    const m = multOf(key);
    rates[key] = base * m;
    lines.push({
      text: `${LABEL[key]} ${formatINR(base * m)} per sq m (2011 ${formatINR(base)} × ${m})`,
      amount: base * m,
    });
  };
  const addDerived = (key: RateKey, value: number, para: string, how: string) => {
    rates[key] = value;
    derived[key] = para;
    lines.push({ text: `${LABEL[key]} ${formatINR(value)} = ${how} (GR para ${para})`, amount: value, para });
  };

  // 1. Multiply the printed 2011 rates.
  for (const row of sources) {
    for (const [k, v] of Object.entries(row.rates) as [RateKey, number | undefined][]) {
      if (v !== undefined) addPrinted(k, v);
    }
  }
  if (src.gamtal?.residential !== undefined) addPrinted("gamtalResidential", src.gamtal.residential);
  if (src.gamtal?.commercial !== undefined) addPrinted("gamtalCommercial", src.gamtal.commercial);

  // 2. Para 25: the agri rate may not exceed the NA residential rate; if it does, swap them.
  const irr = rates.agriIrrigated;
  const non = rates.agriNonIrrigated;
  const na = rates.naResidential;
  if (na !== undefined && (irr !== undefined || non !== undefined)) {
    const top: RateKey = (irr ?? -1) >= (non ?? -1) ? "agriIrrigated" : "agriNonIrrigated";
    const topVal = rates[top] as number;
    if (topVal > na) {
      rates[top] = na;
      rates.naResidential = topVal;
      derived.naResidential = "25";
      lines.push({
        text: `${LABEL[top]} ${formatINR(topVal)} is above NA residential ${formatINR(na)}, so the two swap: NA residential ${formatINR(topVal)}, ${LABEL[top].toLowerCase()} ${formatINR(na)} (GR para 25)`,
        amount: topVal, para: "25",
      });
    }
  }

  // 3. Para 1(1), urban only: land used for any non-agri purpose takes the open-land rate.
  if (src.urban && rates.openLand !== undefined) {
    // R12: a printed industrial rate is the NA industrial rate; open land only when none is printed.
    if (rates.naIndustrial === undefined && rates.industrial !== undefined) {
      rates.naIndustrial = rates.industrial;
      lines.push({ text: `NA industrial ${formatINR(rates.industrial)} = printed industrial rate (GR para 1(1))`, amount: rates.industrial });
    }
    for (const key of ["naCommercial", "naIndustrial"] as const) {
      if (rates[key] === undefined) {
        addDerived(key, Math.round(rates.openLand), "1(1)", `open land ${formatINR(rates.openLand)}, any non-agri use`);
      }
    }
  }

  // 4. Para 17: NA commercial = 2 x, NA industrial = 1.5 x NA residential.
  if (rates.naResidential !== undefined) {
    const nr = rates.naResidential;
    if (rates.naCommercial === undefined) addDerived("naCommercial", Math.round(2 * nr), "17", `2 × NA residential ${formatINR(nr)}`);
    if (rates.naIndustrial === undefined) addDerived("naIndustrial", Math.round(1.5 * nr), "17", `1.5 × NA residential ${formatINR(nr)}`);
  }

  // 5. Para 18: no NA rate at all, work from the higher agri rate.
  const hasNa = rates.naResidential !== undefined || rates.naCommercial !== undefined || rates.naIndustrial !== undefined;
  if (!hasNa && (rates.agriIrrigated !== undefined || rates.agriNonIrrigated !== undefined)) {
    const base = Math.max(rates.agriIrrigated ?? 0, rates.agriNonIrrigated ?? 0);
    const how = (f: number) => `${f} × higher agri rate ${formatINR(base)}`;
    addDerived("naResidential", Math.round(1.5 * base), "18", how(1.5));
    addDerived("naCommercial", Math.round(2.5 * base), "18", how(2.5));
    addDerived("naIndustrial", Math.round(2 * base), "18", how(2));
  }

  // 6. Para 19: no agri rate, work from NA residential.
  if (rates.agriIrrigated === undefined && rates.agriNonIrrigated === undefined && rates.naResidential !== undefined) {
    const nr = rates.naResidential;
    addDerived("agriIrrigated", Math.round(0.65 * nr), "19", `0.65 × NA residential ${formatINR(nr)}`);
    addDerived("agriNonIrrigated", Math.round(0.55 * nr), "19", `0.55 × NA residential ${formatINR(nr)}`);
  }

  return { rates, derived, lines, sources };
}
