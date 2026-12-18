import { createClient } from "@sanity/client";
import { NextResponse } from "next/server";

/**
 * View and like counts for blog posts.
 *
 * Blog pages are static and cached at Cloudflare, so the counts cannot be
 * rendered into the HTML; the page asks for them here after it loads.
 * Everything is a POST so no edge cache can ever serve a stale count:
 *
 *   { slug, action: "read" }    → current counts
 *   { slug, action: "view" }    → +1 view (the page sends this at most once
 *                                  per browser per day)
 *   { slug, action: "like" }    → +1 like
 *   { slug, action: "unlike" }  → −1 like (never below zero)
 *
 * Responds { views, likes }. Counts live in a `postStats-<slug>` document,
 * created on first use. No IP address or other visitor data is stored.
 */

type Action = "read" | "view" | "like" | "unlike";
type Counts = { views: number; likes: number };

const ACTIONS: readonly Action[] = ["read", "view", "like", "unlike"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const NO_STORE = { "Cache-Control": "private, no-store" };

const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  apiVersion: "2024-01-01",
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
});

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/* ── Which slugs are real posts (so nobody can mint counters at will) ── */

const POST_ID_TTL = 10 * 60 * 1000;
const postIds = new Map<string, { id: string | null; at: number }>();

async function postIdFor(slug: string): Promise<string | null> {
  const hit = postIds.get(slug);
  if (hit && Date.now() - hit.at < POST_ID_TTL) return hit.id;
  const id = await sanity.fetch<string | null>(
    `*[_type == "blogPost" && slug.current == $slug && !(_id in path("drafts.**"))][0]._id`,
    { slug },
  );
  postIds.set(slug, { id: id ?? null, at: Date.now() });
  return id ?? null;
}

/* ── A light per-address limit on writes ─────────────────────────────── */
// In memory: the site runs as one container, and this only has to stop a
// script from running the numbers up, not survive a restart.

const WINDOW = 10 * 60 * 1000;
const MAX_WRITES = 20;
const writes = new Map<string, { n: number; reset: number }>();

function allowWrite(ip: string): boolean {
  const now = Date.now();
  if (writes.size > 5000) {
    for (const [k, v] of writes) if (v.reset < now) writes.delete(k);
  }
  const entry = writes.get(ip);
  if (!entry || entry.reset < now) {
    writes.set(ip, { n: 1, reset: now + WINDOW });
    return true;
  }
  entry.n += 1;
  return entry.n <= MAX_WRITES;
}

function clientIp(req: Request): string {
  return (
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

function counts(doc: unknown): Counts {
  const d = (doc ?? {}) as { views?: unknown; likes?: unknown };
  const n = (v: unknown) => (typeof v === "number" && v > 0 ? Math.floor(v) : 0);
  return { views: n(d.views), likes: n(d.likes) };
}

export async function POST(req: Request) {
  let body: { slug?: unknown; action?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "The request was not valid JSON." }, 400);
  }

  const slug = typeof body.slug === "string" ? body.slug : "";
  const action = body.action as Action;
  if (!SLUG.test(slug) || slug.length > 120 || !ACTIONS.includes(action)) {
    return json({ error: "Unknown post or action." }, 400);
  }

  // Without the token nothing can be read or written; the page then simply
  // leaves the counts out.
  if (!process.env.SANITY_WRITE_TOKEN) {
    return json({ error: "Stats are not configured." }, 503);
  }

  try {
    const postId = await postIdFor(slug);
    if (!postId) return json({ error: "Unknown post or action." }, 404);

    const _id = `postStats-${slug}`;

    if (action === "read") {
      const doc = await sanity.getDocument(_id);
      return json(counts(doc));
    }

    if (!allowWrite(clientIp(req))) {
      const doc = await sanity.getDocument(_id);
      return json(counts(doc), 429);
    }

    const tx = sanity.transaction().createIfNotExists({
      _id,
      _type: "postStats",
      post: { _type: "reference", _ref: postId, _weak: true },
      slug,
      views: 0,
      likes: 0,
    });

    if (action === "view") {
      tx.patch(_id, (p) => p.setIfMissing({ views: 0 }).inc({ views: 1 }));
    } else if (action === "like") {
      tx.patch(_id, (p) => p.setIfMissing({ likes: 0 }).inc({ likes: 1 }));
    } else {
      // Only take a like back when there is one to take.
      const doc = await sanity.getDocument(_id);
      if (counts(doc).likes === 0) return json(counts(doc));
      tx.patch(_id, (p) => p.dec({ likes: 1 }));
    }

    const result = await tx.commit({ returnDocuments: true });
    const doc = result.find((d) => d._id === _id);
    return json(counts(doc));
  } catch (error) {
    console.error("[post-stats] Sanity request failed:", error);
    return json({ error: "Stats are unavailable right now." }, 502);
  }
}
