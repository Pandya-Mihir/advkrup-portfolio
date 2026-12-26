import { test } from "node:test";
import assert from "node:assert/strict";
import type { Book, DistrictData, NumberKind, Place, Rates, Row } from "../lib/jantri/types.ts";
import {
  chooseRow, gamtalOnlyPlaces, matchAll, notInNaBook, preselected, rankFor, rankKeys, ratesFor, rowsOf, sideHint,
} from "../lib/jantri/lookup.ts";

let nextId = 0;
const row = (book: Book, numbers: string, rates: Rates, extra: Partial<Row> = {}): Row => ({
  id: nextId++, book, taluka: "AMOD", area: "AMOD", tp: null, zone: "", kind: null,
  numbers, others: false, rates, category: "general", page: 1, ...extra,
});

// A town printed in the Nagarpalika book and in both rural books, as BHARUCH AMOD|AMOD is.
const npCs = row("np", "24, 25, 26", { openLand: 1000, agriIrrigated: 51 }, { kind: "city-survey", zone: "W/0/2/A", page: 3 });
const npSurvey = row("np", "25, 30", { openLand: 400 }, { kind: "survey", zone: "R/0/18", page: 10 });
const agri = row("agri", "20, 25", { agriIrrigated: 48 }, { page: 18 });
const na = row("na", "25, 27", { naResidential: 300 }, { page: 4 });
const town: DistrictData = { district: "BHARUCH", rows: [npCs, npSurvey, agri, na], gamtal: { "AMOD|AMOD": { residential: 150 } } };
const place = { taluka: "AMOD", area: "AMOD" };

// A village in the rural books only.
const vAgri = row("agri", "193/PO/1, 194", { agriIrrigated: 61 }, { taluka: "BARWALA", area: "SANGASAR", page: 54 });
const vNa = row("na", "194, 195", {}, { taluka: "BARWALA", area: "SANGASAR", category: "district-road", page: 22 });
const village: DistrictData = { district: "AHMEDABAD", rows: [vAgri, vNa], gamtal: {} };
const vPlace = { taluka: "BARWALA", area: "SANGASAR" };

const ids = (rows: Row[]) => rows.map((r) => r.id).sort((a, b) => a - b);
const run = (d: DistrictData, p: typeof place, number: string, kind: NumberKind, tp = false) =>
  preselected(matchAll(rowsOf(d, p, kind), number), sideHint(kind, tp));

test("a plain number printed on both sides preselects nothing and asks for the side", () => {
  const r = run(town, place, "25", null);
  assert.deepEqual(r.rows, []);
  assert.equal(r.pickSide, true);
  assert.equal(r.side, null);
});

test("a city survey number uses the urban row only", () => {
  const r = run(town, place, "25", "city-survey");
  assert.deepEqual(ids(r.rows), [npCs.id]);
  assert.equal(r.side, "urban");
  assert.equal(r.pickSide, false);
});

test("a T.P. scheme in the query points to the urban side", () => {
  assert.equal(sideHint(null, true), "urban");
  assert.equal(sideHint("fp"), "urban");
  assert.equal(sideHint("block"), null, "R25: survey and block numbers point to no side");
  assert.equal(sideHint("survey"), null);
  assert.equal(sideHint(null), null);
});

test("R25: a survey number printed in an np survey row and in the rural books asks for the side", () => {
  const rows = rowsOf(town, place, "survey");
  assert.deepEqual(ids(rows), ids([npSurvey, agri, na]), "np survey rows and the rural rows, not the city-survey row");
  const r = run(town, place, "25", "survey");
  assert.deepEqual(r.rows, []);
  assert.equal(r.pickSide, true);
  assert.equal(r.side, null);
});

test("R25: a survey number printed only in the rural books uses agri and NA", () => {
  const r = run(town, place, "27", "survey"); // NA has 27; np survey and agri do not
  assert.deepEqual(ids(r.rows), [na.id]);
  assert.equal(r.side, "rural");
});

test("R25: a survey number printed only in the np survey row uses that row", () => {
  const r = run(town, place, "30", "survey");
  assert.deepEqual(ids(r.rows), [npSurvey.id]);
  assert.equal(r.side, "urban");
});

test("R25: a city survey number with only the np city-survey row matching uses the urban side only", () => {
  const rows = rowsOf(town, place, "city-survey");
  assert.deepEqual(ids(rows), [npCs.id], "survey-kind and rural rows are left out");
  const r = run(town, place, "26", "city-survey");
  assert.deepEqual(ids(r.rows), [npCs.id]);
  assert.equal(r.pickSide, false);
});

test("the only side that prints the number wins without asking", () => {
  const r = run(town, place, "24", null); // np city survey only; rural books have no 24
  assert.deepEqual(ids(r.rows), [npCs.id]);
  assert.equal(r.pickSide, false);
});

test("a rural village keeps its agri and NA rows paired", () => {
  const r = run(village, vPlace, "194", null);
  assert.deepEqual(ids(r.rows), ids([vAgri, vNa]));
  const rates = ratesFor(village, vPlace, r.rows)!;
  assert.deepEqual(ids(rates.sources), ids([vAgri, vNa]));
  assert.equal(rates.rates.naResidential, 183, "para 18 from agri 122 (no NA rate printed)");
});

test("choosing an urban row clears the rural rows, and back", () => {
  assert.deepEqual(ids(chooseRow([agri, na], npCs)), [npCs.id]);
  assert.deepEqual(ids(chooseRow([npCs], agri)), [agri.id]);
  const other = row("agri", "25", { agriIrrigated: 70 });
  assert.deepEqual(ids(chooseRow([agri, na], other)), ids([na, other]), "agri replaces agri, NA stays");
});

test("switching to the rural side brings the partner book's matching row", () => {
  const matches = matchAll(rowsOf(town, place, null), "25");
  assert.deepEqual(ids(chooseRow([npCs], agri, matches)), ids([agri, na]), "NA row 25 joins the picked agri row");
  assert.deepEqual(ids(chooseRow([], na, matches)), ids([agri, na]));
  const lone = row("agri", "99", { agriIrrigated: 10 });
  assert.deepEqual(ids(chooseRow([agri, na], lone, matches)), ids([na, lone]), "already rural: only its own book changes");
});

test("the urban rate set is never blended with the rural books", () => {
  const rates = ratesFor(town, place, [npCs])!;
  assert.equal(rates.rates.agriIrrigated, 102, "np's own agri column × 2, not the agri book's 96");
  assert.deepEqual(ids(rates.sources), [npCs.id]);
  assert.equal(rates.rates.gamtalResidential, undefined);
  assert.equal(ratesFor(town, place, [agri, na])!.rates.gamtalResidential, 300);
});

test("the NA-book note applies only when the place prints the NA book and no NA row holds the number", () => {
  const rows = rowsOf(town, place, null);
  assert.equal(notInNaBook(rows, matchAll(rows, "20"), "20", [agri]), true, "agri prints 20, NA does not, rural in use");
  assert.equal(notInNaBook(rows, matchAll(rows, "20"), "20", []), true, "nothing chosen yet and only rural prints 20");
  assert.equal(notInNaBook(rows, matchAll(rows, "25"), "25", [agri, na]), false, "NA prints 25");
  assert.equal(notInNaBook(rows, [], "", []), false, "no number, no note");
  const gamtalOnly = [agri];
  assert.equal(notInNaBook(gamtalOnly, matchAll(gamtalOnly, "20"), "20", [agri]), false, "no NA book printed");
  const withOthers = [agri, row("na", "", { naResidential: 200 }, { others: true })];
  assert.equal(notInNaBook(withOthers, matchAll(withOthers, "20"), "20", [agri]), false, "an all-other-numbers row covers it");
});

test("the NA-book note needs the agri book to print the number (DHANERA no. 1)", () => {
  const rows = rowsOf(town, place, null);
  // 24: only the np city-survey row prints it; agri and NA do not.
  assert.equal(notInNaBook(rows, matchAll(rows, "24"), "24", []), false, "agri has no match");
  assert.equal(notInNaBook(rows, matchAll(rows, "24"), "24", [npCs]), false);
  const agriOthers = [row("agri", "", { agriIrrigated: 40 }, { others: true }), row("na", "5", { naResidential: 90 })];
  assert.equal(notInNaBook(agriOthers, matchAll(agriOthers, "7"), "7", []), false, "an agri all-other-numbers row is not printing it");
});

test("the NA-book note is not shown while the urban side is in use", () => {
  const both = [npCs, agri, na];
  // 20: agri prints it; the np city-survey row does not, but the user chose it.
  assert.equal(notInNaBook(both, matchAll(both, "20"), "20", [npCs]), false);
  // 26: np and agri both print it, NA does not; with nothing chosen the side is still open.
  const town2 = [npCs, row("agri", "26", { agriIrrigated: 30 }), na];
  assert.equal(notInNaBook(town2, matchAll(town2, "26"), "26", []), false, "nothing chosen, but urban prints it too");
});

// JAMNAGAR | JAMNAGAR RURAL | CHELA: a Corporation book with survey rows only, and an agri row, both printing 25.
const chelaCorp = row("corp", "20, 25", { openLand: 900 }, { taluka: "JAMNAGAR RURAL", area: "CHELA", kind: "survey", zone: "19/0/2", page: 154 });
const chelaAgri = row("agri", "25, 26", { agriIrrigated: 40 }, { taluka: "JAMNAGAR RURAL", area: "CHELA", page: 388 });
const chela: DistrictData = { district: "JAMNAGAR", rows: [chelaCorp, chelaAgri], gamtal: {} };
const chelaPlace = { taluka: "JAMNAGAR RURAL", area: "CHELA" };

test("a city survey query at a place with no city-survey rows does not let the urban hint decide (CHELA)", () => {
  assert.deepEqual(ids(rowsOf(chela, chelaPlace, "city-survey")), ids([chelaCorp, chelaAgri]), "no cs rows: every row kept");
  const r = run(chela, chelaPlace, "25", "city-survey");
  assert.deepEqual(r.rows, []);
  assert.equal(r.pickSide, true);
  const tp = preselected(matchAll(rowsOf(chela, chelaPlace, null), "25"), sideHint(null, true));
  assert.equal(tp.pickSide, true, "a T.P. hint without an urban cs/fp/plot match does not decide either");
});

test("gamtal-only places are the NA index entries with no rows", () => {
  const index: Place[] = [
    { district: "X", book: "agri", taluka: "T", area: "A", tp: null, first: 0, count: 3 },
    { district: "X", book: "na", taluka: "T", area: "A", tp: null, first: 0, count: 0 },
    { district: "X", book: "na", taluka: "T", area: "B", tp: null, first: 0, count: 2 },
  ];
  assert.deepEqual([...gamtalOnlyPlaces(index)], ["X|T|A"]);
});

// AHMEDABAD | AMC | AMBAWADI- FINAL T.P.S NO - 21, the two Corporation rows that both print F.P. 230 (2011 rates).
const amb = { taluka: "AMC", area: "AMBAWADI- FINAL T.P.S NO - 21", tp: 21, kind: "fp" as const, others: true, category: null };
const amb1 = row("corp", "57, 230, 231", {
  openLand: 35000, flat: 19250, office: 33500, shop: 57500, industrial: 30500, agriIrrigated: 20500, agriNonIrrigated: 19650,
}, { ...amb, zone: "21/1" });
const amb1b = row("corp", "229, 230, 231", {
  openLand: 32500, flat: 19500, office: 26500, shop: 50000, industrial: 28250, agriIrrigated: 23000, agriNonIrrigated: 19250,
}, { ...amb, zone: "21/1/B" });
const ambawadi: DistrictData = { district: "AHMEDABAD", rows: [amb1, amb1b], gamtal: {} };
const ambPlace = { taluka: amb.taluka, area: amb.area };

test("R32: rate keys each property type ranks rows by", () => {
  assert.deepEqual(rankKeys("flat"), ["flat"]);
  assert.deepEqual(rankKeys("shop"), ["shop"]);
  assert.deepEqual(rankKeys("bankhosp"), ["shop"]);
  assert.deepEqual(rankKeys("office"), ["office"]);
  for (const t of ["plot", "house", "agri2na"] as const) assert.deepEqual(rankKeys(t), ["openLand", "naResidential"], t);
  assert.deepEqual(rankKeys("ind"), ["industrial", "naIndustrial"]);
  assert.deepEqual(rankKeys("agri"), ["agriIrrigated"]);
  assert.deepEqual(rankKeys("agri", "nonirr"), ["agriNonIrrigated"]);
  assert.deepEqual(rankKeys("agri", "kharaba"), ["kharaba"]);
  assert.deepEqual(rankKeys("agri", "mineral"), ["mineral"]);
});

test("R32: AMBAWADI TPS 21 F.P. 230 ranks by the property type's own rate (GR para 22)", () => {
  const m = matchAll(rowsOf(ambawadi, ambPlace, "fp"), "230");
  const pick = (type: Parameters<typeof rankFor>[0], cls?: Parameters<typeof rankFor>[1]) =>
    ids(preselected(m, sideHint("fp"), rankFor(type, cls)).rows);
  assert.deepEqual(pick(null), [amb1.id], "no type yet: the highest rate of any column (shop 57,500)");
  assert.deepEqual(pick("flat"), [amb1b.id], "flat 19,500 beats flat 19,250");
  assert.deepEqual(pick("shop"), [amb1.id]);
  assert.deepEqual(pick("bankhosp"), [amb1.id]);
  assert.deepEqual(pick("office"), [amb1.id]);
  assert.deepEqual(pick("plot"), [amb1.id], "open land 35,000");
  assert.deepEqual(pick("ind"), [amb1.id]);
  assert.deepEqual(pick("agri"), [amb1b.id], "agri irrigated 23,000");
  assert.deepEqual(pick("agri", "nonirr"), [amb1.id], "agri non-irrigated 19,650");
});

test("R32: a row printing the type's rate outranks one that does not; the other key is the fallback", () => {
  const noFlat = row("corp", "5", { openLand: 90000, shop: 90000 }, { zone: "A" });
  const flat = row("corp", "5", { flat: 1000 }, { zone: "B" });
  const m = matchAll([noFlat, flat], "5");
  assert.deepEqual(ids(preselected(m, null, rankFor("flat")).rows), [flat.id]);
  // Per row, as value.ts reads it: open land if the row prints it, else NA residential.
  const na = row("na", "7", { naResidential: 500 }), open = row("na", "7", { openLand: 400, naResidential: 900 });
  assert.deepEqual(ids(preselected(matchAll([na, open], "7"), null, rankFor("plot")).rows), [na.id], "open land 400 on a row that prints it, not its NA 900");
  const na2 = row("na", "8", { naResidential: 500 }), na3 = row("na", "8", { naResidential: 600 });
  assert.deepEqual(ids(preselected(matchAll([na2, na3], "8"), null, rankFor("house")).rows), [na3.id], "else NA residential");
});

test("R32: the partner book's row on a switch to the rural side follows the type's rank", () => {
  const a = row("agri", "40", { agriIrrigated: 50, agriNonIrrigated: 90 });
  const b = row("agri", "40", { agriIrrigated: 80, agriNonIrrigated: 10 });
  const n = row("na", "40", { naResidential: 300 });
  const matches = matchAll([a, b, n], "40");
  assert.deepEqual(ids(chooseRow([], n, matches, rankFor("agri"))), ids([b, n]));
  assert.deepEqual(ids(chooseRow([], n, matches, rankFor("agri", "nonirr"))), ids([a, n]));
});
