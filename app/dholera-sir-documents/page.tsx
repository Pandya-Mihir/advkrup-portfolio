import Link from "next/link";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { FadeUp, DrawLine } from "@/components/ui/animations";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqSection } from "@/components/seo/faq-section";
import { breadcrumbSchema, faqSchema, graph, itemListSchema, webPageSchema } from "@/lib/seo/schema";
import { abs } from "@/lib/seo/site";
import { DHOLERA_PATH, DHOLERA_SCHEMES, schemePath } from "@/lib/seo/dholera";
import { VILLAGES_PATH } from "@/lib/seo/dholera-villages";
import {
  ACT_PATH,
  DHOLERA_DOCS,
  DOC_GROUPS,
  DOCS_DESCRIPTION,
  DOCS_FAQS,
  DOCS_PATH,
  DOCS_TITLE,
  DOCS_UPDATED,
  DP_PATH,
  GDCR_PATH,
} from "@/lib/seo/dholera-docs";
import { DocRow, DocsClose, DocsDisclaimer, DocsHero, docsMetadata } from "./shared";

/**
 * The Dholera SIR documents library — `/dholera-sir-documents`.
 *
 * Every Government, GIDB and DSIRDA document the practice holds on the
 * Dholera SIR, grouped, each with its number and date as printed, a short
 * summary and its PDF; then every TP scheme plan PDF.
 */
const SHARE = "/maps/dholera/dholera-development-plan-land-use-share.jpg";

export const metadata = docsMetadata({
  path: DOCS_PATH,
  title: DOCS_TITLE,
  description: DOCS_DESCRIPTION,
  keywords: [
    "dholera sir documents",
    "dholera notification",
    "dholera gazette",
    "dholera tp scheme notification",
    "dholera development plan pdf",
    "dholera gdcr pdf",
    "dholera sir act",
  ],
  image: SHARE,
  imageAlt: "Dholera SIR Development Plan land-use map",
});

const trail = [
  { name: "Home", path: "/" },
  { name: "Dholera SIR Documents", path: DOCS_PATH },
];

const GUIDES = [
  { href: DP_PATH, title: "Development Plan", body: "The zoomable land-use map and its 15 zones." },
  { href: GDCR_PATH, title: "GDCR", body: "The building and development regulations, chapter by chapter." },
  { href: ACT_PATH, title: "SIR Act, 2009", body: "The law behind the Dholera SIR and DSIRDA." },
  { href: DHOLERA_PATH, title: "TP scheme maps", body: "Zoomable OP and FP plans of TP Schemes 1 to 6." },
  { href: VILLAGES_PATH, title: "Village maps", body: "Survey-number maps of 16 Dholera villages." },
];

export default function DholeraDocumentsPage() {
  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <JsonLd
        id="schema-dholera-docs"
        data={graph(
          webPageSchema({
            path: DOCS_PATH,
            name: DOCS_TITLE,
            description: DOCS_DESCRIPTION,
            primaryImage: abs(SHARE),
            dateModified: DOCS_UPDATED,
          }),
          breadcrumbSchema(trail),
          faqSchema(DOCS_FAQS, DOCS_PATH),
          itemListSchema(
            DOCS_PATH,
            DHOLERA_DOCS.map((d) => ({ name: d.title, path: `${DOCS_PATH}#${d.id}` }))
          )
        )}
      />

      <Navbar />

      <DocsHero
        crumb="Dholera SIR Documents"
        eyebrow="Dholera SIR · Documents"
        display={["The record,", "in one place."]}
        h1="Dholera SIR documents — notifications, gazettes, plans and regulations"
      >
        The Act, the 2009 declaration of the Dholera Special Investment
        Region, the Development Plan and its regulations, and every notice
        and sanction of TP Schemes 1 to 6 — each with its number and date as
        printed and the PDF.
      </DocsHero>

      {/* ── Guides ─────────────────────────────────────────────── */}
      <section aria-label="Guides" className="border-t border-[#cdc6b9]/40 bg-[#eeebe5] px-6 py-12 md:px-12">
        <ul className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-5">
          {GUIDES.map((g) => (
            <li key={g.href} className="border-b border-[#cdc6b9]/60">
              <Link href={g.href} className="group block py-5">
                <span className="t-card mb-1 block transition-colors duration-200 group-hover:text-[#fe5545]">
                  {g.title} →
                </span>
                <span className="t-body-sm block text-[#161513]/65">{g.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ── The documents, by group ────────────────────────────── */}
      {DOC_GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`${g.id}-title`} className="px-8 py-16 md:px-12 md:py-24">
          <FadeUp>
            <h2 id={`${g.id}-title`} className="t-section mb-4">
              {g.title}
            </h2>
            <p className="t-body measure mb-8 text-[#161513]/70">{g.intro}</p>
            <DrawLine className="h-px w-full bg-[#cdc6b9]/60" />
          </FadeUp>
          <ul>
            {DHOLERA_DOCS.filter((d) => d.group === g.id).map((d) => (
              <DocRow key={d.id} doc={d} />
            ))}
          </ul>
        </section>
      ))}

      {/* ── Plans ──────────────────────────────────────────────── */}
      <section aria-labelledby="plans-title" className="border-t border-[#cdc6b9]/40 bg-[#eeebe5] px-8 py-16 md:px-12 md:py-24">
        <FadeUp>
          <h2 id="plans-title" className="t-section mb-4">
            TP scheme plans
          </h2>
          <p className="t-body measure mb-10 text-[#161513]/70">
            DSIRDA&rsquo;s original plot (OP), final plot (FP) and combined
            plans for each scheme, as PDFs. Each scheme&rsquo;s page shows them
            zoomable.
          </p>
        </FadeUp>
        <table className="t-body w-full max-w-4xl border-collapse text-left">
          <thead>
            <tr className="t-meta border-b border-[#cdc6b9]">
              <th scope="col" className="py-3 pr-6 font-normal">Scheme</th>
              <th scope="col" className="py-3 font-normal">Plans (PDF)</th>
            </tr>
          </thead>
          <tbody>
            {DHOLERA_SCHEMES.map((s) => (
              <tr key={s.slug} className="border-b border-[#cdc6b9]/60">
                <th scope="row" className="py-4 pr-6 font-normal">
                  <Link href={schemePath(s)} className="transition-colors duration-200 hover:text-[#fe5545]">
                    TP Scheme {s.number}
                  </Link>
                </th>
                <td className="py-4">
                  <span className="flex flex-wrap gap-x-6 gap-y-2">
                    {[{ label: "OP & FP", pdf: s.pdf }, ...(s.plans ?? []).map((p) => ({ label: p.label, pdf: p.pdf }))].map(
                      (p) => (
                        <a
                          key={p.pdf}
                          href={p.pdf}
                          download
                          className="text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
                        >
                          {p.label}
                        </a>
                      )
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <FaqSection
        faqs={DOCS_FAQS}
        eyebrow="Dholera SIR documents"
        title="Documents — common questions"
        className="border-t border-[#cdc6b9]/40"
      />

      <DocsClose eyebrow="Buying in Dholera?" />
      <DocsDisclaimer />
      <Footer />
    </main>
  );
}
