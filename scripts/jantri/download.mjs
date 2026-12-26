#!/usr/bin/env node
/**
 * Downloads the official jantri (Annual Statement of Rates 2011) PDFs from
 * GARVI, the Government of Gujarat's registration portal.
 *
 * GARVI's "Jantry rate" page is an ASP.NET tree of district → area type;
 * clicking a node posts the form back and the server answers with a
 * redirect to that node's PDF. This replays those postbacks, one at a time
 * with a pause between requests, and saves each PDF with a manifest of
 * where it came from.
 *
 *   node scripts/jantri/download.mjs [--only AHMEDABAD,GANDHINAGAR]
 *
 * Output: reference/jantri/pdf/*.pdf and reference/jantri/manifest.json.
 * PDFs already on disk are skipped, so a stopped run can be resumed.
 */
import { mkdir, writeFile, readFile, stat } from "node:fs/promises";
import { join } from "node:path";

const BASE = "https://garvi.gujarat.gov.in/";
const PAGE = new URL("ViewJantri_New.aspx", BASE).href;
const OUT = "reference/jantri";
const PAUSE_MS = 4000;
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const only = (() => {
  const i = process.argv.indexOf("--only");
  return i === -1 ? null : new Set(process.argv[i + 1].split(","));
})();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cookies = new Map();
const keepCookies = (res) => {
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(";");
    const at = pair.indexOf("=");
    cookies.set(pair.slice(0, at), pair.slice(at + 1));
  }
};
const cookieHeader = () => [...cookies].map(([k, v]) => `${k}=${v}`).join("; ");
const hidden = (html, name) =>
  html.match(new RegExp(`id="${name}" value="([^"]*)"`))?.[1] ?? "";

async function getPage() {
  const res = await fetch(PAGE, { headers: { "User-Agent": UA, Cookie: cookieHeader() } });
  keepCookies(res);
  return res.text();
}

const fileName = (node) =>
  node.replace(/\\/g, "__").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/-+/g, "-") + ".pdf";

const html = await getPage();
const nodes = [
  ...new Set(
    [...html.matchAll(/TreeView1&#39;,&#39;s([^&]+)&#39;/g)].map((m) => m[1].replace(/\\\\/g, "\\"))
  ),
].filter((n) => n.includes("\\") && (!only || only.has(n.split("\\")[0])));
console.log(`${nodes.length} nodes`);

await mkdir(join(OUT, "pdf"), { recursive: true });
const manifestPath = join(OUT, "manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8").catch(() => "{}"));

for (const node of nodes) {
  const file = join(OUT, "pdf", fileName(node));
  if (manifest[node] && (await stat(file).catch(() => null))) continue;

  // A fresh page each time: the postback has to carry the current view state.
  const page = await getPage();
  const body = new URLSearchParams({
    __EVENTTARGET: "ctl00$MainContent$TreeView1",
    __EVENTARGUMENT: `s${node}`,
    __VIEWSTATE: hidden(page, "__VIEWSTATE"),
    __VIEWSTATEGENERATOR: hidden(page, "__VIEWSTATEGENERATOR"),
    __EVENTVALIDATION: hidden(page, "__EVENTVALIDATION"),
    ctl00_MainContent_TreeView1_ExpandState: hidden(page, "ctl00_MainContent_TreeView1_ExpandState"),
    ctl00_MainContent_TreeView1_SelectedNode: hidden(page, "ctl00_MainContent_TreeView1_SelectedNode"),
    ctl00_MainContent_TreeView1_PopulateLog: "",
  });
  await sleep(PAUSE_MS);
  const post = await fetch(PAGE, {
    method: "POST",
    redirect: "manual",
    headers: {
      "User-Agent": UA,
      Cookie: cookieHeader(),
      "Content-Type": "application/x-www-form-urlencoded",
      Referer: PAGE,
    },
    body,
  });
  keepCookies(post);
  const location = post.headers.get("location");
  if (!location || !/\.pdf$/i.test(location)) {
    console.log(`✗ ${node}: HTTP ${post.status}, no PDF redirect`);
    continue;
  }
  const pdfUrl = new URL(location, PAGE).href;
  await sleep(PAUSE_MS);
  const pdf = await fetch(pdfUrl, { headers: { "User-Agent": UA, Cookie: cookieHeader() } });
  const bytes = Buffer.from(await pdf.arrayBuffer());
  if (!pdf.ok || bytes.subarray(0, 4).toString() !== "%PDF") {
    console.log(`✗ ${node}: ${pdfUrl} HTTP ${pdf.status}, not a PDF`);
    continue;
  }
  await writeFile(file, bytes);
  manifest[node] = {
    url: pdfUrl,
    file: fileName(node),
    bytes: bytes.length,
    lastModified: pdf.headers.get("last-modified"),
    downloaded: new Date().toISOString(),
  };
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`✓ ${node} → ${pdfUrl} (${(bytes.length / 1e6).toFixed(1)} MB)`);
}
