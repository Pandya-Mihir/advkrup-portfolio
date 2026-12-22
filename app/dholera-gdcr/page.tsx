import Link from "next/link";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { FadeUp, DrawLine } from "@/components/ui/animations";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqSection } from "@/components/seo/faq-section";
import { breadcrumbSchema, faqSchema, graph, webPageSchema } from "@/lib/seo/schema";
import {
  CHAPTER_10_ZONES,
  DHOLERA_DOCS,
  DOCS_PATH,
  DOCS_UPDATED,
  DP_PATH,
  GDCR_CHAPTERS,
  GDCR_DESCRIPTION,
  GDCR_FAQS,
  GDCR_PATH,
  GDCR_TITLE,
} from "@/lib/seo/dholera-docs";
import { DocRow, DocsClose, DocsDisclaimer, DocsHero, docsMetadata } from "../dholera-sir-documents/shared";

/**
 * The Dholera GDCR — `/dholera-gdcr`.
 *
 * What the General Development Control Regulations are, their status and
 * their chapters, with the Gujarati edition to download. The page lists
 * what the regulations cover; it does not interpret them.
 */
export const metadata = docsMetadata({
  path: GDCR_PATH,
  title: GDCR_TITLE,
  description: GDCR_DESCRIPTION,
  keywords: [
    "dholera gdcr",
    "dholera gdcr pdf",
    "dholera general development control regulations",
    "dholera building regulations",
    "dholera sir gdcr gujarati",
  ],
  image: "/maps/dholera/dholera-development-plan-land-use-share.jpg",
  imageAlt: "Dholera SIR Development Plan land-use map",
});

const trail = [
  { name: "Home", path: "/" },
  { name: "Dholera SIR Documents", path: DOCS_PATH },
  { name: "GDCR", path: GDCR_PATH },
];

const gdcr = DHOLERA_DOCS.find((d) => d.id === "gdcr")!;

export default function GdcrPage() {
  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <JsonLd
        id="schema-dholera-gdcr"
        data={graph(
          webPageSchema({ path: GDCR_PATH, name: GDCR_TITLE, description: GDCR_DESCRIPTION, dateModified: DOCS_UPDATED }),
          breadcrumbSchema(trail),
          faqSchema(GDCR_FAQS, GDCR_PATH)
        )}
      />

      <Navbar />

      <DocsHero
        crumb="GDCR"
        eyebrow="Dholera SIR · Regulations"
        display={["The rules", "for building."]}
        h1="Dholera GDCR — General Development Control Regulations"
      >
        The regulations for development and building in the Dholera Special
        Investment Region, issued as Report 2 of the Development Plan and
        sanctioned with it by the Apex Authority (GIDB) on 10 September 2012.
      </DocsHero>

      {/* ── Chapters ───────────────────────────────────────────── */}
      <section aria-labelledby="chapters-title" className="border-t border-[#cdc6b9]/40 bg-[#eeebe5] px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="chapters-title" className="t-section mb-4">
            The 30 chapters
          </h2>
          <p className="t-body measure mb-10 text-[#161513]/70">
            From the Gujarati edition&rsquo;s table of contents, with an English
            rendering of each heading.
          </p>
          <DrawLine className="mb-6 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <ol className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
          {GDCR_CHAPTERS.map((c, i) => (
            <li key={c.en} className="flex gap-5 border-b border-[#cdc6b9]/60 py-4">
              <span className="t-meta w-6 shrink-0 text-[#161513]/50">{i + 1}</span>
              <span>
                <span className="t-body block">{c.en}</span>
                {c.gu && (
                  <span lang="gu" className="t-body-sm block text-[#161513]/60">
                    {c.gu}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Zones ──────────────────────────────────────────────── */}
      <section aria-labelledby="zones-title" className="px-8 py-20 md:px-12 md:py-24">
        <h2 id="zones-title" className="t-section mb-4">
          Chapter 10: the zones
        </h2>
        <p className="t-body measure mb-8 text-[#161513]/70">
          Sections 10.2 to 10.15 regulate these 14 zones of the Development
          Plan. The Coastal Regulation Zone is covered by chapter 26. See
          where each zone lies on the land-use map.
        </p>
        <p className="t-body max-w-4xl">{CHAPTER_10_ZONES.join(" · ")}</p>
        <Link
          href={DP_PATH}
          className="t-action mt-8 inline-block border-b border-[#161513]/40 pb-1 transition-colors duration-300 hover:border-[#fe5545] hover:text-[#fe5545]"
        >
          The Development Plan land-use map →
        </Link>
      </section>

      {/* ── Download ───────────────────────────────────────────── */}
      <section aria-labelledby="download-title" className="border-t border-[#cdc6b9]/40 px-8 py-16 md:px-12 md:py-20">
        <h2 id="download-title" className="t-section mb-6">
          Download the GDCR
        </h2>
        <ul className="border-t border-[#cdc6b9]/60">
          <DocRow doc={gdcr} />
        </ul>
      </section>

      <FaqSection faqs={GDCR_FAQS} eyebrow="Dholera GDCR" title="GDCR — common questions" className="border-t border-[#cdc6b9]/40" />

      <DocsClose eyebrow="Building in Dholera?" />
      <DocsDisclaimer />
      <Footer />
    </main>
  );
}
