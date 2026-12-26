// Dholera SIR final plots (F.P.). The 2011 jantri prints no F.P. rate, so a final plot takes
// the rate of the original survey number(s) it was formed from (GR para 24; GR para 1(1), 18).
import type { Line } from "./types.ts";
import type { RateResult } from "./rates.ts";
import type { Valuation } from "./value.ts";
import { DEFAULTS, type UnitKey } from "./rules.ts";
import { toSqm, formatINR, formatArea } from "./format.ts";

const SPLIT_TOLERANCE_SQM = 0.01;

export type DholeraFPInput = {
  scheme: number; fp: string; fpArea: number; unit: UnitKey; agriClass: "irr" | "nonirr";
  surveys: { number: string; rates: RateResult; area?: number }[];
};
export type DholeraFPOpts = { landClass?: "open" | "agri"; multi?: "highest" | "split" };

export function valueDholeraFP(
  input: DholeraFPInput,
  opts: DholeraFPOpts = {},
): Valuation | { error: "split-mismatch"; diffSqm: number } | { error: "no-rate"; survey: string } {
  const landClass = opts.landClass ?? DEFAULTS.dholeraLandClass;
  const multi = opts.multi ?? DEFAULTS.multiSurvey;
  const { scheme, fp, surveys } = input;
  const fpSqm = toSqm(input.fpArea, input.unit);

  if (!(fpSqm > 0)) {
    return { value: 0, lines: [], warnings: ["Enter the F.P. area to value the final plot."] };
  }
  if (surveys.length === 0) {
    return { value: 0, lines: [], warnings: ["Enter at least one survey number the final plot was formed from."] };
  }

  const key = landClass === "open" ? "naResidential" : input.agriClass === "irr" ? "agriIrrigated" : "agriNonIrrigated";
  const rateLabel = landClass === "open" ? "NA residential rate" : input.agriClass === "irr" ? "agri irrigated rate" : "agri non-irrigated rate";

  const rated: { number: string; rate: number; para?: string; area?: number }[] = [];
  for (const s of surveys) {
    const rate = s.rates.rates[key];
    if (rate === undefined) return { error: "no-rate", survey: s.number };
    rated.push({ number: s.number, rate, para: s.rates.derived[key], area: s.area });
  }

  const lines: Line[] = [];
  lines.push({
    text: `TPS ${scheme} F.P. ${fp} formed from survey ${surveys.map((s) => s.number).join(", ")} · F.P. has no rate in the 2011 jantri, so the survey-number rate applies (GR para 24)`,
  });
  lines.push({
    text: landClass === "open"
      ? "Land in a declared TP scheme valued as open land (GR para 1(1)), the NA residential rate; this is the default choice"
      : "Land valued at its agricultural rate; this is the chosen option, the default is open land (GR para 1(1))",
  });
  for (const r of rated) {
    const how = r.para ? `derived under GR para ${r.para}` : "printed rate × multiplier";
    lines.push({ text: `Survey ${r.number}: ${rateLabel} ${formatINR(r.rate)} per sq m (${how})`, amount: r.rate, para: r.para });
  }

  let raw: number;
  if (multi === "split" && rated.length > 1) {
    const parts = rated.map((r) => toSqm(r.area ?? 0, input.unit));
    const sum = parts.reduce((a, b) => a + b, 0);
    if (rated.some((r) => !(r.area !== undefined && r.area > 0)) || Math.abs(sum - fpSqm) > SPLIT_TOLERANCE_SQM) {
      return { error: "split-mismatch", diffSqm: Math.abs(fpSqm - sum) };
    }
    raw = rated.reduce((acc, r, i) => acc + parts[i] * r.rate, 0);
    lines.push({ text: "Method: split by holding, each survey's part of the F.P. area at its own rate" });
    rated.forEach((r, i) => lines.push({ text: `Survey ${r.number}: ${formatArea(parts[i])} sq m × ${formatINR(r.rate)}`, amount: parts[i] * r.rate }));
  } else {
    const top = rated.reduce((a, b) => (b.rate > a.rate ? b : a));
    raw = fpSqm * top.rate;
    lines.push({
      text: rated.length > 1
        ? `Method: highest rate applied to the whole F.P. area, survey ${top.number} ${formatINR(top.rate)} × ${formatArea(fpSqm)} sq m`
        : `Method: rate applied to the whole F.P. area, survey ${top.number}: ${formatINR(top.rate)} × ${formatArea(fpSqm)} sq m`,
    });
  }

  const value = raw;
  lines.push({ text: `Jantri value of the final plot ${formatINR(value)}`, amount: value });
  return { value, lines, warnings: [] };
}
