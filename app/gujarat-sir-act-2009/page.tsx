import Link from "next/link";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { FadeUp, DrawLine } from "@/components/ui/animations";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqSection } from "@/components/seo/faq-section";
import { breadcrumbSchema, faqSchema, graph, webPageSchema } from "@/lib/seo/schema";
import {
  ACT_DESCRIPTION,
  ACT_FAQS,
  ACT_PATH,
  ACT_TITLE,
  DHOLERA_DOCS,
  DOCS_PATH,
  DOCS_UPDATED,
  SIR_ACT_CHAPTERS,
} from "@/lib/seo/dholera-docs";
import { DocRow, DocsClose, DocsDisclaimer, DocsHero, docsMetadata } from "../dholera-sir-documents/shared";

/**
 * The Gujarat Special Investment Region Act, 2009 — `/gujarat-sir-act-2009`.
 *
 * What the Act is, its chapters, and what was set up under it for
 * Dholera, with the Act and the establishment notifications to download.
 */
export const metadata = docsMetadata({
  path: ACT_PATH,
  title: ACT_TITLE,
  description: ACT_DESCRIPTION,
  keywords: [
    "gujarat sir act 2009",
    "gujarat special investment region act",
    "sir act 2009 pdf",
    "dholera sir act",
    "gujarat act no 2 of 2009",
  ],
  image: "/maps/dholera/dholera-development-plan-land-use-share.jpg",
  imageAlt: "Dholera SIR Development Plan land-use map",
});

const trail = [
  { name: "Home", path: "/" },
  { name: "Dholera SIR Documents", path: DOCS_PATH },
  { name: "SIR Act, 2009", path: ACT_PATH },
];

const TIMELINE = [
  { date: "6 January 2009", what: "The Act is deemed to come into force." },
  { date: "3 March 2009", what: "The Act is published in the Gujarat Government Gazette as Gujarat Act No. 2 of 2009." },
  { date: "22 May 2009", what: "The Dholera Special Investment Region is declared under sections 3 and 4: 22 villages, 879.3377 sq km." },
  { date: "16 February 2010", what: "DSIRDA is constituted under sections 8, 9, 10 and 15." },
  { date: "10 September 2012", what: "The Apex Authority (GIDB) sanctions the Dholera Development Plan." },
];

const docs = DHOLERA_DOCS.filter((d) => d.group === "establishment");

export default function SirActPage() {
  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <JsonLd
        id="schema-sir-act"
        data={graph(
          webPageSchema({ path: ACT_PATH, name: ACT_TITLE, description: ACT_DESCRIPTION, dateModified: DOCS_UPDATED }),
          breadcrumbSchema(trail),
          faqSchema(ACT_FAQS, ACT_PATH)
        )}
      />

      <Navbar />

      <DocsHero
        crumb="SIR Act, 2009"
        eyebrow="Gujarat Act No. 2 of 2009"
        display={["The law", "behind Dholera."]}
        h1="The Gujarat Special Investment Region Act, 2009"
      >
        The Act under which Gujarat declares and develops special investment
        regions. It made GIDB the Apex Authority and provides for each
        region&rsquo;s development authority, development plan and town
        planning schemes.
      </DocsHero>

      {/* ── Timeline ───────────────────────────────────────────── */}
      <section aria-labelledby="timeline-title" className="border-t border-[#cdc6b9]/40 bg-[#eeebe5] px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="timeline-title" className="t-section mb-10">
            From the Act to the Dholera SIR
          </h2>
        </FadeUp>
        <ol className="max-w-4xl border-t border-[#cdc6b9]/60">
          {TIMELINE.map((t) => (
            <li key={t.date} className="grid grid-cols-1 gap-2 border-b border-[#cdc6b9]/60 py-5 md:grid-cols-4 md:gap-8">
              <span className="t-meta text-[#161513]/65">{t.date}</span>
              <span className="t-body md:col-span-3">{t.what}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Chapters ───────────────────────────────────────────── */}
      <section aria-labelledby="chapters-title" className="px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="chapters-title" className="t-section mb-4">
            The Act&rsquo;s 14 chapters
          </h2>
          <DrawLine className="mb-6 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <ol className="grid grid-cols-1 gap-x-12 md:grid-cols-2">
          {SIR_ACT_CHAPTERS.map((c, i) => (
            <li key={c} className="flex gap-5 border-b border-[#cdc6b9]/60 py-4">
              <span className="t-meta w-8 shrink-0 text-[#161513]/50">{["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"][i]}</span>
              <span className="t-body">{c}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Documents ──────────────────────────────────────────── */}
      <section aria-labelledby="docs-title" className="border-t border-[#cdc6b9]/40 px-8 py-16 md:px-12 md:py-24">
        <h2 id="docs-title" className="t-section mb-6">
          The Act and the Dholera notifications
        </h2>
        <ul className="border-t border-[#cdc6b9]/60">
          {docs.map((d) => (
            <DocRow key={d.id} doc={d} />
          ))}
        </ul>
        <Link
          href={DOCS_PATH}
          className="t-action mt-10 inline-block border-b border-[#161513]/40 pb-1 transition-colors duration-300 hover:border-[#fe5545] hover:text-[#fe5545]"
        >
          All Dholera SIR documents →
        </Link>
      </section>

      <FaqSection faqs={ACT_FAQS} eyebrow="Gujarat SIR Act" title="SIR Act — common questions" className="border-t border-[#cdc6b9]/40" />

      <DocsClose eyebrow="Land in a special investment region?" />
      <DocsDisclaimer />
      <Footer />
    </main>
  );
}
