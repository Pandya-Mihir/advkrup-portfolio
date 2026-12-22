import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { HeroReveal, FadeUp, DrawLine } from "@/components/ui/animations";
import { WordReveal } from "@/components/ui/parallax";
import { TpMapViewer } from "@/components/ui/tp-map-viewer";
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
import { schemePath } from "@/lib/seo/dholera";
import {
  DHOLERA_VILLAGES,
  VILLAGES_PATH,
  VILLAGES_UPDATED,
  getVillage,
  neighbourSlug,
  villageDescription,
  villageFaqs,
  villageKeywords,
  villageLabel,
  villagePath,
  villageSchemes,
  villageTitle,
} from "@/lib/seo/dholera-villages";
import { SurveyToFinalPlot, VILLAGES_CREDIT, VillagesDisclaimer } from "../shared";
import { DOCS_PATH, SIR_VILLAGE_AREAS } from "@/lib/seo/dholera-docs";

/**
 * One page per Dholera village map — `/dholera-village-maps/<slug>`.
 *
 * Each owns its village's queries ("ambli village map", "kadipur survey
 * number map") with the Government of Gujarat survey-number map, the TP
 * schemes that cover the village, the villages around it and its own FAQs.
 * `dynamicParams = false`: only the 16 villages exist; anything else 404s.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return DHOLERA_VILLAGES.map((v) => ({ village: v.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ village: string }>;
}): Promise<Metadata> {
  const { village: slug } = await params;
  const v = getVillage(slug);
  if (!v) return {};
  const path = villagePath(v);
  const title = villageTitle(v);
  const description = villageDescription(v);
  // Written out in full: a page's openGraph and twitter REPLACE the
  // layout's in this Next version (see app/areas/page.tsx).
  return {
    title: { absolute: title },
    description,
    keywords: villageKeywords(v),
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: path,
      siteName: PRACTICE.name,
      locale: "en_IN",
      title,
      description,
      images: [{ url: v.share, width: 1200, height: 630, alt: v.image.alt }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@SavjaniKrupal",
      creator: "@SavjaniKrupal",
      title,
      description,
      images: [v.share],
    },
  };
}

export default async function VillagePage({ params }: { params: Promise<{ village: string }> }) {
  const { village: slug } = await params;
  const v = getVillage(slug);
  if (!v) notFound();

  const path = villagePath(v);
  const label = villageLabel(v);
  const parts = villageSchemes(v);
  const faqs = villageFaqs(v);
  const others = DHOLERA_VILLAGES.filter((x) => x.slug !== v.slug);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Dholera Village Maps", path: VILLAGES_PATH },
    { name: v.name, path },
  ];

  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <JsonLd
        id={`schema-village-${v.slug}`}
        data={graph(
          webPageSchema({
            path,
            name: `${label} village map — Dholera SIR`,
            description: villageDescription(v),
            primaryImage: abs(v.image.preview.src),
            dateModified: VILLAGES_UPDATED,
          }),
          breadcrumbSchema(trail),
          faqSchema(faqs, path),
          imageObjectSchema({
            path,
            id: "map",
            contentUrl: v.image.preview.src,
            name: `${v.name} village map (${v.gujarati})`,
            caption: v.image.alt,
            width: v.image.preview.width,
            height: v.image.preview.height,
            creditText: VILLAGES_CREDIT,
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
                  <Link href={VILLAGES_PATH} className="transition-colors hover:text-[#fe5545]">
                    Dholera Village Maps
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-[#fe5545]">{v.name}</li>
              </ol>
            </nav>
          </HeroReveal>

          <HeroReveal delay={0.05}>
            <div className="mb-8 flex items-center gap-4">
              <span className="h-px w-6 bg-[#fe5545]" />
              <span className="t-eyebrow">Dholera SIR · Village map</span>
            </div>
          </HeroReveal>

          <h1 className="mb-10">
            <span className="t-display block">
              <WordReveal text={`${v.name},`} delay={0.1} />
              <br />
              <WordReveal text="village map." delay={0.3} />
            </span>
            <span className="t-hero-sub measure-wide mt-7 block">
              {label} village map with survey numbers — Dholera SIR ({v.gujarati} ગામ નકશો)
            </span>
          </h1>

          <FadeUp delay={0.5}>
            <p className="t-lede measure">
              The Government of Gujarat village map of {v.name}: every holding
              with its survey number, the roads, tanks and village site.
              {parts.length > 0
                ? " Find your survey number here, then read its original and final plot on the TP scheme map."
                : " Zoom in to read the survey numbers."}
            </p>
          </FadeUp>
        </div>
      </section>

      {/* ── The map ────────────────────────────────────────────── */}
      <section
        aria-labelledby="map-title"
        className="border-t border-[#cdc6b9]/40 bg-[#eeebe5] px-6 py-16 md:px-12 md:py-24"
      >
        <div className="mb-8">
          <p className="t-eyebrow mb-3">Village Map of Gujarat State</p>
          <h2 id="map-title" className="t-section">
            {v.name} village map
          </h2>
        </div>

        <TpMapViewer
          map={v.image}
          priority
          note="The numbers on the map are survey numbers. Not to scale."
        />

        <div className="mt-8 flex flex-col gap-3 md:flex-row md:items-baseline md:gap-10">
          <p className="t-body-sm text-[#161513]/75">
            Source: {VILLAGES_CREDIT}. Marked &ldquo;For official use only&rdquo;.
            The map&rsquo;s header places {v.name} in {v.taluka} taluka,{" "}
            {v.district} district.
            {SIR_VILLAGE_AREAS[v.name] !== undefined && (
              <>
                {" "}The{" "}
                <Link href={`${DOCS_PATH}#sir-declaration`} className="underline underline-offset-2 hover:text-[#fe5545]">
                  2009 Dholera SIR declaration
                </Link>{" "}
                gives the village&rsquo;s area as {SIR_VILLAGE_AREAS[v.name]} sq km.
              </>
            )}
          </p>
          <a
            href={v.download}
            download
            className="t-action text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
          >
            Download the map (JPG) →
          </a>
        </div>
      </section>

      {/* ── TP schemes ─────────────────────────────────────────── */}
      <section aria-labelledby="schemes-title" className="px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="schemes-title" className="t-section mb-4">
            {v.name} in the Dholera TP schemes
          </h2>
          <DrawLine className="mb-12 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        {parts.length > 0 ? (
          <ul className="grid max-w-4xl grid-cols-1 border-t border-[#cdc6b9]/60 md:grid-cols-2 md:gap-x-10">
            {parts.map(({ scheme, areaSqKm }) => (
              <li key={scheme.slug} className="border-b border-[#cdc6b9]/60">
                <Link href={schemePath(scheme)} className="group flex items-baseline justify-between gap-6 py-5">
                  <span>
                    <span className="t-card block transition-colors duration-200 group-hover:text-[#fe5545]">
                      Dholera TP Scheme {scheme.number} map
                    </span>
                    <span className="t-body-sm mt-1 block text-[#161513]/60">
                      {areaSqKm !== undefined ? `${areaSqKm} sq km of ${v.name} · ` : `Part of ${v.name} · `}
                      {scheme.status}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-[#fe5545]">→</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="t-body measure">
            {v.name} is not covered by the Dholera town planning scheme plans on
            this site. Whether a survey number here
            falls under a town planning scheme or the Dholera SIR Development
            Plan has to be checked with DSIRDA and the revenue record.
          </p>
        )}
      </section>

      {/* Only where a TP map on this site covers the village: the steps
          send the reader to that map. */}
      {parts.length > 0 && (
        <SurveyToFinalPlot
          schemeLinks={parts.map(({ scheme }) => ({
            href: schemePath(scheme),
            label: `Dholera TP Scheme ${scheme.number} map`,
          }))}
        />
      )}

      {/* ── Around the village ─────────────────────────────────── */}
      <section aria-labelledby="around-title" className="px-8 py-20 md:px-12 md:py-24">
        <FadeUp>
          <h2 id="around-title" className="t-section mb-4">
            Villages around {v.name}
          </h2>
          <p className="t-body-sm measure mb-10 text-[#161513]/65">
            As shown on the index map printed on the {v.name} village map.
          </p>
        </FadeUp>
        <ul className="t-body flex max-w-4xl flex-wrap gap-x-8 gap-y-3">
          {v.neighbours.map((n) => {
            const other = neighbourSlug(n);
            return (
              <li key={n}>
                {other ? (
                  <Link
                    href={`${VILLAGES_PATH}/${other}`}
                    className="border-b border-[#fe5545]/60 transition-colors duration-200 hover:text-[#fe5545]"
                  >
                    {n}
                  </Link>
                ) : (
                  <span className="text-[#161513]/70">{n}</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <FaqSection
        faqs={faqs}
        eyebrow={`${v.name} village map`}
        title={`${v.name} — common questions`}
        className="border-t border-[#cdc6b9]/40"
      />

      {/* ── Other villages ─────────────────────────────────────── */}
      <section aria-labelledby="others-title" className="border-t border-[#cdc6b9]/40 px-8 py-16 md:px-12 md:py-20">
        <h2 id="others-title" className="t-section mb-10">
          Other Dholera village maps
        </h2>
        <ul className="grid grid-cols-2 border-t border-[#cdc6b9]/60 sm:grid-cols-3 md:grid-cols-5 md:gap-x-10">
          {others.map((o) => (
            <li key={o.slug} className="border-b border-[#cdc6b9]/60">
              <Link href={villagePath(o)} className="group flex items-baseline justify-between gap-4 py-4">
                <span className="t-body transition-colors duration-200 group-hover:text-[#fe5545]">{o.name}</span>
                <span aria-hidden="true" className="text-[#fe5545]">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={VILLAGES_PATH}
          className="t-action mt-10 inline-block border-b border-[#161513]/40 pb-1 transition-colors duration-300 hover:border-[#fe5545] hover:text-[#fe5545]"
        >
          All Dholera village maps →
        </Link>
      </section>

      {/* ── Close ──────────────────────────────────────────────── */}
      <section className="border-t border-[#cdc6b9]/40 bg-[#ece2cf] px-6 py-20 md:px-12 md:py-24">
        <FadeUp>
          <div className="grid grid-cols-1 items-end gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <p className="t-eyebrow mb-4">Buying land in {v.name}?</p>
              <h2 className="t-section measure">
                Get the survey number checked against the revenue record and
                the TP scheme before you pay.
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

      <VillagesDisclaimer />

      <Footer />
    </main>
  );
}
