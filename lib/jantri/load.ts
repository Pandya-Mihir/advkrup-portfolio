// Loads the jantri data files from public/jantri/ in the browser: the place
// index once, and each district's rate rows on first use. One request per
// file, shared by every caller; a failed load is dropped from the cache so
// the page's Retry fetches it again. Every error names the file.

import { decodeDistrict, decodeIndex } from "./data.ts";
import type { DistrictData, Place } from "./types.ts";

const cache = new Map<string, Promise<unknown>>();

async function fetchFile<T>(file: string, decode: (json: unknown) => T): Promise<T> {
  let res: Response;
  try {
    res = await fetch(file);
  } catch (e) {
    throw new Error(`Could not load ${file}: ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!res.ok) throw new Error(`Could not load ${file}: HTTP ${res.status}`);
  try {
    return decode(await res.json());
  } catch (e) {
    throw new Error(`Could not read ${file}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

function cached<T>(file: string, decode: (json: unknown) => T): Promise<T> {
  const hit = cache.get(file);
  if (hit) return hit as Promise<T>;
  const p = fetchFile(file, decode).catch((e: unknown) => {
    cache.delete(file);
    throw e;
  });
  cache.set(file, p);
  return p;
}

export function loadIndex(): Promise<Place[]> {
  return cached("/jantri/index.json", decodeIndex);
}

export function loadDistrict(district: string): Promise<DistrictData> {
  return cached(`/jantri/d/${encodeURIComponent(district)}.json`, decodeDistrict);
}

// For tests: forget every loaded file.
export function resetLoadCache(): void {
  cache.clear();
}
