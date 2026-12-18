"use client";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";

/*
 * Palette for this page only: "Paper & Vermilion" — a bright, legible theme
 * for a form clients fill on their phone, reusing the site's existing
 * accent red (#FE5545) so it still reads as the same practice.
 * bg #FAF7F2 · ink #1A1A1A · muted #6B6B6B · accent #FE5545 · line #E4DED4
 */

/* ── Office contact — used by the Send buttons ─────────────────────────── */
const OFFICE = {
  whatsapp: "918128800351",
  email: "adv.krupalsavjani@gmail.com",
};
const STORE_KEY = "deedDetailsForm.v3";
const CONTACTS_KEY = "deedDetailsForm.contacts.v1";
const MAX_CONTACTS = 500;

const DOC_OPTIONS = [
  "Sale Deed",
  "Agreement to Sell (Notarised)",
  "Agreement to Sell (Registered)",
  "MOU",
  "Cancellation Deed",
  "Stamp Duty",
];
function isATS(doc: string) {
  return (
    doc === "Agreement to Sell (Notarised)" ||
    doc === "Agreement to Sell (Registered)"
  );
}

/*
 * A cancellation deed cancels an earlier document between the same parties
 * — usually an Agreement to Sell — so it needs that document's identity
 * (what it was, when, and its registration or notary serial number) instead
 * of a sale price. The sellers and buyers are the parties to the original
 * document, and the money section becomes the refund to the buyer.
 */
const CANCELLATION = "Cancellation Deed";
function isCancellation(doc: string) {
  return doc === CANCELLATION;
}
/** The one cancellable document that may have no registration or notary number. */
function isUnregisteredOption(doc: string) {
  return doc === "MOU";
}
const CANCEL_DOC_OPTIONS = [
  "Agreement to Sell (Notarised)",
  "Agreement to Sell (Registered)",
  "Sale Deed",
  "MOU",
];

/*
 * "Stamp Duty" is a request for the office to work out stamp duty and
 * registration fee on a document. It is intake only: no Aadhaar / PAN, no
 * witnesses, no payment schedule, and no figure is shown here because the
 * form cannot know the jantri value.
 */
const STAMP = "Stamp Duty";
function isStampDuty(doc: string) {
  return doc === STAMP;
}
const STAMP_BANAKHAT = "Agreement to Sell (Banakhat)";
const STAMP_SIGNED_YES = "Already signed";
const STAMP_DOC_OPTIONS = [
  "Sale Deed",
  STAMP_BANAKHAT,
  "Power of Attorney to Sell",
  "Gift Deed",
  "Release / Hakk Kami",
  "Partition Deed",
  "Other",
];
const STAMP_SIGNED_OPTIONS = ["Not yet signed", STAMP_SIGNED_YES];
const STAMP_PROPERTY_OPTIONS = [
  "Agricultural Land",
  "N.A. Plot",
  "Flat / Apartment",
  "Shop / Office",
  "House / Bungalow",
  "Industrial",
];
/** Property types that carry construction. */
const STAMP_BUILT = [
  "Flat / Apartment",
  "Shop / Office",
  "House / Bungalow",
  "Industrial",
];
/** Types where the land area is usually unknown. */
const STAMP_UNIT_ONLY = ["Flat / Apartment", "Shop / Office"];
const STAMP_WOMEN_OPTIONS = ["Yes, all of them", "Yes, some", "No"];
const STAMP_PAID_BY_OPTIONS = ["Buyer / Receiver", "Seller / Giver", "Shared"];
/** Family relationship matters for these documents only. */
function askFamily(stampDoc: string) {
  return (
    stampDoc === "Gift Deed" ||
    stampDoc === "Release / Hakk Kami" ||
    stampDoc === "Partition Deed"
  );
}

const WITNESS_MAX = 2;
const PAYMENT_MAX = 5;
const PAYMENT_MODES = ["Cheque", "RTGS", "NEFT", "IMPS", "UPI", "DD", "Cash"];

type Party = {
  name: string;
  age: string;
  occupation: string;
  aadhaar: string;
  pan: string;
  address: string;
};
type Payment = { date: string; amount: string; mode: string; ref: string };

const emptyParty = (): Party => ({
  name: "",
  age: "",
  occupation: "",
  aadhaar: "",
  pan: "",
  address: "",
});
const emptyPayment = (): Payment => ({
  date: "",
  amount: "",
  mode: "",
  ref: "",
});

/* ── Saved contacts (this browser only) — autofill repeat parties ────── */
type Contact = Party & { updatedAt: number };
function loadContacts(): Contact[] {
  try {
    const raw = localStorage.getItem(CONTACTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
function findContact(contacts: Contact[], name: string): Contact | undefined {
  const key = name.trim().toLowerCase();
  if (!key) return undefined;
  return contacts
    .filter((c) => c.name.trim().toLowerCase() === key)
    .sort((a, b) => b.updatedAt - a.updatedAt)[0];
}

type FormState = {
  doc: string;
  village: string;
  taluka: string;
  district: string;
  surveyNew: string;
  surveyOld: string;
  area: string;
  zone: string;
  tp: string;
  fp: string;
  fpSize: string;
  /* Cancellation deed only: the document being cancelled. */
  cancelDoc: string;
  cancelDate: string;
  cancelRegNo: string;
  cancelOffice: string;
  cancelReason: string;
  /** "Yes" / "No": was possession handed over under that document? */
  cancelPossession: string;
  /** Total the buyers paid under that document (digits; "0" if nothing). */
  cancelPaid: string;
  /*
   * The refund lives in its own fields rather than reusing `consideration` /
   * `payments`: switching a filled sale form to Cancellation would otherwise
   * turn its sale price and instalments into "refunds" without a word, and
   * switching back keeps the sale figures intact.
   */
  refundAmount: string;
  /*
   * Stamp duty request only. Like the refund, these are kept apart from
   * `consideration` / `payments` so switching chips never relabels a sale price.
   */
  /** Which document the duty is for (one of STAMP_DOC_OPTIONS). */
  stampDoc: string;
  /** Free-text name of the document when stampDoc is "Other". */
  stampDocOther: string;
  /** "Yes" / "No": possession given with the banakhat. */
  stampPossession: string;
  /** One of STAMP_SIGNED_OPTIONS. */
  stampSigned: string;
  stampSignedDate: string;
  /** "Yes" / "No": any notice from the stamp duty office. */
  stampNotice: string;
  /** Duty already paid on an earlier document for the same deal (digits). */
  stampEarlierPaid: string;
  /** Date and number of that earlier document. */
  stampEarlierRef: string;
  /** One of STAMP_PROPERTY_OPTIONS. */
  stampProperty: string;
  /** Built-up area in sq. mtrs (construction property types only). */
  stampBuiltUp: string;
  stampBuiltYear: string;
  stampFloor: string;
  /** Seller / giver and buyer / receiver names, comma separated. */
  stampFirstParty: string;
  stampSecondParty: string;
  /** One of STAMP_WOMEN_OPTIONS: registration fee depends on it. */
  stampWomen: string;
  /** "Yes" / "No": one family (gift, release, partition only). */
  stampFamily: string;
  /** Price written in the document (digits; "0" for a gift). */
  stampPrice: string;
  stampJantri: string;
  /** One of STAMP_PAID_BY_OPTIONS. */
  stampPaidBy: string;
  stampNotes: string;
  refundCount: number;
  refunds: Payment[];
  sellers: Party[];
  buyers: Party[];
  witnesses: Party[];
  consideration: string;
  dueDate: string;
  paymentCount: number;
  payments: Payment[];
  senderName: string;
  senderMobile: string;
};

function initialState(): FormState {
  return {
    doc: "",
    village: "",
    taluka: "",
    district: "",
    surveyNew: "",
    surveyOld: "",
    area: "",
    zone: "",
    tp: "",
    fp: "",
    fpSize: "",
    cancelDoc: "",
    cancelDate: "",
    cancelRegNo: "",
    cancelOffice: "",
    cancelReason: "",
    cancelPossession: "",
    cancelPaid: "",
    stampDoc: "",
    stampDocOther: "",
    stampPossession: "",
    stampSigned: "",
    stampSignedDate: "",
    stampNotice: "",
    stampEarlierPaid: "",
    stampEarlierRef: "",
    stampProperty: "",
    stampBuiltUp: "",
    stampBuiltYear: "",
    stampFloor: "",
    stampFirstParty: "",
    stampSecondParty: "",
    stampWomen: "",
    stampFamily: "",
    stampPrice: "",
    stampJantri: "",
    stampPaidBy: "",
    stampNotes: "",
    refundAmount: "",
    refundCount: 0,
    refunds: Array.from({ length: PAYMENT_MAX }, emptyPayment),
    sellers: [emptyParty()],
    buyers: [emptyParty()],
    witnesses: [emptyParty()],
    consideration: "",
    dueDate: "",
    paymentCount: 0,
    payments: Array.from({ length: PAYMENT_MAX }, emptyPayment),
    senderName: "",
    senderMobile: "",
  };
}

/* ── Formatting helpers ─────────────────────────────────────────────── */
function onlyDigits(s: string) {
  return (s || "").replace(/\D/g, "");
}
function fmtINR(numStr: string): string {
  const d = onlyDigits(numStr).replace(/^0+(?=\d)/, "");
  if (!d) return "";
  let last3 = d.slice(-3);
  const rest = d.slice(0, -3);
  if (rest) last3 = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + last3;
  return last3;
}
function fmtAadhaar(s: string): string {
  const d = onlyDigits(s);
  return d.length === 12
    ? d.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3")
    : (s || "").trim();
}
function fmtDateDMY(v: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((v || "").trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : (v || "").trim();
}
function fmtArea(v: string): string {
  const t = (v || "").trim();
  if (!t) return "";
  const n = Number(t.replace(/,/g, ""));
  if (Number.isNaN(n)) return `${t} sq. mtrs`;
  const parts = String(n).split(".");
  return `${fmtINR(parts[0])}${parts[1] ? "." + parts[1] : ""} sq. mtrs`;
}
function show(v: string): string {
  return v && v.trim() ? v.trim() : "—";
}
function isValidPAN(v: string) {
  const up = v.toUpperCase().trim();
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(up) || /^form\s*60$/i.test(up);
}
function isValidMobile(v: string) {
  return onlyDigits(v).replace(/^91(?=\d{10}$)/, "").length === 10;
}

/* ── Validation ─────────────────────────────────────────────────────── */
function runValidation(state: FormState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!state.doc) errors.doc = "Select one document type";

  const req = (id: string, v: string, msg: string) => {
    if (!v.trim()) errors[id] = msg;
  };
  // Checked first: errors are reported (and the page scrolls to the first)
  // in the order they are added, and this block sits above the land fields.
  const cancelling = isCancellation(state.doc);
  if (cancelling) {
    if (!state.cancelDoc)
      errors.cancelDoc = "Select the document being cancelled";
    req(
      "cancelDate",
      state.cancelDate,
      "Enter the date of the original document",
    );
    // An MOU is often neither registered nor notarised, so it may have no
    // number or office to give; every other option always has both.
    if (!isUnregisteredOption(state.cancelDoc)) {
      req(
        "cancelRegNo",
        state.cancelRegNo,
        "Enter its registration or notary serial number",
      );
      req(
        "cancelOffice",
        state.cancelOffice,
        "Enter the Sub-Registrar office or notary",
      );
    }
    if (!state.cancelPossession)
      errors.cancelPossession = "Select whether possession was given";
    req(
      "cancelPaid",
      state.cancelPaid,
      "Enter the amount paid under that document (0 if nothing)",
    );
  }
  const stamping = isStampDuty(state.doc);
  if (stamping) {
    if (!state.stampDoc)
      errors.stampDoc = "Select the document the duty is for";
    if (state.stampDoc === "Other")
      req("stampDocOther", state.stampDocOther, "Enter the document name");
    if (state.stampDoc === STAMP_BANAKHAT && !state.stampPossession)
      errors.stampPossession = "Select whether possession was given";
    if (!state.stampSigned) errors.stampSigned = "Select whether it is signed";
    if (state.stampSigned === STAMP_SIGNED_YES) {
      req("stampSignedDate", state.stampSignedDate, "Enter the date signed");
      if (!state.stampNotice)
        errors.stampNotice = "Select whether any notice has come";
    }
    if (!state.stampProperty)
      errors.stampProperty = "Select the type of property";
  }
  req("village", state.village, "Enter the village");
  req("taluka", state.taluka, "Enter the taluka");
  req("district", state.district, "Enter the district");
  if (stamping) {
    if (!state.surveyNew.trim() && !state.fp.trim())
      errors.surveyNew = "Enter the survey / block no. or the final plot no.";
    const unitOnly = STAMP_UNIT_ONLY.includes(state.stampProperty);
    if (!unitOnly) req("area", state.area, "Enter the land or plot area");
    if (unitOnly)
      req("stampBuiltUp", state.stampBuiltUp, "Enter the built-up area");
    if (!state.stampWomen)
      errors.stampWomen = "Select whether any buyer is a woman";
    if (askFamily(state.stampDoc) && !state.stampFamily)
      errors.stampFamily = "Select whether the parties are one family";
    req(
      "stampPrice",
      state.stampPrice,
      "Enter the price in the document (0 for a gift)",
    );
    if (!state.stampPaidBy)
      errors.stampPaidBy = "Select who will pay the stamp duty";
  } else {
    req("surveyNew", state.surveyNew, "Enter the new survey / block number");
    req("area", state.area, "Enter the area being sold");
  }
  if (cancelling) {
    req(
      "refundAmount",
      state.refundAmount,
      "Enter the refund amount (0 if nothing is refunded)",
    );
    const paidUnder = onlyDigits(state.cancelPaid);
    const refund = onlyDigits(state.refundAmount);
    if (paidUnder && refund && Number(refund) > Number(paidUnder)) {
      errors.refundAmount =
        "The refund cannot be more than the amount paid under that document";
    }
  } else if (!stamping) {
    req(
      "consideration",
      state.consideration,
      "Enter the total consideration amount",
    );
  }
  req("senderName", state.senderName, "Enter your name");

  if (!state.senderMobile.trim() || !isValidMobile(state.senderMobile)) {
    errors.senderMobile = "Enter a 10-digit mobile number";
  }
  if (isATS(state.doc) && !stamping)
    req(
      "dueDate",
      state.dueDate,
      "Enter the date by which the balance is payable",
    );

  function checkParty(prefix: string, p: Party, requireOccupation: boolean) {
    if (!p.name.trim()) errors[prefix + "name"] = "Required";
    if (requireOccupation && !p.occupation.trim())
      errors[prefix + "occupation"] = "Required";
    if (onlyDigits(p.aadhaar).length !== 12)
      errors[prefix + "aadhaar"] = "Aadhaar number must be 12 digits";
    if (!isValidPAN(p.pan))
      errors[prefix + "pan"] =
        "Enter 10-character PAN (like ABCDE1234F) or write Form 60";
    if (!p.address.trim()) errors[prefix + "address"] = "Required";
  }
  if (!stamping) {
    state.sellers.forEach((p, i) => checkParty(`seller-${i}-`, p, true));
    state.buyers.forEach((p, i) => checkParty(`buyer-${i}-`, p, true));
    state.witnesses.forEach((p, i) => checkParty(`witness-${i}-`, p, false));
  }

  const count = cancelling ? state.refundCount : state.paymentCount;
  const list = cancelling ? state.refunds : state.payments;
  for (let i = 0; !stamping && i < count; i++) {
    const p = list[i];
    const prefix = `${cancelling ? "refund" : "payment"}-${i}-`;
    if (!p.date) errors[prefix + "date"] = "Required";
    if (!onlyDigits(p.amount)) errors[prefix + "amount"] = "Required";
    if (!p.mode) errors[prefix + "mode"] = "Required";
  }
  return errors;
}

/* ── WhatsApp-style message builder ────────────────────────────────── */
function pushSentBy(L: string[], state: FormState) {
  L.push("");
  L.push("*SENT BY*");
  L.push(`Name: ${show(state.senderName)}`);
  L.push(`Mobile: ${show(state.senderMobile)}`);
  const now = new Date();
  L.push(
    `Filled on: ${String(now.getDate()).padStart(2, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`,
  );
}

function buildStampText(state: FormState): string {
  const L: string[] = [];
  L.push("*STAMP DUTY DETAILS*");
  L.push(
    `Document: ${state.stampDoc === "Other" ? "Other – " + show(state.stampDocOther) : show(state.stampDoc)}`,
  );
  if (state.stampDoc === STAMP_BANAKHAT)
    L.push(`Possession given: ${show(state.stampPossession)}`);
  const signed = state.stampSigned === STAMP_SIGNED_YES;
  L.push(
    `Signed: ${signed ? "Already signed on " + show(fmtDateDMY(state.stampSignedDate)) : "Not yet"}`,
  );
  if (signed) L.push(`Notice from stamp office: ${show(state.stampNotice)}`);
  const earlier = onlyDigits(state.stampEarlierPaid);
  if (earlier) {
    const ref = state.stampEarlierRef.trim();
    L.push(
      `Duty paid on earlier document: Rs. ${fmtINR(earlier)}${ref ? " (" + ref + ")" : ""}`,
    );
  }

  L.push("");
  L.push("*PROPERTY*");
  L.push(`Type: ${show(state.stampProperty)}`);
  L.push(`Village: ${show(state.village)}`);
  L.push(`Taluka: ${show(state.taluka)}`);
  L.push(`District: ${show(state.district)}`);
  L.push(`Survey No. (New): ${show(state.surveyNew)}`);
  L.push(`Survey No. (Old): ${show(state.surveyOld)}`);
  L.push(`Zone: ${show(state.zone)}`);
  L.push(`TP Scheme No.: ${show(state.tp)}`);
  L.push(`Final Plot No.: ${show(state.fp)}`);
  L.push(`Land / Plot Area: ${show(fmtArea(state.area))}`);
  if (STAMP_BUILT.includes(state.stampProperty)) {
    L.push(`Built-up Area: ${show(fmtArea(state.stampBuiltUp))}`);
    L.push(`Year of Construction: ${show(state.stampBuiltYear)}`);
    L.push(`Floor: ${show(state.stampFloor)}`);
  }

  L.push("");
  L.push("*PARTIES*");
  L.push(`Seller / Giver: ${show(state.stampFirstParty)}`);
  L.push(`Buyer / Receiver: ${show(state.stampSecondParty)}`);
  L.push(`Any buyer a woman: ${show(state.stampWomen)}`);
  if (askFamily(state.stampDoc))
    L.push(`Family members: ${show(state.stampFamily)}`);

  L.push("");
  L.push("*VALUE*");
  const price = onlyDigits(state.stampPrice);
  L.push(`Price in document: ${price ? "Rs. " + fmtINR(price) : "—"}`);
  const jantri = onlyDigits(state.stampJantri);
  L.push(`Jantri value: ${jantri ? "Rs. " + fmtINR(jantri) : "—"}`);
  L.push(`Duty to be paid by: ${show(state.stampPaidBy)}`);
  const notes = state.stampNotes.replace(/\s*\n\s*/g, " ").trim();
  if (notes) L.push(`Notes: ${notes}`);

  pushSentBy(L, state);
  return L.join("\n");
}

function buildText(state: FormState): string {
  if (isStampDuty(state.doc)) return buildStampText(state);
  const L: string[] = [];
  L.push("*DEED DETAILS FORM*");
  L.push(`Document: ${show(state.doc)}`);
  const cancelling = isCancellation(state.doc);
  if (cancelling) {
    L.push("");
    L.push("*DOCUMENT BEING CANCELLED*");
    L.push(`Document: ${show(state.cancelDoc)}`);
    L.push(`Dated: ${show(fmtDateDMY(state.cancelDate))}`);
    // Left blank on purpose for an unregistered MOU: say so, rather than
    // a "—" that reads as a field the client forgot.
    const blankOk = isUnregisteredOption(state.cancelDoc)
      ? "Not registered / not notarised"
      : "—";
    L.push(`Registration / Serial No.: ${state.cancelRegNo.trim() || blankOk}`);
    L.push(
      `Sub-Registrar Office / Notary: ${state.cancelOffice.trim() || blankOk}`,
    );
    L.push(`Possession given to buyers: ${show(state.cancelPossession)}`);
    const paidUnder = onlyDigits(state.cancelPaid);
    L.push(
      `Paid by buyers under it: ${paidUnder ? "Rs. " + fmtINR(paidUnder) : "—"}`,
    );
    L.push(`Reason: ${show(state.cancelReason.replace(/\s*\n\s*/g, " "))}`);
  }
  L.push("");
  L.push("*LAND*");
  L.push(`Village: ${show(state.village)}`);
  L.push(`Taluka: ${show(state.taluka)}`);
  L.push(`District: ${show(state.district)}`);
  L.push(`Survey No. (New): ${show(state.surveyNew)}`);
  L.push(`Survey No. (Old): ${show(state.surveyOld)}`);
  L.push(`Sellable Area: ${show(fmtArea(state.area))}`);
  L.push(`Zone: ${show(state.zone)}`);
  L.push(`TP Scheme No.: ${show(state.tp)}`);
  L.push(`Final Plot No.: ${show(state.fp)}`);
  L.push(`Final Plot Size: ${show(fmtArea(state.fpSize))}`);

  function pushParty(
    label: string,
    p: Party,
    i: number,
    includeOccupation: boolean,
  ) {
    L.push("");
    L.push(`*${label} ${i + 1}*`);
    L.push(`Name: ${show(p.name)}`);
    L.push(`Age: ${show(p.age)}`);
    if (includeOccupation) L.push(`Occupation: ${show(p.occupation)}`);
    L.push(`Aadhaar: ${show(fmtAadhaar(p.aadhaar))}`);
    L.push(`PAN: ${show(p.pan.toUpperCase())}`);
    L.push(`Address: ${show(p.address.replace(/[\s,]*\n[\s,]*/g, ", "))}`);
  }

  L.push("");
  L.push("*SELLERS*");
  state.sellers.forEach((p, i) => pushParty("SELLER", p, i, true));

  L.push("");
  L.push("*BUYERS*");
  state.buyers.forEach((p, i) => pushParty("BUYER", p, i, true));

  L.push("");
  L.push("*WITNESSES*");
  state.witnesses.forEach((p, i) => pushParty("WITNESS", p, i, false));

  L.push("");
  L.push(cancelling ? "*REFUND*" : "*PAYMENT*");
  const cons = onlyDigits(
    cancelling ? state.refundAmount : state.consideration,
  );
  L.push(
    `${cancelling ? "Refund Amount" : "Total Consideration"}: ${cons ? "Rs. " + fmtINR(cons) : "—"}`,
  );
  if (cancelling) {
    const paidUnder = onlyDigits(state.cancelPaid);
    const kept = paidUnder && cons ? Number(paidUnder) - Number(cons) : 0;
    if (kept > 0) L.push(`Forfeited / adjusted: Rs. ${fmtINR(String(kept))}`);
  }
  const count = cancelling ? state.refundCount : state.paymentCount;
  const list = cancelling ? state.refunds : state.payments;
  if (isATS(state.doc))
    L.push(`Payment Due Date: ${show(fmtDateDMY(state.dueDate))}`);

  let paid = 0;
  let anyPaid = false;
  if (count === 0) {
    L.push(cancelling ? "Refunds paid: None" : "Payments made: None");
  } else {
    for (let i = 0; i < count; i++) {
      const p = list[i];
      const amt = onlyDigits(p.amount);
      if (amt) {
        paid += Number(amt);
        anyPaid = true;
      }
      L.push(
        `${cancelling ? "Refund" : "Paid"} ${i + 1}: ${show(fmtDateDMY(p.date))} · ${amt ? "Rs. " + fmtINR(amt) : "—"} · ${show(p.mode)} · ${show(p.ref)}`,
      );
    }
  }
  if (cons && anyPaid) {
    L.push(
      `${cancelling ? "Total Refunded" : "Total Paid"}: Rs. ${fmtINR(String(paid))}`,
    );
    L.push(
      `Balance${cancelling ? " to Refund" : ""}: Rs. ${fmtINR(String(Math.max(0, Number(cons) - paid)))}`,
    );
  }

  pushSentBy(L, state);
  return L.join("\n");
}

function subjectLine(state: FormState): string {
  const parts: string[] = [];
  if (state.surveyNew) parts.push(`Survey No. ${state.surveyNew}`);
  else if (isStampDuty(state.doc) && state.fp)
    parts.push(`F.P. No. ${state.fp}`);
  if (state.village) parts.push(state.village);
  const head = isStampDuty(state.doc) ? "Stamp Duty" : "Deed Details";
  return head + (parts.length ? " – " + parts.join(", ") : "");
}

/* ── Small presentational pieces ───────────────────────────────────── */
function SectionHeading({ n, title }: { n: string; title: string }) {
  return (
    <div className="flex items-center gap-4 mb-8">
      <span className="t-section text-[#FE5545]">{n}</span>
      <h2 className="t-section text-[#1A1A1A]">{title}</h2>
    </div>
  );
}

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        active
          ? "t-action leading-snug bg-[#FE5545] text-white px-4 py-2.5"
          : "t-action leading-snug text-[#6B6B6B] border border-[#E4DED4] px-4 py-2.5 hover:border-[#FE5545] hover:text-[#1A1A1A] transition-colors duration-300"
      }
    >
      {label}
    </button>
  );
}

function CountChips({
  min,
  max,
  value,
  onChange,
  label,
}: {
  min: number;
  max: number;
  value: number;
  onChange: (n: number) => void;
  label: string;
}) {
  const options: number[] = [];
  for (let n = min; n <= max; n++) options.push(n);
  return (
    <div className="mb-8">
      <p className="t-meta text-[#6B6B6B] mb-3">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((n) => (
          <Chip
            key={n}
            label={n === 0 ? "None" : String(n)}
            active={value === n}
            onClick={() => onChange(n)}
          />
        ))}
      </div>
    </div>
  );
}

function RequiredMark() {
  return (
    <span className="text-[#FE5545]" aria-hidden="true">
      {" "}
      *
    </span>
  );
}

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
  placeholder?: string;
  mono?: boolean;
  unit?: string;
  prefix?: string;
  type?: string;
  inputMode?: "numeric" | "decimal" | "tel" | "text";
  maxLength?: number;
  required?: boolean;
  hint?: string;
  hintOk?: boolean;
  listOptions?: string[];
};
function TextField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  placeholder,
  mono,
  unit,
  prefix,
  type = "text",
  inputMode,
  maxLength,
  required,
  hint,
  hintOk,
  listOptions,
}: FieldProps) {
  const listId =
    listOptions && listOptions.length > 0 ? `${id}-list` : undefined;
  return (
    <div className="flex flex-col gap-2 min-w-0">
      <label htmlFor={id} className="t-meta text-[#6B6B6B]">
        {label}
        {required && <RequiredMark />}
      </label>
      <div className="relative">
        {prefix && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 t-body-sm text-[#1A1A1A]/40 pointer-events-none">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          maxLength={maxLength}
          list={listId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full bg-transparent border-0 border-b py-2.5 t-body leading-tight text-[#1A1A1A] placeholder:text-black/25 focus:outline-none transition-colors ${
            mono ? "tabular-nums" : ""
          } ${prefix ? "pl-7" : "pl-0"} ${unit ? "pr-16" : "pr-0"} ${
            error
              ? "border-[#FE5545]"
              : "border-[#E4DED4] focus:border-[#FE5545]"
          }`}
        />
        {listId && (
          <datalist id={listId}>
            {listOptions!.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        )}
        {unit && (
          <span className="absolute right-0 top-1/2 -translate-y-1/2 t-body-sm text-[#6B6B6B] pointer-events-none">
            {unit}
          </span>
        )}
      </div>
      {(error || hint) && (
        <div className="flex items-center justify-between gap-2">
          {error && <p className="t-body-sm text-[#FE5545]">{error}</p>}
          {hint && (
            <span
              className={`ml-auto t-meta tabular-nums ${hintOk ? "text-[#1A9F5C]" : "text-[#6B6B6B]"}`}
            >
              {hint}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function TextAreaField({
  id,
  label,
  value,
  onChange,
  error,
  placeholder,
  required,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 min-w-0">
      <label htmlFor={id} className="t-meta text-[#6B6B6B]">
        {label}
        {required && <RequiredMark />}
      </label>
      <textarea
        id={id}
        rows={2}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-transparent border-0 border-b py-2.5 t-body leading-snug text-[#1A1A1A] placeholder:text-black/25 focus:outline-none transition-colors resize-none ${
          error ? "border-[#FE5545]" : "border-[#E4DED4] focus:border-[#FE5545]"
        }`}
      />
      {error && <p className="t-body-sm text-[#FE5545]">{error}</p>}
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  error,
  required,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  error?: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 min-w-0">
      <label htmlFor={id} className="t-meta text-[#6B6B6B]">
        {label}
        {required && <RequiredMark />}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full bg-transparent border-0 border-b py-2.5 t-body leading-tight text-[#1A1A1A] focus:outline-none transition-colors ${
          error ? "border-[#FE5545]" : "border-[#E4DED4] focus:border-[#FE5545]"
        }`}
      >
        <option value="">Select</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {error && <p className="t-body-sm text-[#FE5545]">{error}</p>}
    </div>
  );
}

function PartyCard({
  group,
  index,
  value,
  onChange,
  errors,
  onRemove,
  contacts,
  onAutofill,
}: {
  group: "seller" | "buyer" | "witness";
  index: number;
  value: Party;
  onChange: (key: keyof Party, v: string) => void;
  errors: Record<string, string>;
  onRemove?: () => void;
  contacts: Contact[];
  onAutofill?: (msg: string) => void;
}) {
  const idPrefix = `${group}-${index}-`;
  const label = group.charAt(0).toUpperCase() + group.slice(1);
  const nameOptions = Array.from(
    new Set(contacts.map((c) => c.name.trim()).filter(Boolean)),
  ).sort();

  function handleNameChange(v: string) {
    onChange("name", v);
    const match = findContact(contacts, v);
    if (!match) return;
    const fields: (keyof Party)[] =
      group === "witness"
        ? ["age", "aadhaar", "pan", "address"]
        : ["age", "occupation", "aadhaar", "pan", "address"];
    let filled = false;
    fields.forEach((f) => {
      if (!value[f] && match[f]) {
        onChange(f, match[f]);
        filled = true;
      }
    });
    if (filled) onAutofill?.(`Filled details for ${match.name.trim()}`);
  }

  return (
    <fieldset className="bg-white border border-[#E4DED4] p-6 md:p-8 mb-6">
      <legend className="flex items-center justify-between w-full gap-3 px-2">
        <span className="flex items-center gap-3">
          <span className="t-card text-[#FE5545]">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="t-meta text-[#1A1A1A]/70">
            {label} {index + 1}
          </span>
        </span>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="t-action text-[#6B6B6B] underline underline-offset-4 hover:text-[#FE5545] transition-colors"
          >
            Remove
          </button>
        )}
      </legend>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
        <TextField
          id={idPrefix + "name"}
          label="Full Name"
          placeholder="As printed on Aadhaar card"
          value={value.name}
          onChange={handleNameChange}
          error={errors[idPrefix + "name"]}
          listOptions={nameOptions}
          required
        />
        <TextField
          id={idPrefix + "age"}
          label="Age"
          placeholder="Years"
          mono
          inputMode="numeric"
          maxLength={3}
          value={value.age}
          onChange={(v) => onChange("age", onlyDigits(v))}
        />
        {group !== "witness" && (
          <TextField
            id={idPrefix + "occupation"}
            label="Occupation"
            placeholder="Agriculture / Business / Service"
            value={value.occupation}
            onChange={(v) => onChange("occupation", v)}
            error={errors[idPrefix + "occupation"]}
            required
          />
        )}
        <TextField
          id={idPrefix + "aadhaar"}
          label="Aadhaar No."
          placeholder="12 digits"
          mono
          inputMode="numeric"
          maxLength={14}
          value={value.aadhaar}
          onChange={(v) => onChange("aadhaar", v)}
          error={errors[idPrefix + "aadhaar"]}
          hint={`${onlyDigits(value.aadhaar).length}/12`}
          hintOk={onlyDigits(value.aadhaar).length === 12}
          required
        />
        <TextField
          id={idPrefix + "pan"}
          label="PAN No."
          placeholder="ABCDE1234F"
          mono
          maxLength={10}
          value={value.pan}
          onChange={(v) => onChange("pan", v.toUpperCase())}
          error={errors[idPrefix + "pan"]}
          required
        />
        <div className="md:col-span-2 lg:col-span-3">
          <TextAreaField
            id={idPrefix + "address"}
            label="Address"
            placeholder="House / street, village or city, taluka, district, PIN"
            value={value.address}
            onChange={(v) => onChange("address", v)}
            error={errors[idPrefix + "address"]}
            required
          />
        </div>
      </div>
    </fieldset>
  );
}

function AddPartyButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center justify-center gap-2 py-4 t-action border border-dashed border-[#E4DED4] text-[#6B6B6B] hover:border-[#FE5545] hover:text-[#1A1A1A] transition-colors duration-300"
    >
      <span className="text-[#FE5545]">+</span> {label}
    </button>
  );
}

function PaymentCard({
  index,
  value,
  onChange,
  errors,
  noun = "Payment",
  idBase = "payment",
}: {
  index: number;
  value: Payment;
  onChange: (key: keyof Payment, v: string) => void;
  errors: Record<string, string>;
  /** "Refund" on a cancellation deed. */
  noun?: string;
  /** Prefix for field ids and error keys: "payment" or "refund". */
  idBase?: string;
}) {
  const idPrefix = `${idBase}-${index}-`;
  return (
    <fieldset className="bg-white border border-[#E4DED4] p-6 md:p-8 mb-6">
      <legend className="flex items-center gap-3 px-2">
        <span className="t-card text-[#FE5545]">
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="t-meta text-[#1A1A1A]/70">
          {noun} {index + 1}
        </span>
      </legend>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
        <TextField
          id={idPrefix + "date"}
          label="Date"
          type="date"
          mono
          value={value.date}
          onChange={(v) => onChange("date", v)}
          error={errors[idPrefix + "date"]}
          required
        />
        <TextField
          id={idPrefix + "amount"}
          label="Amount"
          placeholder="e.g. 5,00,000"
          mono
          inputMode="numeric"
          prefix="Rs."
          value={value.amount}
          onChange={(v) => onChange("amount", v)}
          onBlur={() => onChange("amount", fmtINR(value.amount))}
          error={errors[idPrefix + "amount"]}
          required
        />
        <SelectField
          id={idPrefix + "mode"}
          label="Mode"
          value={value.mode}
          onChange={(v) => onChange("mode", v)}
          options={PAYMENT_MODES}
          error={errors[idPrefix + "mode"]}
          required
        />
        <TextField
          id={idPrefix + "ref"}
          label="UTR / Cheque No."
          placeholder="Transaction or cheque number"
          mono
          value={value.ref}
          onChange={(v) => onChange("ref", v)}
        />
      </div>
    </fieldset>
  );
}

/* ── Page ───────────────────────────────────────────────────────────── */
export default function DeedFormPage() {
  const [state, setState] = useState<FormState>(initialState());
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPanel, setShowPanel] = useState(false);
  const [previewText, setPreviewText] = useState("");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [clearArmed, setClearArmed] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const clearTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  // Restore any in-progress form from this browser
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) setState({ ...initialState(), ...JSON.parse(raw) });
    } catch {
      /* storage unavailable */
    }
    setContacts(loadContacts());
    setHydrated(true);
  }, []);

  // Debounced autosave — also upserts any fully-identified party into
  // the saved-contacts list (keyed by Aadhaar) so future forms can
  // autofill repeat sellers/buyers/witnesses by name.
  useEffect(() => {
    if (!hydrated) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
      } catch {
        /* storage unavailable */
      }
      const complete = [
        ...state.sellers,
        ...state.buyers,
        ...state.witnesses,
      ].filter((p) => p.name.trim() && onlyDigits(p.aadhaar).length === 12);
      if (complete.length === 0) return;
      setContacts((prev) => {
        const byAadhaar = new Map(prev.map((c) => [onlyDigits(c.aadhaar), c]));
        const now = Date.now();
        complete.forEach((p) =>
          byAadhaar.set(onlyDigits(p.aadhaar), { ...p, updatedAt: now }),
        );
        let next = Array.from(byAadhaar.values()).sort(
          (a, b) => b.updatedAt - a.updatedAt,
        );
        if (next.length > MAX_CONTACTS) next = next.slice(0, MAX_CONTACTS);
        try {
          localStorage.setItem(CONTACTS_KEY, JSON.stringify(next));
        } catch {
          /* storage unavailable */
        }
        return next;
      });
    }, 250);
  }, [state, hydrated]);

  // Live re-validate once the user has attempted a submit
  useEffect(() => {
    if (attempted) setErrors(runValidation(state));
  }, [state, attempted]);

  function update(patch: Partial<FormState>) {
    setState((s) => ({ ...s, ...patch }));
  }
  function updateParty(
    group: "sellers" | "buyers" | "witnesses",
    index: number,
    key: keyof Party,
    v: string,
  ) {
    setState((s) => {
      const list = [...s[group]];
      list[index] = { ...list[index], [key]: v };
      return { ...s, [group]: list };
    });
  }
  function addParty(group: "sellers" | "buyers" | "witnesses") {
    setState((s) => {
      if (group === "witnesses" && s.witnesses.length >= WITNESS_MAX) return s;
      return { ...s, [group]: [...s[group], emptyParty()] };
    });
  }
  function removeParty(
    group: "sellers" | "buyers" | "witnesses",
    index: number,
  ) {
    setState((s) => {
      if (s[group].length <= 1) return s;
      return { ...s, [group]: s[group].filter((_, i) => i !== index) };
    });
  }
  function updatePayment(
    group: "payments" | "refunds",
    index: number,
    key: keyof Payment,
    v: string,
  ) {
    setState((s) => {
      const list = [...s[group]];
      list[index] = { ...list[index], [key]: v };
      return { ...s, [group]: list };
    });
  }

  function toast(msg: string) {
    setToastMsg(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2200);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAttempted(true);
    const errs = runValidation(state);
    setErrors(errs);
    const keys = Object.keys(errs);
    if (keys.length > 0) {
      setShowPanel(false);
      const target = document.getElementById(keys[0]);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => target.focus?.(), 350);
      }
      return;
    }
    setPreviewText(buildText(state));
    setShowPanel(true);
    setTimeout(
      () =>
        document
          .getElementById("send-panel")
          ?.scrollIntoView({ behavior: "smooth", block: "start" }),
      50,
    );
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(previewText);
      toast("Message copied");
    } catch {
      toast("Long-press the message to copy it");
    }
  }

  function handleClear() {
    if (!clearArmed) {
      setClearArmed(true);
      clearTimer.current = setTimeout(() => setClearArmed(false), 4000);
      return;
    }
    clearTimeout(clearTimer.current);
    setClearArmed(false);
    setState(initialState());
    setErrors({});
    setAttempted(false);
    setShowPanel(false);
    try {
      localStorage.removeItem(STORE_KEY);
    } catch {
      /* storage unavailable */
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast("Form cleared");
  }

  const showDue = isATS(state.doc);
  const cancelling = isCancellation(state.doc);
  const unregisteredOk = isUnregisteredOption(state.cancelDoc);
  const stamping = isStampDuty(state.doc);
  const stampBuilt = STAMP_BUILT.includes(state.stampProperty);
  const stampUnitOnly = STAMP_UNIT_ONLY.includes(state.stampProperty);
  const stampFamilyAsked = askFamily(state.stampDoc);
  // Section numbers follow what is on screen: stamp mode drops sections
  // 03–06 for one "Parties & Price" section.
  const num = (i: number) => String(i).padStart(2, "0");
  const sendNo = stamping ? 4 : 7;
  const waHref = `https://wa.me/${OFFICE.whatsapp}?text=${encodeURIComponent(previewText)}`;
  const mailHref = `mailto:${OFFICE.email}?subject=${encodeURIComponent(subjectLine(state))}&body=${encodeURIComponent(previewText)}`;
  const errorCount = Object.keys(errors).length;

  return (
    <main className="bg-[#FAF7F2] text-[#1A1A1A]">
      <Navbar />

      <section className="pt-40 pb-12 px-8 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-end">
          <div className="lg:col-span-8">
            <p className="t-eyebrow text-[#FE5545] mb-4">Client Intake</p>
            <h1 className="t-display-sm text-[#1A1A1A]">Deed Details Form</h1>
          </div>
          <div className="lg:col-span-4 lg:text-right pb-2">
            <p className="measure-narrow lg:ml-auto t-body text-[#6B6B6B]">
              For Agreement to Sell (ATS), Sale Deed, MOU and Cancellation Deed,
              or to have the stamp duty on a document worked out. Fill every
              field below, then send it directly on WhatsApp.
            </p>
          </div>
        </div>
      </section>

      <form id="deedForm" noValidate autoComplete="off" onSubmit={handleSubmit}>
        <section
          id="sec-doc"
          className="px-8 md:px-12 py-12 border-t border-[#E4DED4]"
        >
          <SectionHeading n={num(1)} title="Document" />
          <p className="t-meta text-[#6B6B6B] mb-4">
            Which document is to be prepared?
            <RequiredMark />
          </p>
          <div id="doc" className="flex flex-wrap gap-3">
            {DOC_OPTIONS.map((opt) => (
              <Chip
                key={opt}
                label={opt}
                active={state.doc === opt}
                onClick={() => update({ doc: opt })}
              />
            ))}
          </div>
          {errors.doc && (
            <p className="t-body-sm text-[#FE5545] mt-3">{errors.doc}</p>
          )}

          {/* Shown only for a cancellation deed: which document it cancels.
              Kept inside section 01 so the numbering of the sections below
              does not shift when it appears. */}
          {cancelling && (
            <div className="mt-10 border-l-2 border-[#FE5545] pl-5 md:pl-6">
              <p className="t-card text-[#1A1A1A] mb-1">
                Document being cancelled
              </p>
              <p className="t-body-sm text-[#6B6B6B] mb-6">
                The earlier document between the same parties that this deed
                cancels.
              </p>
              <p className="t-meta text-[#6B6B6B] mb-4">
                Which document is being cancelled?
                <RequiredMark />
              </p>
              <div id="cancelDoc" className="flex flex-wrap gap-3 mb-8">
                {CANCEL_DOC_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={opt}
                    active={state.cancelDoc === opt}
                    onClick={() => update({ cancelDoc: opt })}
                  />
                ))}
              </div>
              {errors.cancelDoc && (
                <p className="t-body-sm text-[#FE5545] -mt-5 mb-8">
                  {errors.cancelDoc}
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
                <TextField
                  id="cancelDate"
                  label="Date of That Document"
                  type="date"
                  mono
                  value={state.cancelDate}
                  onChange={(v) => update({ cancelDate: v })}
                  error={errors.cancelDate}
                  required
                />
                <TextField
                  id="cancelRegNo"
                  label="Registration / Serial No."
                  placeholder={
                    unregisteredOk
                      ? "Leave blank if not notarised or registered"
                      : "e.g. 4521/2024"
                  }
                  mono
                  value={state.cancelRegNo}
                  onChange={(v) => update({ cancelRegNo: v })}
                  error={errors.cancelRegNo}
                  required={!unregisteredOk}
                />
                <TextField
                  id="cancelOffice"
                  label="Sub-Registrar Office / Notary"
                  placeholder={
                    unregisteredOk
                      ? "Leave blank if not notarised or registered"
                      : "e.g. Sub-Registrar, Dholera"
                  }
                  value={state.cancelOffice}
                  onChange={(v) => update({ cancelOffice: v })}
                  error={errors.cancelOffice}
                  required={!unregisteredOk}
                />
                <TextField
                  id="cancelPaid"
                  label="Paid by Buyers Under It (0 if none)"
                  placeholder="e.g. 5,00,000 or 0"
                  mono
                  inputMode="numeric"
                  prefix="Rs."
                  value={state.cancelPaid}
                  onChange={(v) => update({ cancelPaid: v })}
                  onBlur={() =>
                    update({ cancelPaid: fmtINR(state.cancelPaid) })
                  }
                  error={errors.cancelPaid}
                  required
                />
              </div>
              <p className="t-meta text-[#6B6B6B] mt-8 mb-4">
                Was possession of the land given to the buyers under that
                document?
                <RequiredMark />
              </p>
              <div id="cancelPossession" className="flex flex-wrap gap-3">
                {["Yes", "No"].map((opt) => (
                  <Chip
                    key={opt}
                    label={opt}
                    active={state.cancelPossession === opt}
                    onClick={() => update({ cancelPossession: opt })}
                  />
                ))}
              </div>
              {errors.cancelPossession && (
                <p className="t-body-sm text-[#FE5545] mt-3">
                  {errors.cancelPossession}
                </p>
              )}
              <div className="mt-8">
                <TextAreaField
                  id="cancelReason"
                  label="Reason for Cancellation"
                  placeholder="Optional — e.g. balance not paid by the due date, mutual decision"
                  value={state.cancelReason}
                  onChange={(v) => update({ cancelReason: v })}
                />
              </div>
            </div>
          )}

          {/* Shown only for a stamp duty request: intake of the document the
              duty is for. No figure is shown; the office works it out. */}
          {stamping && (
            <div className="mt-10 border-l-2 border-[#FE5545] pl-5 md:pl-6">
              <p className="t-card text-[#1A1A1A] mb-1">Stamp duty details</p>
              <p className="t-body-sm text-[#6B6B6B] mb-6">
                Tell us about the document the stamp duty is for. The office
                works out the duty and registration fee from the jantri and
                replies.
              </p>
              <p className="t-meta text-[#6B6B6B] mb-4">
                Stamp duty is for which document?
                <RequiredMark />
              </p>
              <div id="stampDoc" className="flex flex-wrap gap-3">
                {STAMP_DOC_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={opt}
                    active={state.stampDoc === opt}
                    onClick={() => update({ stampDoc: opt })}
                  />
                ))}
              </div>
              {errors.stampDoc && (
                <p className="t-body-sm text-[#FE5545] mt-3">
                  {errors.stampDoc}
                </p>
              )}
              {state.stampDoc === "Other" && (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-8">
                  <TextField
                    id="stampDocOther"
                    label="Which document?"
                    placeholder="e.g. Lease deed, mortgage deed"
                    value={state.stampDocOther}
                    onChange={(v) => update({ stampDocOther: v })}
                    error={errors.stampDocOther}
                    required
                  />
                </div>
              )}
              {state.stampDoc === STAMP_BANAKHAT && (
                <>
                  <p className="t-meta text-[#6B6B6B] mt-8 mb-4">
                    Is possession given to the buyer with the banakhat?
                    <RequiredMark />
                  </p>
                  <div id="stampPossession" className="flex flex-wrap gap-3">
                    {["Yes", "No"].map((opt) => (
                      <Chip
                        key={opt}
                        label={opt}
                        active={state.stampPossession === opt}
                        onClick={() => update({ stampPossession: opt })}
                      />
                    ))}
                  </div>
                  {errors.stampPossession && (
                    <p className="t-body-sm text-[#FE5545] mt-3">
                      {errors.stampPossession}
                    </p>
                  )}
                </>
              )}
              <p className="t-meta text-[#6B6B6B] mt-8 mb-4">
                Is the document already signed?
                <RequiredMark />
              </p>
              <div id="stampSigned" className="flex flex-wrap gap-3">
                {STAMP_SIGNED_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={opt}
                    active={state.stampSigned === opt}
                    onClick={() => update({ stampSigned: opt })}
                  />
                ))}
              </div>
              {errors.stampSigned && (
                <p className="t-body-sm text-[#FE5545] mt-3">
                  {errors.stampSigned}
                </p>
              )}
              {state.stampSigned === STAMP_SIGNED_YES && (
                <>
                  <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
                    <TextField
                      id="stampSignedDate"
                      label="Date Signed"
                      type="date"
                      mono
                      value={state.stampSignedDate}
                      onChange={(v) => update({ stampSignedDate: v })}
                      error={errors.stampSignedDate}
                      required
                    />
                  </div>
                  <p className="t-meta text-[#6B6B6B] mt-8 mb-4">
                    Has any notice come from the stamp duty office?
                    <RequiredMark />
                  </p>
                  <div id="stampNotice" className="flex flex-wrap gap-3">
                    {["Yes", "No"].map((opt) => (
                      <Chip
                        key={opt}
                        label={opt}
                        active={state.stampNotice === opt}
                        onClick={() => update({ stampNotice: opt })}
                      />
                    ))}
                  </div>
                  {errors.stampNotice && (
                    <p className="t-body-sm text-[#FE5545] mt-3">
                      {errors.stampNotice}
                    </p>
                  )}
                </>
              )}
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-8">
                <TextField
                  id="stampEarlierPaid"
                  label="Duty Already Paid on an Earlier Document for This Deal"
                  placeholder="e.g. 2,45,000 — leave blank if none"
                  mono
                  inputMode="numeric"
                  prefix="Rs."
                  value={state.stampEarlierPaid}
                  onChange={(v) => update({ stampEarlierPaid: v })}
                  onBlur={() =>
                    update({ stampEarlierPaid: fmtINR(state.stampEarlierPaid) })
                  }
                />
                <TextField
                  id="stampEarlierRef"
                  label="That Document's Date and Number"
                  placeholder="e.g. Banakhat, 12-03-2025, Reg. No. 4521"
                  value={state.stampEarlierRef}
                  onChange={(v) => update({ stampEarlierRef: v })}
                />
              </div>
            </div>
          )}
        </section>

        <section
          id="sec-land"
          className="px-8 md:px-12 py-12 border-t border-[#E4DED4]"
        >
          <SectionHeading n={num(2)} title="Land" />
          {stamping && (
            <>
              <p className="t-meta text-[#6B6B6B] mb-4">
                Type of property
                <RequiredMark />
              </p>
              <div id="stampProperty" className="flex flex-wrap gap-3 mb-8">
                {STAMP_PROPERTY_OPTIONS.map((opt) => (
                  <Chip
                    key={opt}
                    label={opt}
                    active={state.stampProperty === opt}
                    onClick={() => update({ stampProperty: opt })}
                  />
                ))}
              </div>
              {errors.stampProperty && (
                <p className="t-body-sm text-[#FE5545] -mt-5 mb-8">
                  {errors.stampProperty}
                </p>
              )}
            </>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
            <TextField
              id="village"
              label="Village"
              placeholder="e.g. Sangasar"
              value={state.village}
              onChange={(v) => update({ village: v })}
              error={errors.village}
              required
            />
            <TextField
              id="taluka"
              label="Taluka"
              placeholder="e.g. Dholera"
              value={state.taluka}
              onChange={(v) => update({ taluka: v })}
              error={errors.taluka}
              required
            />
            <TextField
              id="district"
              label="District"
              placeholder="e.g. Ahmedabad"
              value={state.district}
              onChange={(v) => update({ district: v })}
              error={errors.district}
              required
            />
            <TextField
              id="surveyNew"
              label="Survey No. (New)"
              placeholder="e.g. 125/2 or 410 Paiki 1"
              mono
              value={state.surveyNew}
              onChange={(v) => update({ surveyNew: v })}
              error={errors.surveyNew}
              required={!stamping}
            />
            <TextField
              id="surveyOld"
              label="Survey No. (Old)"
              placeholder="Old number, if any"
              mono
              value={state.surveyOld}
              onChange={(v) => update({ surveyOld: v })}
            />
            <TextField
              id="area"
              label={stamping ? "Land / Plot Area" : "Sellable Area"}
              placeholder="e.g. 10000"
              mono
              inputMode="decimal"
              unit="sq. mtrs"
              value={state.area}
              onChange={(v) => update({ area: v })}
              error={errors.area}
              required={!stamping || !stampUnitOnly}
            />
            <TextField
              id="zone"
              label="Zone"
              placeholder="e.g. Residential"
              value={state.zone}
              onChange={(v) => update({ zone: v })}
            />
            <TextField
              id="tp"
              label="TP Scheme No."
              placeholder="e.g. 3"
              mono
              value={state.tp}
              onChange={(v) => update({ tp: v })}
            />
            <TextField
              id="fp"
              label="Final Plot No."
              placeholder="e.g. 210"
              mono
              value={state.fp}
              onChange={(v) => update({ fp: v })}
            />
            <TextField
              id="fpSize"
              label="Final Plot Size"
              placeholder="e.g. 5000"
              mono
              inputMode="decimal"
              unit="sq. mtrs"
              value={state.fpSize}
              onChange={(v) => update({ fpSize: v })}
            />
            {stamping && stampBuilt && (
              <>
                <TextField
                  id="stampBuiltUp"
                  label="Built-up Area"
                  placeholder="e.g. 120"
                  mono
                  inputMode="decimal"
                  unit="sq. mtrs"
                  value={state.stampBuiltUp}
                  onChange={(v) => update({ stampBuiltUp: v })}
                  error={errors.stampBuiltUp}
                  required={stampUnitOnly}
                />
                <TextField
                  id="stampBuiltYear"
                  label="Year of Construction"
                  placeholder="e.g. 2015"
                  mono
                  inputMode="numeric"
                  maxLength={4}
                  value={state.stampBuiltYear}
                  onChange={(v) => update({ stampBuiltYear: onlyDigits(v) })}
                />
                <TextField
                  id="stampFloor"
                  label="Floor"
                  placeholder="e.g. 4th floor"
                  value={state.stampFloor}
                  onChange={(v) => update({ stampFloor: v })}
                />
              </>
            )}
          </div>
        </section>

        {stamping && (
          <section
            id="sec-stamp-parties"
            className="px-8 md:px-12 py-12 border-t border-[#E4DED4]"
          >
            <SectionHeading n={num(3)} title="Parties & Price" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 mb-8">
              <TextField
                id="stampFirstParty"
                label="Seller / Giver — Full Name(s)"
                placeholder="Separate names with commas"
                value={state.stampFirstParty}
                onChange={(v) => update({ stampFirstParty: v })}
              />
              <TextField
                id="stampSecondParty"
                label="Buyer / Receiver — Full Name(s)"
                placeholder="Separate names with commas"
                value={state.stampSecondParty}
                onChange={(v) => update({ stampSecondParty: v })}
              />
            </div>
            <p className="t-meta text-[#6B6B6B] mb-1">
              Is any buyer / receiver a woman?
              <RequiredMark />
            </p>
            <p className="t-body-sm text-[#6B6B6B] mb-4">
              Registration fee depends on this.
            </p>
            <div id="stampWomen" className="flex flex-wrap gap-3">
              {STAMP_WOMEN_OPTIONS.map((opt) => (
                <Chip
                  key={opt}
                  label={opt}
                  active={state.stampWomen === opt}
                  onClick={() => update({ stampWomen: opt })}
                />
              ))}
            </div>
            {errors.stampWomen && (
              <p className="t-body-sm text-[#FE5545] mt-3">
                {errors.stampWomen}
              </p>
            )}
            {stampFamilyAsked && (
              <>
                <p className="t-meta text-[#6B6B6B] mt-8 mb-4">
                  Are the parties members of one family?
                  <RequiredMark />
                </p>
                <div id="stampFamily" className="flex flex-wrap gap-3">
                  {["Yes", "No"].map((opt) => (
                    <Chip
                      key={opt}
                      label={opt}
                      active={state.stampFamily === opt}
                      onClick={() => update({ stampFamily: opt })}
                    />
                  ))}
                </div>
                {errors.stampFamily && (
                  <p className="t-body-sm text-[#FE5545] mt-3">
                    {errors.stampFamily}
                  </p>
                )}
              </>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 mt-8 mb-8">
              <TextField
                id="stampPrice"
                label="Price Written in the Document (0 for a gift)"
                placeholder="e.g. 50,00,000 or 0"
                mono
                inputMode="numeric"
                prefix="Rs."
                value={state.stampPrice}
                onChange={(v) => update({ stampPrice: v })}
                onBlur={() => update({ stampPrice: fmtINR(state.stampPrice) })}
                error={errors.stampPrice}
                required
              />
              <TextField
                id="stampJantri"
                label="Jantri Value, if Known"
                placeholder="e.g. 60,00,000"
                mono
                inputMode="numeric"
                prefix="Rs."
                value={state.stampJantri}
                onChange={(v) => update({ stampJantri: v })}
                onBlur={() =>
                  update({ stampJantri: fmtINR(state.stampJantri) })
                }
              />
            </div>
            <p className="t-meta text-[#6B6B6B] mb-4">
              Who will pay the stamp duty?
              <RequiredMark />
            </p>
            <div id="stampPaidBy" className="flex flex-wrap gap-3">
              {STAMP_PAID_BY_OPTIONS.map((opt) => (
                <Chip
                  key={opt}
                  label={opt}
                  active={state.stampPaidBy === opt}
                  onClick={() => update({ stampPaidBy: opt })}
                />
              ))}
            </div>
            {errors.stampPaidBy && (
              <p className="t-body-sm text-[#FE5545] mt-3">
                {errors.stampPaidBy}
              </p>
            )}
            <div className="mt-8">
              <TextAreaField
                id="stampNotes"
                label="Anything Else"
                placeholder="Optional — e.g. concession you expect, an earlier deal on this land"
                value={state.stampNotes}
                onChange={(v) => update({ stampNotes: v })}
              />
            </div>
          </section>
        )}

        {!stamping && (
          <>
            <section
              id="sec-seller"
              className="px-8 md:px-12 py-12 border-t border-[#E4DED4]"
            >
              <SectionHeading n={num(3)} title="Sellers" />
              {cancelling && (
                <p className="t-body-sm text-[#6B6B6B] -mt-4 mb-8">
                  The sellers named in the document being cancelled.
                </p>
              )}
              {state.sellers.map((p, i) => (
                <PartyCard
                  key={i}
                  group="seller"
                  index={i}
                  value={p}
                  onChange={(k, v) => updateParty("sellers", i, k, v)}
                  errors={errors}
                  onRemove={
                    state.sellers.length > 1
                      ? () => removeParty("sellers", i)
                      : undefined
                  }
                  contacts={contacts}
                  onAutofill={toast}
                />
              ))}
              <AddPartyButton
                label="Add Another Seller"
                onClick={() => addParty("sellers")}
              />
            </section>

            <section
              id="sec-buyer"
              className="px-8 md:px-12 py-12 border-t border-[#E4DED4]"
            >
              <SectionHeading n={num(4)} title="Buyers" />
              {cancelling && (
                <p className="t-body-sm text-[#6B6B6B] -mt-4 mb-8">
                  The buyers named in the document being cancelled.
                </p>
              )}
              {state.buyers.map((p, i) => (
                <PartyCard
                  key={i}
                  group="buyer"
                  index={i}
                  value={p}
                  onChange={(k, v) => updateParty("buyers", i, k, v)}
                  errors={errors}
                  onRemove={
                    state.buyers.length > 1
                      ? () => removeParty("buyers", i)
                      : undefined
                  }
                  contacts={contacts}
                  onAutofill={toast}
                />
              ))}
              <AddPartyButton
                label="Add Another Buyer"
                onClick={() => addParty("buyers")}
              />
            </section>

            <section
              id="sec-witness"
              className="px-8 md:px-12 py-12 border-t border-[#E4DED4]"
            >
              <SectionHeading n={num(5)} title="Witnesses" />
              {state.witnesses.map((p, i) => (
                <PartyCard
                  key={i}
                  group="witness"
                  index={i}
                  value={p}
                  onChange={(k, v) => updateParty("witnesses", i, k, v)}
                  errors={errors}
                  onRemove={
                    state.witnesses.length > 1
                      ? () => removeParty("witnesses", i)
                      : undefined
                  }
                  contacts={contacts}
                  onAutofill={toast}
                />
              ))}
              {state.witnesses.length < WITNESS_MAX && (
                <AddPartyButton
                  label="Add Another Witness"
                  onClick={() => addParty("witnesses")}
                />
              )}
            </section>

            <section
              id="sec-payment"
              className="px-8 md:px-12 py-12 border-t border-[#E4DED4]"
            >
              <SectionHeading
                n={num(6)}
                title={cancelling ? "Refund" : "Payment"}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 mb-8">
                {cancelling ? (
                  <TextField
                    id="refundAmount"
                    label="Refund Amount (0 if none)"
                    placeholder="e.g. 5,00,000 or 0"
                    mono
                    inputMode="numeric"
                    prefix="Rs."
                    value={state.refundAmount}
                    onChange={(v) => update({ refundAmount: v })}
                    onBlur={() =>
                      update({ refundAmount: fmtINR(state.refundAmount) })
                    }
                    error={errors.refundAmount}
                    required
                  />
                ) : (
                  <TextField
                    id="consideration"
                    label="Total Consideration"
                    placeholder="e.g. 50,00,000"
                    mono
                    inputMode="numeric"
                    prefix="Rs."
                    value={state.consideration}
                    onChange={(v) => update({ consideration: v })}
                    onBlur={() =>
                      update({ consideration: fmtINR(state.consideration) })
                    }
                    error={errors.consideration}
                    required
                  />
                )}
                {showDue && (
                  <TextField
                    id="dueDate"
                    label="Payment Due Date"
                    type="date"
                    mono
                    value={state.dueDate}
                    onChange={(v) => update({ dueDate: v })}
                    error={errors.dueDate}
                    required
                  />
                )}
              </div>
              {cancelling ? (
                <>
                  <CountChips
                    min={0}
                    max={PAYMENT_MAX}
                    value={state.refundCount}
                    onChange={(n) => update({ refundCount: n })}
                    label="Refunds already paid?"
                  />
                  {Array.from({ length: state.refundCount }).map((_, i) => (
                    <PaymentCard
                      key={i}
                      index={i}
                      value={state.refunds[i]}
                      onChange={(k, v) => updatePayment("refunds", i, k, v)}
                      errors={errors}
                      noun="Refund"
                      idBase="refund"
                    />
                  ))}
                </>
              ) : (
                <>
                  <CountChips
                    min={0}
                    max={PAYMENT_MAX}
                    value={state.paymentCount}
                    onChange={(n) => update({ paymentCount: n })}
                    label="Payments already made?"
                  />
                  {Array.from({ length: state.paymentCount }).map((_, i) => (
                    <PaymentCard
                      key={i}
                      index={i}
                      value={state.payments[i]}
                      onChange={(k, v) => updatePayment("payments", i, k, v)}
                      errors={errors}
                    />
                  ))}
                </>
              )}
            </section>
          </>
        )}

        <section
          id="sec-send"
          className="px-8 md:px-12 py-12 border-t border-[#E4DED4]"
        >
          <SectionHeading n={num(sendNo)} title="Send" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 mb-10">
            <TextField
              id="senderName"
              label="Your Name"
              placeholder="Person filling this form"
              value={state.senderName}
              onChange={(v) => update({ senderName: v })}
              error={errors.senderName}
              required
            />
            <TextField
              id="senderMobile"
              label="Your Mobile No."
              placeholder="10-digit mobile"
              type="tel"
              mono
              inputMode="tel"
              value={state.senderMobile}
              onChange={(v) => update({ senderMobile: v })}
              error={errors.senderMobile}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#FE5545] text-white px-8 py-5 t-action hover:bg-[#1A1A1A] hover:text-[#FAF7F2] transition-colors duration-300"
          >
            Review &amp; Send
          </button>

          {attempted && !showPanel && errorCount > 0 && (
            <p className="mt-4 t-body-sm text-[#FE5545]" role="alert">
              {errorCount === 1
                ? "1 field still needs to be filled. It is marked above."
                : `${errorCount} fields still need to be filled. They are marked above.`}
            </p>
          )}

          {showPanel && (
            <div id="send-panel" className="mt-10">
              <p className="t-meta text-[#6B6B6B] mb-4">
                Check the message, then send it.
              </p>
              <textarea
                readOnly
                value={previewText}
                aria-label="Message to be sent"
                spellCheck={false}
                className="w-full min-h-[280px] max-h-[480px] bg-white border border-[#E4DED4] text-[#1A1A1A] p-5 t-body-sm whitespace-pre-wrap resize-y focus:outline-none focus:border-[#FE5545]"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="md:col-span-2 flex items-center justify-center gap-3 bg-[#FE5545] text-white px-8 py-4 t-action hover:bg-[#1A1A1A] hover:text-[#FAF7F2] transition-colors duration-300"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="currentColor"
                    className="w-4 h-4"
                  >
                    <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.96 9.96 0 1 0 12.04 2Zm0 18.13a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.07.89.9-2.99-.2-.31a8.2 8.2 0 1 1 6.86 3.74Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.23-1.46-1.37-1.7-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43h-.48c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.06s.88 2.39 1 2.56c.12.16 1.74 2.66 4.22 3.73.59.25 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.16-.47-.29Z" />
                  </svg>
                  Send on WhatsApp
                </a>
                <a
                  href={mailHref}
                  className="flex items-center justify-center gap-3 border border-[#E4DED4] text-[#1A1A1A] px-8 py-4 t-action hover:border-[#FE5545] hover:text-[#FE5545] transition-colors duration-300"
                >
                  Send by Email
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center justify-center gap-3 border border-[#E4DED4] text-[#1A1A1A] px-8 py-4 t-action hover:border-[#FE5545] hover:text-[#FE5545] transition-colors duration-300"
                >
                  Copy Message
                </button>
              </div>
              <div className="mt-6 bg-white border-l-2 border-[#FE5545] p-5">
                {stamping ? (
                  <p className="t-body-sm text-[#1A1A1A]/80">
                    After sending, share a photo of the{" "}
                    <b className="text-[#1A1A1A] font-semibold">
                      7/12 or property card
                    </b>
                    , and the{" "}
                    <b className="text-[#1A1A1A] font-semibold">
                      draft or signed document
                    </b>{" "}
                    (and any earlier deed for the same deal), on the same
                    WhatsApp chat.
                  </p>
                ) : (
                  <p className="t-body-sm text-[#1A1A1A]/80">
                    After sending, share{" "}
                    <b className="text-[#1A1A1A] font-semibold">
                      photos of Aadhaar card and PAN card
                    </b>{" "}
                    of every seller, buyer and witness on the same WhatsApp
                    chat.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="mt-10">
            <button
              type="button"
              onClick={handleClear}
              className="t-action text-[#6B6B6B] underline underline-offset-4 hover:text-[#1A1A1A] transition-colors"
            >
              {clearArmed ? "Tap again to clear everything" : "Clear this form"}
            </button>
          </div>
        </section>
      </form>

      <Footer />

      {toastMsg && (
        <div className="fixed left-1/2 bottom-8 -translate-x-1/2 bg-[#1A1A1A] text-[#FAF7F2] px-5 py-2.5 t-meta z-[999]">
          {toastMsg}
        </div>
      )}
    </main>
  );
}
