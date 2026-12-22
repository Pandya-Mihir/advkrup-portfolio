import type { MetadataRoute } from "next";
import { CONTENT_UPDATED, SITE_URL, abs } from "@/lib/seo/site";
import { LOCAL_PAGES } from "@/lib/seo/locations";
import { getAllPosts } from "@/lib/sanity/queries";
import { DHOLERA_PATH, DHOLERA_SCHEMES, DHOLERA_UPDATED, schemePath } from "@/lib/seo/dholera";
import { DHOLERA_VILLAGES, VILLAGES_PATH, VILLAGES_UPDATED, villagePath } from "@/lib/seo/dholera-villages";
import { ACT_PATH, DHOLERA_DOCS, DOCS_PATH, DOCS_UPDATED, DP_PATH, GDCR_PATH } from "@/lib/seo/dholera-docs";

/** Re-generate daily so new blog posts appear without a redeploy. */
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // The real date the page copy last changed, not "now": a lastmod that moves
  // on every request teaches crawlers to ignore it. Blog posts use their own
  // Sanity timestamps below.
  const now = new Date(CONTENT_UPDATED);

  const core: MetadataRoute.Sitemap = [
    // SITE_URL, not abs("/"): Next.js normalises the home canonical to have
    // no trailing slash, and the sitemap must list the same string.
    { url: SITE_URL, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: abs("/services"), lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: abs("/contact"), lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    // The hub for every local landing page (it was the homepage's last panel).
    { url: abs("/areas"), lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: abs("/blog"), lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    // The Dholera TP scheme maps — the master page and one page per scheme
    // — listed with their map images so those can surface in Google Images
    // for "dholera map" searches.
    {
      url: abs(DHOLERA_PATH),
      lastModified: new Date(DHOLERA_UPDATED),
      changeFrequency: "monthly",
      priority: 0.85,
      images: DHOLERA_SCHEMES.map((s) => abs(s.preview.src)),
    },
    // Each scheme page with its combined plan and its separate OP and FP
    // plans, all of which it shows.
    ...DHOLERA_SCHEMES.map((s) => ({
      url: abs(schemePath(s)),
      lastModified: new Date(DHOLERA_UPDATED),
      changeFrequency: "monthly" as const,
      priority: 0.8,
      images: [s.preview.src, ...(s.plans ?? []).map((p) => p.map.preview.src)].map(abs),
    })),
    // The Dholera village survey maps — the master page and one per village.
    {
      url: abs(VILLAGES_PATH),
      lastModified: new Date(VILLAGES_UPDATED),
      changeFrequency: "monthly",
      priority: 0.8,
      images: DHOLERA_VILLAGES.map((v) => abs(v.image.preview.src)),
    },
    ...DHOLERA_VILLAGES.map((v) => ({
      url: abs(villagePath(v)),
      lastModified: new Date(VILLAGES_UPDATED),
      changeFrequency: "monthly" as const,
      priority: 0.7,
      images: [abs(v.image.preview.src)],
    })),
    // The Dholera SIR documents library and its key documents.
    ...[DOCS_PATH, DP_PATH, GDCR_PATH, ACT_PATH].map((path) => ({
      url: abs(path),
      lastModified: new Date(DOCS_UPDATED),
      changeFrequency: "monthly" as const,
      priority: path === DP_PATH ? 0.8 : 0.7,
      ...(path === DP_PATH ? { images: [abs("/maps/dholera/dholera-development-plan-land-use-map.webp")] } : {}),
    })),
    // The documents and plans themselves: Google indexes PDFs, and searches
    // like "dholera gdcr pdf" or "dholera tp 4 notification" want the file.
    ...[
      ...DHOLERA_DOCS.map((d) => d.file),
      ...DHOLERA_SCHEMES.flatMap((s) => [s.pdf, ...(s.plans ?? []).map((p) => p.pdf)]),
    ]
      .filter((file, i, all) => all.indexOf(file) === i)
      .map((file) => ({
        url: abs(file),
        lastModified: new Date(DOCS_UPDATED),
        changeFrequency: "yearly" as const,
        priority: 0.5,
      })),
  ];

  // Local landing pages. Area pages outrank service pages on priority only
  // because they are the ones the "near me" queries land on.
  const local: MetadataRoute.Sitemap = LOCAL_PAGES.map((page) => ({
    url: abs(`/${page.slug}`),
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: page.kind === "area" ? 0.85 : 0.8,
  }));

  // A Sanity outage must not fail the build or empty the sitemap.
  let posts: MetadataRoute.Sitemap = [];
  try {
    const all = await getAllPosts();
    posts = all.map((post) => ({
      url: abs(`/blog/${post.slug}`),
      lastModified: post._updatedAt ? new Date(post._updatedAt) : new Date(post.publishedAt),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    }));
  } catch (error) {
    console.error("[sitemap] could not load blog posts from Sanity:", error);
  }

  return [...core, ...local, ...posts];
}
