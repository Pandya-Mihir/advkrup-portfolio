import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { HeroReveal, FadeUp, DrawLine } from "@/components/ui/animations";
import { WordReveal } from "@/components/ui/parallax";
import { TpMapPlans } from "@/components/ui/tp-map-plans";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqSection } from "@/components/seo/faq-section";
import {
  breadcrumbSchema,
  faqSchema,
  graph,
  imageObjectSchema,
  webPageSchema,
} from "@/lib/seo/schema";
import { PRACTICE, abs } from "@/lib/seo/site";
import {
  DHOLERA_PATH,
  DHOLERA_SCHEMES,
  DHOLERA_UPDATED,
  getScheme,
  schemePath,
  zoomMapOf,
} from "@/lib/seo/dholera";
import { DholeraDisclaimer, DHOLERA_CREDIT } from "../disclaimer";
import { VILLAGES_PATH, neighbourSlug } from "@/lib/seo/dholera-villages";

/**
 * One page per hosted Dholera TP scheme — `/dholera-tp-scheme-map/tps-N`.
 *
 * Each owns its scheme's queries ("dholera tp 2 map", "ambli tp map") with
 * its own title, villages and areas, sanction detail, what its plan shows
 * and its own FAQs. The explainers every scheme shares (reading the map,
 * OP vs FP, before you buy) live once on the master page and are linked
 * from here rather than repeated.
 *
 * `dynamicParams = false`: only hosted schemes exist; /tps-4 and anything
 * else 404.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return DHOLERA_SCHEMES.map((s) => ({ scheme: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ scheme: string }>;
}): Promise<Metadata> {
  const { scheme: slug } = await params;
  const s = getScheme(slug);
  if (!s) return {};
  const path = schemePath(s);
  // Written out in full: a page's openGraph and twitter REPLACE the
  // layout's in this Next version (see app/areas/page.tsx).
  return {
    title: { absolute: s.title },
    description: s.description,
    keywords: s.keywords,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: PRACTICE.name,
      locale: "en_IN",
      title: s.title,
      description: s.description,
      images: [{ url: s.share, width: 1200, height: 630, alt: s.alt }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@SavjaniKrupal",
      creator: "@SavjaniKrupal",
      title: s.title,
      description: s.description,
      images: [s.share],
    },
  };
}

const EXPLAINERS = [
  { href: `${DHOLERA_PATH}#villages`, label: "Find your village across all schemes" },
  { href: `${DHOLERA_PATH}#legend-title`, label: "Reading a Dholera TP scheme map" },
  { href: `${DHOLERA_PATH}#opfp-title`, label: "Original plot vs final plot" },
  { href: `${DHOLERA_PATH}#buy-title`, label: "Before you buy a plot in Dholera" },
];

function list(names: string[]): string {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export default async function SchemePage({ params }: { params: Promise<{ scheme: string }> }) {
  const { scheme: slug } = await params;
  const s = getScheme(slug);
  if (!s) notFound();

  const path = schemePath(s);
  const others = DHOLERA_SCHEMES.filter((x) => x.slug !== s.slug);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Dholera TP Scheme Maps", path: DHOLERA_PATH },
    { name: `TP Scheme ${s.number}`, path },
  ];

  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <JsonLd
        id={`schema-dholera-${s.slug}`}
        data={graph(
          webPageSchema({
            path,
            name: s.h1,
            description: s.description,
            primaryImage: abs(s.preview.src),
            dateModified: DHOLERA_UPDATED,
          }),
          breadcrumbSchema(trail),
          faqSchema(s.faqs, path),
          imageObjectSchema({
            path,
            id: "map",
            contentUrl: s.preview.src,
            name: `${s.name} — OP/FP map`,
            caption: s.caption,
            width: s.preview.width,
            height: s.preview.height,
            creditText: DHOLERA_CREDIT,
          })
        )}
      />

      <Navbar />

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="relative flex items-center overflow-hidden px-8 pb-16 pt-40 md:px-12">
        <div className="relative z-10 w-full max-w-6xl">
          <HeroReveal>
            <nav aria-label="Breadcrumb" className="mb-8">
              <ol className="t-meta flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="transition-colors hover:text-[#fe5545]">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={DHOLERA_PATH} className="transition-colors hover:text-[#fe5545]">
                    Dholera TP Scheme Maps
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-[#fe5545]">TP Scheme {s.number}</li>
              </ol>
            </nav>
          </HeroReveal>

          <HeroReveal delay={0.05}>
            <div className="mb-8 flex items-center gap-4">
              <span className="h-px w-6 bg-[#fe5545]" />
              <span className="t-eyebrow">Dholera SIR · Draft TP Scheme {s.number}</span>
            </div>
          </HeroReveal>

          <h1 className="mb-10">
            <span className="t-display block">
              <WordReveal text={`TP Scheme ${s.number},`} delay={0.1} />
              <br />
              <WordReveal text="Dholera." delay={0.3} />
            </span>
            <span className="t-hero-sub measure-wide mt-7 block">{s.h1}</span>
          </h1>

          <FadeUp delay={0.5}>
            <p className="t-lede measure">
              DSIRDA&rsquo;s original plot and final plot plan for Draft TP
              Scheme {s.number}, covering parts of{" "}
              {list(s.villages.map((v) => v.name))}
              {s.totalAreaSqKm !== undefined && <> — {s.totalAreaSqKm} sq km in all</>}. The
              draft was sanctioned on {s.sanctioned}. Zoom in to read the survey,
              original plot and final plot numbers.
            </p>
          </FadeUp>
        </div>
      </section>

      {/* ── The map ────────────────────────────────────────────── */}
      <section
        aria-labelledby="map-title"
        className="border-t border-[#cdc6b9]/40 bg-[#eeebe5] px-6 py-16 md:px-12 md:py-24"
      >
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="t-eyebrow mb-3">{s.plan}</p>
            <h2 id="map-title" className="t-section">
              {s.name} map
            </h2>
          </div>
          <p className="t-meta inline-flex w-fit items-center gap-2 border border-[#fe5545] px-3 py-2 text-[#fe5545]">
            {s.status}
          </p>
        </div>

        <p className="t-body-sm measure-wide mb-6 text-[#161513]/75">{s.statusDetail}</p>

        <TpMapPlans map={zoomMapOf(s)} plans={s.plans ?? []} priority />

        <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-baseline md:gap-10">
          <p className="t-body-sm text-[#161513]/75">{s.caption}</p>
          <a
            href={s.pdf}
            download
            className="t-action text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
          >
            Download the PDF (DSIRDA) →
          </a>
          <a
            href={s.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="t-action text-[#161513]/60 transition-colors duration-200 hover:text-[#fe5545]"
          >
            View on dholera.gujarat.gov.in →
          </a>
        </div>
      </section>

      {/* ── Villages ───────────────────────────────────────────── */}
      <section aria-labelledby="villages-title" className="px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="villages-title" className="t-section mb-4">
            Villages in TP Scheme {s.number}
          </h2>
          <DrawLine className="mb-12 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <table className="t-body w-full max-w-3xl border-collapse text-left">
          <thead>
            <tr className="t-meta border-b border-[#cdc6b9]">
              <th scope="col" className="py-3 pr-6 font-normal">Village (part)</th>
              {s.totalAreaSqKm !== undefined && (
                <>
                  <th scope="col" className="py-3 pr-6 text-right font-normal">Area (sq km)</th>
                  <th scope="col" className="py-3 text-right font-normal">Share of scheme</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {s.villages.map((v) => (
              <tr key={v.name} className="border-b border-[#cdc6b9]/60">
                <th scope="row" className="py-3 pr-6 font-normal">
                  {neighbourSlug(v.name) ? (
                    <Link
                      href={`${VILLAGES_PATH}/${neighbourSlug(v.name)}`}
                      className="border-b border-[#fe5545]/50 transition-colors duration-200 hover:text-[#fe5545]"
                    >
                      {v.name}
                    </Link>
                  ) : (
                    v.name
                  )}
                </th>
                {s.totalAreaSqKm !== undefined && (
                  <>
                    <td className="py-3 pr-6 text-right tabular-nums">{v.areaSqKm?.toFixed(2)}</td>
                    <td className="py-3 text-right tabular-nums text-[#161513]/65">
                      {v.areaSqKm !== undefined ? `${((v.areaSqKm / s.totalAreaSqKm) * 100).toFixed(1)}%` : ""}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
          {s.totalAreaSqKm !== undefined && (
            <tfoot>
              <tr className="t-card">
                <th scope="row" className="py-3 pr-6 font-normal">Total</th>
                <td className="py-3 pr-6 text-right tabular-nums">{s.totalAreaSqKm.toFixed(2)}</td>
                <td className="py-3 text-right tabular-nums">100%</td>
              </tr>
            </tfoot>
          )}
        </table>
        {s.subSchemes.length > 0 && (
          <p className="t-body mt-8">
            Sub-schemes: {s.subSchemes.join(" · ")}
          </p>
        )}
      </section>

      {/* ── What the plan shows ────────────────────────────────── */}
      <section aria-labelledby="shows-title" className="bg-[#eeebe5] px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="shows-title" className="t-section mb-4">
            What the TP Scheme {s.number} plan shows
          </h2>
          <DrawLine className="mb-12 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
          <ul className="space-y-4">
            {s.legendNotes.map((note) => (
              <li key={note} className="t-body border-l-2 border-[#fe5545] pl-4">
                {note}
              </li>
            ))}
          </ul>
          <div>
            <p className="t-eyebrow mb-4">Guides for every scheme</p>
            <ul className="space-y-3">
              {EXPLAINERS.map((e) => (
                <li key={e.href}>
                  <Link
                    href={e.href}
                    className="t-action text-[#161513] transition-colors duration-200 hover:text-[#fe5545]"
                  >
                    {e.label} →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <FaqSection
        faqs={s.faqs}
        eyebrow={`Dholera TP Scheme ${s.number}`}
        title={`TP Scheme ${s.number} — common questions`}
        className="border-t border-[#cdc6b9]/40"
      />

      {/* ── Other schemes ──────────────────────────────────────── */}
      <section aria-labelledby="others-title" className="border-t border-[#cdc6b9]/40 px-8 py-16 md:px-12 md:py-20">
        <h2 id="others-title" className="t-section mb-10">
          Other Dholera TP scheme maps
        </h2>
        <ul className="grid grid-cols-1 border-t border-[#cdc6b9]/60 md:grid-cols-3 md:gap-x-10">
          {others.map((o) => (
            <li key={o.slug} className="border-b border-[#cdc6b9]/60">
              <Link href={schemePath(o)} className="group flex items-baseline justify-between gap-6 py-5">
                <span>
                  <span className="t-card block transition-colors duration-200 group-hover:text-[#fe5545]">
                    Dholera TP Scheme {o.number} map
                  </span>
                  <span className="t-body-sm mt-1 block text-[#161513]/60">
                    {o.villages.map((v) => v.name).join(", ")}
                  </span>
                </span>
                <span aria-hidden="true" className="text-[#fe5545]">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={DHOLERA_PATH}
          className="t-action mt-10 inline-block border-b border-[#161513]/40 pb-1 transition-colors duration-300 hover:border-[#fe5545] hover:text-[#fe5545]"
        >
          All Dholera TP scheme maps →
        </Link>
      </section>

      {/* ── Close ──────────────────────────────────────────────── */}
      <section className="border-t border-[#cdc6b9]/40 bg-[#ece2cf] px-6 py-20 md:px-12 md:py-24">
        <FadeUp>
          <div className="grid grid-cols-1 items-end gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <p className="t-eyebrow mb-4">Buying in TP Scheme {s.number}?</p>
              <h2 className="t-section measure">
                Get the plot checked against the TP scheme and the revenue
                record before you pay.
              </h2>
            </div>
            <div className="flex flex-col gap-6">
              <Link
                href="/contact"
                className="t-action block w-full bg-[#fe5545] py-6 text-center text-white transition-colors duration-200 hover:bg-[#161513] hover:text-[#f6f4f0]"
              >
                Initiate Consultation
              </Link>
              <a
                href={`tel:${PRACTICE.telephone}`}
                className="t-action text-center text-[#161513]/70 transition-colors duration-200 hover:text-[#161513] md:text-left"
              >
                Or call {PRACTICE.telephoneDisplay}
              </a>
            </div>
          </div>
        </FadeUp>
      </section>

      <DholeraDisclaimer schemes={[s]} />

      <Footer />
    </main>
  );
}
