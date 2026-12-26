// Decoders for the compact files scripts/jantri/build.mjs writes to
// public/jantri/: index.json (every place) and d/<DISTRICT>.json (its rows).
// Rows are arrays, not objects, to keep the files small; a row's id is its
// array index.

import type { Book, Category, DistrictData, NumberKind, Place, Rates, Row } from "./types.ts";

export const BOOKS: Book[] = ["corp", "np", "agri", "na"];

export function decodeIndex(json: unknown): Place[] {
  const j = json as { v?: number; places?: unknown[][] };
  if (!j || j.v !== 1 || !Array.isArray(j.places)) throw new Error("jantri index: bad format");
  // The index stores counts only: places are in row order within a district,
  // so a place starts where the previous place in its district ended.
  const next = new Map<string, number>();
  return j.places.map((p) => {
    const district = p[0] as string;
    const first = next.get(district) ?? 0;
    const count = p[5] as number;
    next.set(district, first + count);
    return {
      district,
      book: BOOKS[p[1] as number],
      taluka: p[2] as string,
      area: p[3] as string,
      tp: p[4] as number | null,
      first,
      count,
    };
  });
}

export function decodeDistrict(json: unknown): DistrictData {
  const j = json as { v?: number; district?: string; rows?: unknown[][]; gamtal?: DistrictData["gamtal"] };
  if (!j || j.v !== 1 || !Array.isArray(j.rows) || typeof j.district !== "string") {
    throw new Error("jantri district: bad format");
  }
  const rows: Row[] = j.rows.map((r, id) => ({
    id,
    book: BOOKS[r[0] as number],
    taluka: r[1] as string,
    area: r[2] as string,
    tp: r[3] as number | null,
    zone: r[4] as string,
    kind: r[5] as NumberKind,
    numbers: r[6] as string,
    others: r[7] === 1,
    rates: r[8] as Rates,
    category: r[9] as Category,
    page: r[10] as number,
  }));
  return { district: j.district, rows, gamtal: j.gamtal ?? {} };
}
