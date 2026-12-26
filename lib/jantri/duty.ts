// Stamp duty, registration fee and office charges for one document (A §7, §9, §10).
// Rounding is the official GARVI rule: ceilRupee of value x rate, no Rs 100 step; caps and fixed amounts after the percentage.
import { DOCS, SLABS, OFFICE, TDS, WOMAN_FEE_DOCS, type DocKey, type DocRule } from "./rules.ts";
import { ceilRupee, formatINR, pos } from "./format.ts";
import { leaseDuty, type LeaseInput } from "./lease.ts";
import type { Book, Line } from "./types.ts";

export type DocInput = {
  consideration?: number;
  share?: number; // percent, default 100
  loan?: number;
  lease?: LeaseInput;
  transferee: "m" | "f";
  pages?: number;
  copies?: number;
  extraStamp?: number;
  advancePaid?: number;
  rep3?: boolean;
  agreementFeePaid?: boolean;
  ews?: boolean; // GR para 14: EWS house, value for duty is the allotment price (consideration)
};

export type DutyResult = {
  valueForDuty: number;
  stamp: number;
  reg: number;
  office: number;
  total: number;
  lines: Line[];
  notes: ("shortfall" | "tds" | "womanFee" | "ews")[];
  tds?: number;
  /**
   * The price input the value for duty rests on is blank: the consideration
   * (an EWS allotment price, a certificate of sale) or the loan. The figures
   * are 0 and the page asks for the input instead of showing them.
   */
  missing?: "consideration" | "loan";
};

// A share that is blank, not finite or <= 0 counts as 100 %; above 100 is capped at 100.
function shareOf(d: DocInput): { pct: number; fixed: boolean } {
  const s = d.share;
  if (s === undefined) return { pct: 100, fixed: false };
  if (typeof s !== "number" || !Number.isFinite(s) || s <= 0) return { pct: 100, fixed: true };
  return { pct: Math.min(s, 100), fixed: s > 100 };
}

export function deedValue(values: number[]): number {
  return values.reduce((a, v) => a + pos(v), 0);
}

function slabDuty(kind: "art6a" | "art14", v: number, half: boolean): number {
  const band = SLABS[kind].find((b) => v <= b.upTo)!;
  let raw = (v * band.rate) / 100;
  if (band.cap !== null) raw = Math.min(raw, band.cap);
  return ceilRupee(half ? raw / 2 : raw);
}

function baseValue(rule: DocRule, jv: number, d: DocInput): number {
  const cons = pos(d.consideration);
  switch (rule.base) {
    case "mv": return d.ews ? cons : Math.max(jv, cons);
    case "share": return d.ews ? cons : Math.max((jv * shareOf(d).pct) / 100, cons);
    case "jv": return jv;
    case "deal": return cons;
    case "loan": return pos(d.loan);
    case "lease": return Math.max(jv, cons);
  }
}

function stampFor(doc: DocKey, rule: DocRule, v: number, d: DocInput): number {
  if (rule.sdFix !== undefined) return rule.sdFix;
  if (rule.slab) return slabDuty(rule.slab, v, doc === "eqMort" && !!d.rep3);
  return ceilRupee((v * (rule.sd ?? 0)) / 100);
}

export function dutyAndFees(doc: DocKey, jvIn: number, d: DocInput, ctx: { book: Book }): DutyResult {
  const rule = DOCS[doc];
  const jv = pos(jvIn);
  const cons = pos(d.consideration);
  const lines: Line[] = [];
  const notes: DutyResult["notes"] = [];
  let vd = baseValue(rule, jv, d);
  let regBase = vd;
  let baseStamp: number;

  if (rule.base === "lease") {
    if (d.lease) {
      const r = leaseDuty(d.lease, vd);
      baseStamp = r.stamp;
      regBase = r.regBase;
      vd = r.regBase;
      lines.push(...r.lines);
    } else {
      baseStamp = 0;
      regBase = 0;
      vd = 0;
      lines.push({ text: "Lease details are blank, so no duty is calculated" });
    }
  } else {
    const sh = shareOf(d);
    const shown = rule.base === "share" ? `jantri value x ${sh.pct} % share` : "jantri value";
    if (rule.base === "share" && sh.fixed) {
      lines.push({ text: "Share is blank, zero, negative or above 100 %, so 100 % is used" });
    }
    if (rule.base === "mv" || rule.base === "share") {
      const jvBase = rule.base === "share" ? (jv * sh.pct) / 100 : jv;
      if (d.ews) {
        notes.push("ews");
        lines.push({ text: "Value for duty: allotment price under the EWS scheme (consideration)", amount: vd, para: "GR para 14" });
      } else {
        lines.push({ text: cons > jvBase ? "Value for duty: consideration (higher than jantri)" : `Value for duty: ${shown}`, amount: vd });
        const onCons = stampFor(doc, rule, cons, d);
        const onJv = stampFor(doc, rule, jvBase, d);
        if (cons > 0 && cons < jvBase && onCons < onJv) {
          notes.push("shortfall");
          lines.push({
            text: `Consideration ${formatINR(cons)} is below the jantri-based value; duty on consideration ${formatINR(onCons)} against duty on jantri ${formatINR(onJv)}. The shortfall is recoverable under Sec 32A / 39 with penalty and interest`,
          });
        }
      }
    } else if (rule.base === "jv") {
      lines.push({ text: "Value for duty: jantri value only", amount: vd });
    } else if (rule.base === "deal") {
      lines.push({ text: "Value for duty: consideration (purchase money)", amount: vd });
    } else {
      lines.push({ text: "Value for duty: loan amount", amount: vd });
    }
    baseStamp = stampFor(doc, rule, vd, d);
    const art = `Art ${rule.article}`;
    const how = rule.sdFix !== undefined ? "fixed" : rule.slab ? `slab ${rule.slab}${doc === "eqMort" && d.rep3 ? ", half as repayable within 3 months" : ""}` : `${rule.sd} %`;
    lines.push({ text: `Stamp duty (${how})`, amount: baseStamp, para: art });
  }

  // Only where the duty or the fee follows the value: a fixed duty with a fixed fee needs no price.
  const byValue = rule.sdFix === undefined || rule.rf !== undefined;
  let missing: DutyResult["missing"];
  if (!byValue) missing = undefined;
  else if (rule.base === "loan" && pos(d.loan) === 0) missing = "loan";
  else if (cons === 0 && (rule.base === "deal" || (d.ews && (rule.base === "mv" || rule.base === "share")))) missing = "consideration";
  if (missing) lines.push({ text: `${missing === "loan" ? "Loan amount" : d.ews ? "Allotment price (consideration)" : "Consideration"} is blank, so no duty is calculated` });

  const advance = doc === "sale" ? pos(d.advancePaid) : 0;
  let stamp = Math.max(0, baseStamp - advance);
  if (advance > 0) lines.push({ text: "Less: duty already paid on agreement", amount: -Math.min(advance, baseStamp) });
  const extra = pos(d.extraStamp);
  if (extra > 0) lines.push({ text: "Extra stamp paper (affidavit, indemnity)", amount: extra });
  stamp += extra;

  // Registration fee
  let reg: number;
  const adValorem = rule.rf !== undefined;
  if (adValorem && WOMAN_FEE_DOCS.includes(doc) && d.transferee === "f") {
    reg = 0;
    notes.push("womanFee");
    lines.push({ text: "Registration fee at 0: transfer to woman / women only", amount: 0, para: "Fee table Note 19" });
  } else if (doc === "sale" && d.agreementFeePaid) {
    reg = 100;
    lines.push({ text: "Registration fee Rs 100: 1 % already paid on a registered agreement with possession", amount: reg, para: "Fee table Note 10(1)(a)" });
  } else if (rule.rfArea) {
    const cls = ctx.book === "corp" ? "corp" : ctx.book === "np" ? "np" : "rural";
    reg = rule.rfArea[cls];
    lines.push({ text: "Registration fee by area class", amount: reg });
  } else if (rule.rfFix !== undefined) {
    reg = rule.rfFix;
    lines.push({ text: "Registration fee (fixed)", amount: reg });
  } else {
    reg = ceilRupee((regBase * (rule.rf ?? 0)) / 100);
    if (rule.rfMax !== undefined) reg = Math.min(reg, rule.rfMax);
    lines.push({ text: `Registration fee (${rule.rf} %${rule.rfMax !== undefined ? `, maximum ${formatINR(rule.rfMax)}` : ""})`, amount: reg });
  }

  const office = Math.max(pos(d.pages), OFFICE.minPages) * OFFICE.perPage + pos(d.copies) * OFFICE.perCopy;
  lines.push({ text: "Office charges (pages and copies)", amount: office });

  // R31: a price is paid (consideration entered) on a transfer document, off the agri book.
  const tdsApplies = cons > 0 && TDS.docs.includes(doc) && ctx.book !== "agri" && (cons >= TDS.threshold || vd >= TDS.threshold);
  const out: DutyResult = { valueForDuty: vd, stamp, reg, office, total: stamp + reg + office, lines, notes, ...(missing ? { missing } : {}) };
  if (tdsApplies) {
    notes.push("tds");
    out.tds = ceilRupee(TDS.rate * Math.max(cons, vd));
    lines.push({ text: "TDS by the buyer, 1 % of the higher of consideration and stamp-duty value (not in the total)", amount: out.tds });
  }
  return out;
}

export type CompareRow = { doc: DocKey; stamp: number; reg: number; total: number; missing?: DutyResult["missing"] };

export function compareDocs(jv: number, d: DocInput, ctx: { book: Book }): CompareRow[] {
  return (Object.keys(DOCS) as DocKey[])
    .filter((k) => ["mv", "share", "jv"].includes(DOCS[k].base))
    .map((doc) => {
      const r = dutyAndFees(doc, jv, { ...d, advancePaid: undefined, agreementFeePaid: undefined }, ctx);
      return { doc, stamp: r.stamp, reg: r.reg, total: r.total, ...(r.missing ? { missing: r.missing } : {}) };
    });
}
