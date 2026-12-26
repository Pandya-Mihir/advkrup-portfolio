import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { loadIndex, loadDistrict, resetLoadCache } from "../lib/jantri/load.ts";

const realFetch = globalThis.fetch;
const INDEX = { v: 1, places: [["AHMEDABAD", 0, "DASKROI", "AMBLI", null, 3]] };
const district = (name: string) => ({ v: 1, district: name, rows: [] });

let calls: string[] = [];
type Reply = { status?: number; body?: unknown; throws?: boolean; badJson?: boolean };
function stub(reply: (url: string) => Reply) {
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    calls.push(url);
    const r = reply(url);
    if (r.throws) throw new TypeError("Failed to fetch");
    const status = r.status ?? 200;
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => {
        if (r.badJson) throw new SyntaxError("Unexpected token < in JSON");
        return r.body;
      },
    } as Response;
  }) as typeof fetch;
}

beforeEach(() => {
  calls = [];
  resetLoadCache();
});
after(() => {
  globalThis.fetch = realFetch;
});

test("loadIndex fetches /jantri/index.json and decodes it", async () => {
  stub(() => ({ body: INDEX }));
  const places = await loadIndex();
  assert.deepEqual(calls, ["/jantri/index.json"]);
  assert.equal(places.length, 1);
  assert.equal(places[0].area, "AMBLI");
  assert.equal(places[0].book, "corp");
});

test("loadDistrict fetches the district file, name URL-encoded, and decodes it", async () => {
  stub((url) => ({ body: district(decodeURIComponent(url.slice("/jantri/d/".length, -".json".length))) }));
  const d = await loadDistrict("AHMEDABAD");
  assert.equal(d.district, "AHMEDABAD");
  assert.deepEqual(d.rows, []);
  await loadDistrict("PANCH MAHALS");
  assert.deepEqual(calls, ["/jantri/d/AHMEDABAD.json", "/jantri/d/PANCH%20MAHALS.json"]);
});

test("one request per file, even with concurrent callers", async () => {
  stub((url) => (url.endsWith("index.json") ? { body: INDEX } : { body: district("SURAT") }));
  const [a, b] = await Promise.all([loadIndex(), loadIndex()]);
  assert.equal(a, b);
  await loadIndex();
  const [c, d] = await Promise.all([loadDistrict("SURAT"), loadDistrict("SURAT")]);
  assert.equal(c, d);
  await loadDistrict("SURAT");
  assert.deepEqual(calls, ["/jantri/index.json", "/jantri/d/SURAT.json"]);
});

test("an HTTP error rejects with an Error naming the file", async () => {
  stub(() => ({ status: 404 }));
  await assert.rejects(loadDistrict("SURAT"), (e: unknown) => {
    assert.ok(e instanceof Error);
    assert.match(e.message, /\/jantri\/d\/SURAT\.json/);
    assert.match(e.message, /404/);
    return true;
  });
  await assert.rejects(loadIndex(), /\/jantri\/index\.json/);
});

test("a network failure, bad JSON or a bad format rejects naming the file", async () => {
  stub(() => ({ throws: true }));
  await assert.rejects(loadIndex(), /\/jantri\/index\.json/);
  stub(() => ({ badJson: true }));
  await assert.rejects(loadIndex(), /\/jantri\/index\.json/);
  stub(() => ({ body: { v: 2 } }));
  await assert.rejects(loadIndex(), /\/jantri\/index\.json/);
  stub(() => ({ body: { v: 1, rows: [] } }));
  await assert.rejects(loadDistrict("SURAT"), /\/jantri\/d\/SURAT\.json/);
});

test("a failed load is dropped from the cache, so retry fetches again", async () => {
  let fail = true;
  stub(() => (fail ? { status: 500 } : { body: INDEX }));
  await assert.rejects(loadIndex());
  fail = false;
  const places = await loadIndex();
  assert.equal(places.length, 1);
  await loadIndex();
  assert.equal(calls.length, 2);
});

test("concurrent callers of a failing load share the one rejection", async () => {
  stub(() => ({ status: 503 }));
  const results = await Promise.allSettled([loadDistrict("TAPI"), loadDistrict("TAPI")]);
  assert.deepEqual(results.map((r) => r.status), ["rejected", "rejected"]);
  assert.equal(calls.length, 1);
});
