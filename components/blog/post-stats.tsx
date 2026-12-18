"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Eye, Heart } from "lucide-react";

/**
 * View count and like button for a blog post.
 *
 * The page is static and edge-cached, so the numbers are fetched from
 * /api/post-stats after it loads. Several pieces of UI show them (hero,
 * sidebar, end of article); they share one store per slug, so the view is
 * counted once and a like shows everywhere at the same moment.
 *
 * A view is counted at most once per browser per day, and a like once per
 * browser; both are remembered in localStorage. If the API is unavailable
 * the numbers are simply left out.
 */

type Stats = { views: number; likes: number };
type State = { stats: Stats | null; liked: boolean; failed: boolean; busy: boolean };

const DAY = 24 * 60 * 60 * 1000;
const EMPTY: State = { stats: null, liked: false, failed: false, busy: false };

const stores = new Map<string, State>();
const listeners = new Map<string, Set<() => void>>();
const started = new Set<string>();

function get(slug: string): State {
  return stores.get(slug) ?? EMPTY;
}

function set(slug: string, patch: Partial<State>) {
  stores.set(slug, { ...get(slug), ...patch });
  listeners.get(slug)?.forEach((l) => l());
}

function subscribe(slug: string, listener: () => void) {
  let set = listeners.get(slug);
  if (!set) listeners.set(slug, (set = new Set()));
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}

/* localStorage can be missing or throw (private mode, blocked storage). */
function readKey(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeKey(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* the count still works, it just will not be remembered */
  }
}

async function call(slug: string, action: "read" | "view" | "like" | "unlike") {
  const res = await fetch("/api/post-stats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slug, action }),
  });
  // A rate-limited write still answers with the current counts.
  if (!res.ok && res.status !== 429) throw new Error(String(res.status));
  const data = (await res.json()) as Partial<Stats>;
  if (typeof data.views !== "number" || typeof data.likes !== "number") {
    throw new Error("bad response");
  }
  return { views: data.views, likes: data.likes };
}

function start(slug: string) {
  if (started.has(slug)) return;
  started.add(slug);

  const viewedKey = `post-stats:viewed:${slug}`;
  const liked = readKey(`post-stats:liked:${slug}`) === "1";
  const last = Number(readKey(viewedKey) || 0);
  const countView = !last || Date.now() - last > DAY;
  set(slug, { liked });

  call(slug, countView ? "view" : "read")
    .then((stats) => {
      if (countView) writeKey(viewedKey, String(Date.now()));
      set(slug, { stats });
    })
    .catch(() => set(slug, { failed: true }));
}

async function toggleLike(slug: string) {
  const s = get(slug);
  if (!s.stats || s.busy) return;
  const liking = !s.liked;
  const previous = s;
  // Optimistic: the heart responds at once, the server confirms the number.
  set(slug, {
    busy: true,
    liked: liking,
    stats: { ...s.stats, likes: Math.max(0, s.stats.likes + (liking ? 1 : -1)) },
  });
  writeKey(`post-stats:liked:${slug}`, liking ? "1" : null);
  try {
    const stats = await call(slug, liking ? "like" : "unlike");
    set(slug, { stats, busy: false });
  } catch {
    writeKey(`post-stats:liked:${slug}`, previous.liked ? "1" : null);
    set(slug, { stats: previous.stats, liked: previous.liked, busy: false });
  }
}

function usePostStats(slug: string): State {
  const state = useSyncExternalStore(
    (l) => subscribe(slug, l),
    () => get(slug),
    () => EMPTY,
  );
  useEffect(() => start(slug), [slug]);
  return state;
}

const fmt = new Intl.NumberFormat("en-IN");

function plural(n: number, one: string, many: string) {
  return `${fmt.format(n)} ${n === 1 ? one : many}`;
}

/** "1,234 views" as plain text, for the hero's meta line. Nothing on failure. */
export function PostViews({ slug, className = "" }: { slug: string; className?: string }) {
  const { stats, failed } = usePostStats(slug);
  if (failed) return null;
  return (
    <span className={className} aria-live="polite">
      {stats ? plural(stats.views, "view", "views") : " "}
    </span>
  );
}

/** Views and the like button together, for the sidebar. */
export function PostStatsPanel({ slug }: { slug: string }) {
  const { stats, failed } = usePostStats(slug);
  if (failed) return null;
  return (
    <div>
      <span className="t-eyebrow block mb-3">Readers</span>
      <p className="t-body-sm text-[#161513] flex items-center gap-2 mb-4 min-h-[1.5em]">
        <Eye className="h-4 w-4 text-[#161513]/40" aria-hidden="true" />
        {stats ? plural(stats.views, "view", "views") : null}
      </p>
      <LikeButton slug={slug} />
    </div>
  );
}

/** The heart. Shows the count; pressed state is remembered per browser. */
export function LikeButton({ slug, label }: { slug: string; label?: string }) {
  const { stats, liked, failed, busy } = usePostStats(slug);
  if (failed) return null;
  const likes = stats?.likes ?? 0;
  return (
    <button
      type="button"
      onClick={() => toggleLike(slug)}
      disabled={!stats || busy}
      aria-pressed={liked}
      aria-label={liked ? "Unlike this article" : "Like this article"}
      className={`t-action inline-flex items-center gap-2.5 border px-4 py-2.5 transition-colors duration-200 disabled:cursor-default ${
        liked
          ? "border-[#c43b27] bg-[#c43b27] text-white"
          : "border-[#161513]/20 text-[#161513] hover:border-[#c43b27] hover:text-[#c43b27]"
      }`}
    >
      <Heart
        className={`h-4 w-4 transition-transform duration-200 ${liked ? "scale-110" : ""}`}
        fill={liked ? "currentColor" : "none"}
        aria-hidden="true"
      />
      <span>{label ?? (liked ? "Liked" : "Like")}</span>
      <span className={liked ? "text-white/80" : "text-[#161513]/45"}>
        {stats ? fmt.format(likes) : "–"}
      </span>
    </button>
  );
}
