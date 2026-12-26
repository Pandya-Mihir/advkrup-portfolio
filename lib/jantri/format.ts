import { UNITS, type UnitKey } from "./rules.ts";

// Round up to the whole rupee. Rounding to 4 decimals first removes float noise
// (100000 * 0.049 = 4900.000000000001) but keeps any real fraction of 0.0001 or
// more, which the official ceiling would round up. Exact up to about 9e11 rupees.
export function ceilRupee(x: number): number {
  return Math.ceil(Math.round(x * 1e4) / 1e4);
}

// Rupees with Indian digit grouping, rounded to the rupee.
export function formatINR(n: number): string {
  const r = Math.round(n);
  const sign = r < 0 ? "-" : "";
  return `${sign}₹${Math.abs(r).toLocaleString("en-IN")}`;
}

export function formatArea(sqm: number): string {
  return sqm.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function toSqm(area: number, unit: UnitKey): number {
  return area * UNITS[unit];
}

// An engine input as a positive finite number; blank, zero, negative or not finite is 0.
export const pos = (x: number | undefined): number => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0);

const GUJARATI_DIGITS = "૦૧૨૩૪૫૬૭૮૯";

// Gujarati digits (૦-૯) as ASCII digits; every other character unchanged.
export function asciiDigits(s: string): string {
  return s.replace(/[૦-૯]/g, (d) => String(GUJARATI_DIGITS.indexOf(d)));
}
