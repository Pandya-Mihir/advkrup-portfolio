// Art 30 lease duty (A §8). Rates and bands come from LEASE in rules.ts.
import { LEASE } from "./rules.ts";
import { ceilRupee, formatINR, pos } from "./format.ts";
import type { Line } from "./types.ts";

export type LeaseInput = {
  monthlyRent: number;
  months: number;
  premium?: number;
  deposit?: number;
  taxByTenant?: number;
  escalationPct?: number;
  use: "r" | "c";
};

// Total rent over the term: monthly rent, raised by escalationPct at the start of each later year.
function totalRent(rent: number, months: number, escPct: number): number {
  let sum = 0;
  for (let m = 0; m < months; m += 12) {
    const span = Math.min(12, months - m);
    sum += rent * span * (1 + escPct / 100) ** (m / 12);
  }
  return sum;
}

// mv is the value for duty on long terms: max(jantri value, consideration).
// regBase is the amount the 1 % registration fee is charged on: average annual rent + extras.
export function leaseDuty(l: LeaseInput, mv: number): { stamp: number; regBase: number; lines: Line[] } {
  const months = pos(l.months);
  const rent = pos(l.monthlyRent);
  const extras = pos(l.premium) + pos(l.deposit) + pos(l.taxByTenant);
  const lines: Line[] = [];
  if (months <= 0) return { stamp: 0, regBase: 0, lines: [{ text: "Lease term is blank, so no duty is calculated" }] };

  const years = months / 12;
  const total = totalRent(rent, months, pos(l.escalationPct));
  const avg = total / years;
  lines.push({ text: `Total rent over ${months} months`, amount: total });
  lines.push({ text: `Average annual rent over ${years.toFixed(2)} years`, amount: avg });
  if (extras > 0) lines.push({ text: "Premium, deposit and tax borne by tenant", amount: extras });

  // Term under 1 year is the fixed band; every other upper bound is inclusive ("not exceeding").
  const idx = years < 1 ? 0 : LEASE.bands.findIndex((b, i) => i > 0 && years <= b.upToYears);
  const band = LEASE.bands[idx];
  const use = l.use === "c" ? "com" : "res";
  let stamp = 0;
  if (band.basis === "fixed") {
    stamp = band.fixed![use];
    lines.push({ text: `Lease under 1 year, fixed duty (${l.use === "c" ? "commercial" : "residential"})`, amount: stamp, para: "Art 30" });
  } else if (band.basis === "rent") {
    const pct = ceilRupee((avg * band.rate!) / 100);
    const min = band.min![use];
    stamp = Math.max(pct, min);
    lines.push({
      text: `${band.rate} % of average annual rent ${formatINR(avg)}${pct < min ? `, minimum ${formatINR(min)} applies` : ""}`,
      amount: stamp, para: "Art 30",
    });
  } else {
    stamp = ceilRupee((pos(mv) * band.rate!) / 100);
    lines.push({ text: `${band.rate} % of the higher of jantri value and consideration ${formatINR(pos(mv))}`, amount: stamp, para: "Art 30" });
  }
  if (band.extras && extras > 0) {
    const ex = ceilRupee((extras * LEASE.extrasRate) / 100);
    stamp += ex;
    lines.push({ text: `${LEASE.extrasRate} % on premium, deposit and tax ${formatINR(extras)}`, amount: ex, para: "Art 30" });
  }
  return { stamp, regBase: avg + extras, lines };
}
