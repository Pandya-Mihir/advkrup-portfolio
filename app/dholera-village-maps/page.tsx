import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { HeroReveal, FadeUp, DrawLine } from "@/components/ui/animations";
import { WordReveal } from "@/components/ui/parallax";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqSection } from "@/components/seo/faq-section";
import {
  breadcrumbSchema,
  faqSchema,
  graph,
  itemListSchema,
  webPageSchema,
} from "@/lib/seo/schema";
import { PRACTICE, abs } from "@/lib/seo/site";
import { schemePath } from "@/lib/seo/dholera";
import {
  DHOLERA_VILLAGES,
  VILLAGES_DESCRIPTION,
  VILLAGES_FAQS,
  VILLAGES_KEYWORDS,
  VILLAGES_PATH,
  VILLAGES_SHARE,
  VILLAGES_TITLE,
  VILLAGES_UPDATED,
  villagePath,
  villageSchemes,
} from "@/lib/seo/dholera-villages";
import { SurveyToFinalPlot, VillagesDisclaimer } from "./shared";

/**
 * The Dholera village maps master page — `/dholera-village-maps`.
 *
 * Lists the 16 Government of Gujarat village survey maps, each linking to
 * its own page, with the TP schemes each village falls in and how the
 * village map connects to the TP scheme map.
 */
export const metadata: Metadata = {
  title: { absolute: VILLAGES_TITLE },
  description: VILLAGES_DESCRIPTION,
  keywords: VILLAGES_KEYWORDS,
  alternates: { canonical: VILLAGES_PATH },
  // Written out in full: a page's openGraph and twitter REPLACE the
  // layout's in this Next version (see app/areas/page.tsx).
  openGraph: {
    type: "website",
    url: VILLAGES_PATH,
    siteName: PRACTICE.name,
    locale: "en_IN",
    title: VILLAGES_TITLE,
    description: VILLAGES_DESCRIPTION,
    images: [{ url: VILLAGES_SHARE, width: 1200, height: 630, alt: "Dholera village survey map" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@SavjaniKrupal",
    creator: "@SavjaniKrupal",
    title: VILLAGES_TITLE,
    description: VILLAGES_DESCRIPTION,
    images: [VILLAGES_SHARE],
  },
};

const trail = [
  { name: "Home", path: "/" },
  { name: "Dholera Village Maps", path: VILLAGES_PATH },
];

export default function DholeraVillageMapsPage() {
  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <JsonLd
        id="schema-dholera-villages"
        data={graph(
          webPageSchema({
            path: VILLAGES_PATH,
            name: VILLAGES_TITLE,
            description: VILLAGES_DESCRIPTION,
            primaryImage: abs(VILLAGES_SHARE),
            dateModified: VILLAGES_UPDATED,
          }),
          breadcrumbSchema(trail),
          faqSchema(VILLAGES_FAQS, VILLAGES_PATH),
          itemListSchema(
            VILLAGES_PATH,
            DHOLERA_VILLAGES.map((v) => ({ name: `${v.name} village map`, path: villagePath(v) }))
          )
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
                <li className="text-[#fe5545]">Dholera Village Maps</li>
              </ol>
            </nav>
          </HeroReveal>

          <HeroReveal delay={0.05}>
            <div className="mb-8 flex items-center gap-4">
              <span className="h-px w-6 bg-[#fe5545]" />
              <span className="t-eyebrow">Dholera SIR · Village maps</span>
            </div>
          </HeroReveal>

          <h1 className="mb-10">
            <span className="t-display block">
              <WordReveal text="Every holding," delay={0.1} />
              <br />
              <WordReveal text="by survey number." delay={0.3} />
            </span>
            <span className="t-hero-sub measure-wide mt-7 block">
              Dholera village maps — survey number maps (ગામ નકશો) of 16 villages
            </span>
          </h1>

          <FadeUp delay={0.5}>
            <p className="t-lede measure">
              The Government of Gujarat village maps of 16 Dholera SIR villages
              in Dhandhuka and Barwala talukas. Find a holding by its survey
              number here, then read its original and final plot on the
              Dholera TP scheme map.
            </p>
          </FadeUp>
        </div>
      </section>

      {/* ── The maps ───────────────────────────────────────────── */}
      <section
        aria-labelledby="maps-title"
        className="border-t border-[#cdc6b9]/40 bg-[#eeebe5] px-6 py-16 md:px-12 md:py-24"
      >
        <h2 id="maps-title" className="t-section mb-12">
          The 16 village maps
        </h2>
        <ul className="grid grid-cols-1 gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {DHOLERA_VILLAGES.map((v) => {
            const parts = villageSchemes(v);
            return (
              <li key={v.slug}>
                <Link href={villagePath(v)} className="group block">
                  <span className="mb-5 block overflow-hidden border border-[#cdc6b9]/70 bg-white">
                    <Image
                      src={v.thumb}
                      alt={v.image.alt}
                      width={480}
                      height={340}
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      loading="lazy"
                      className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </span>
                  <span className="t-card mb-1 block transition-colors duration-200 group-hover:text-[#fe5545]">
                    {v.name} village map
                  </span>
                  <span className="t-body-sm block text-[#161513]/70">
                    {v.gujarati} · {v.taluka} taluka
                  </span>
                  <span className="t-meta mt-2 block text-[#161513]/60">
                    {parts.length
                      ? parts.map((p) => `TP Scheme ${p.scheme.number}`).join(" · ")
                      : "No hosted TP plan"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Village → TP scheme ────────────────────────────────── */}
      <section aria-labelledby="index-title" className="px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="index-title" className="t-section mb-4">
            Which TP scheme is each village in?
          </h2>
          <DrawLine className="mb-12 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <table className="t-body w-full max-w-3xl border-collapse text-left">
          <thead>
            <tr className="t-meta border-b border-[#cdc6b9]">
              <th scope="col" className="py-3 pr-6 font-normal">Village</th>
              <th scope="col" className="py-3 pr-6 font-normal">Taluka</th>
              <th scope="col" className="py-3 font-normal">Dholera TP scheme maps</th>
            </tr>
          </thead>
          <tbody>
            {DHOLERA_VILLAGES.map((v) => {
              const parts = villageSchemes(v);
              return (
                <tr key={v.slug} className="border-b border-[#cdc6b9]/60">
                  <th scope="row" className="py-3 pr-6 font-normal">
                    <Link href={villagePath(v)} className="transition-colors duration-200 hover:text-[#fe5545]">
                      {v.name}
                    </Link>
                  </th>
                  <td className="py-3 pr-6 text-[#161513]/70">{v.taluka}</td>
                  <td className="py-3">
                    {parts.length ? (
                      parts.map(({ scheme }, i) => (
                        <span key={scheme.slug}>
                          {i > 0 && ", "}
                          <Link
                            href={schemePath(scheme)}
                            className="text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
                          >
                            TP Scheme {scheme.number}
                          </Link>
                        </span>
                      ))
                    ) : (
                      <span className="text-[#161513]/60">Not in TP Schemes 1, 2, 3 or 5</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <SurveyToFinalPlot />

      <FaqSection
        faqs={VILLAGES_FAQS}
        eyebrow="Dholera village maps"
        title="Village maps — common questions"
        className="border-t border-[#cdc6b9]/40"
      />

      {/* ── Close ──────────────────────────────────────────────── */}
      <section className="border-t border-[#cdc6b9]/40 bg-[#ece2cf] px-6 py-20 md:px-12 md:py-24">
        <FadeUp>
          <div className="grid grid-cols-1 items-end gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <p className="t-eyebrow mb-4">Buying land in Dholera?</p>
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
