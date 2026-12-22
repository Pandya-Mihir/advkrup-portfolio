import type { Metadata } from "next";
import Link from "next/link";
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
  itemListSchema,
  webPageSchema,
} from "@/lib/seo/schema";
import { PRACTICE, abs } from "@/lib/seo/site";
import {
  DHOLERA_ALL_SCHEMES,
  DHOLERA_DESCRIPTION,
  DHOLERA_FAQS,
  DHOLERA_KEYWORDS,
  DHOLERA_PATH,
  DHOLERA_SCHEMES,
  DHOLERA_SHARE,
  DHOLERA_TITLE,
  DHOLERA_UPDATED,
  schemePath,
  zoomMapOf,
  villageIndex,
} from "@/lib/seo/dholera";
import { DholeraDisclaimer, DHOLERA_CREDIT } from "./disclaimer";
import { VILLAGES_PATH, neighbourSlug } from "@/lib/seo/dholera-villages";
import { DOCS_PATH, DP_PATH } from "@/lib/seo/dholera-docs";

/**
 * Dholera TP scheme maps — the master page that owns the broad "dholera
 * map" queries.
 *
 * Every hosted DSIRDA OP/FP plan, zoomable to plot level, with an overview
 * of all six schemes, a village → scheme index, the reading guide, the
 * draft-vs-final position and the buyer's checklist. Each scheme also has
 * its own page (`[scheme]/page.tsx`) for its own queries; this page links
 * to them and holds the shared explainers they link back to.
 *
 * Every map carries its status label and DSIRDA credit, and the page carries
 * a disclaimer: these are draft schemes, reproduced for reference.
 */

const SHARE_IMAGE = DHOLERA_SHARE;

export const metadata: Metadata = {
  title: { absolute: DHOLERA_TITLE },
  description: DHOLERA_DESCRIPTION,
  keywords: DHOLERA_KEYWORDS,
  alternates: { canonical: DHOLERA_PATH },
  // Written out in full: a page's openGraph and twitter REPLACE the
  // layout's in this Next version (see app/areas/page.tsx).
  openGraph: {
    type: "website",
    url: DHOLERA_PATH,
    siteName: PRACTICE.name,
    locale: "en_IN",
    title: DHOLERA_TITLE,
    description: DHOLERA_DESCRIPTION,
    images: [
      {
        url: SHARE_IMAGE,
        width: 1200,
        height: 630,
        alt: "Dholera draft TP scheme maps, original and final plot plans",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@SavjaniKrupal",
    creator: "@SavjaniKrupal",
    title: DHOLERA_TITLE,
    description: DHOLERA_DESCRIPTION,
    images: [SHARE_IMAGE],
  },
};

const LEGEND = [
  { term: "Red number and boundary", meaning: "Final plot (FP) — the plot the scheme allots." },
  { term: "Green number and boundary", meaning: "Original plot (OP) — the holding as it stood before the scheme." },
  { term: "Black number", meaning: "Survey number from the revenue record. \"Paiki\" or \"/P\" means part of a survey number." },
  { term: "D-1, D-2 …", meaning: "Public purpose plots reserved by the scheme (on TP Scheme 1, allotted to DSIRDA)." },
  { term: "Gamtal", meaning: "The existing village settlement." },
  { term: "Orange or grey bands", meaning: "DP / TP roads, with their width in metres." },
  { term: "Blue", meaning: "Rivers, water bodies and talavs." },
  { term: "Magenta and dark-red lines", meaning: "The TP scheme (DTPS) boundary and the DSIRDA boundary." },
];

const CHECKLIST = [
  {
    heading: "The revenue record",
    body: "The 7/12 and 8-A extracts and the mutation entries behind them, to see who holds the survey number, on what tenure, and whether anything is pending or charged against it.",
  },
  {
    heading: "The survey number on the scheme",
    body: "Find the survey number's original plot (OP) on the OP/FP plan and the final plot (FP) the scheme allots against it. Where a survey number is split (\"paiki\"), each part can carry its own OP and FP.",
  },
  {
    heading: "Where the final plot lies",
    body: "The final plot need not sit on the original land. Check whether the FP is clear, or whether the original holding falls under a road or a public purpose (D) plot.",
  },
  {
    heading: "The scheme's stage",
    body: "All six schemes on this page are sanctioned drafts, and for TP Schemes 3 and 5 preliminary schemes are being published sub-scheme by sub-scheme. An FP's position and area can change until the final scheme.",
  },
  {
    heading: "The deduction",
    body: "The sanction notifications for TP Schemes 3 and 5 direct an average 50% deduction. Whatever the scheme, the area you are paying for is the final plot's, not the original holding's.",
  },
  {
    heading: "The seller's title",
    body: "The full chain of title back to the original holder, including any sale made on a power of attorney, before any money changes hands.",
  },
];

export default function DholeraMapPage() {
  const trail = [
    { name: "Home", path: "/" },
    { name: "Areas Served", path: "/areas" },
    { name: "Dholera TP Scheme Maps", path: DHOLERA_PATH },
  ];
  const villages = villageIndex();

  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <JsonLd
        id="schema-dholera-map"
        data={graph(
          webPageSchema({
            path: DHOLERA_PATH,
            name: DHOLERA_TITLE,
            description: DHOLERA_DESCRIPTION,
            primaryImage: abs(DHOLERA_SCHEMES[0].preview.src),
            dateModified: DHOLERA_UPDATED,
          }),
          breadcrumbSchema(trail),
          faqSchema(DHOLERA_FAQS, DHOLERA_PATH),
          itemListSchema(
            DHOLERA_PATH,
            DHOLERA_SCHEMES.map((s) => ({ name: `${s.name} map`, path: schemePath(s) }))
          ),
          ...DHOLERA_SCHEMES.map((s) =>
            imageObjectSchema({
              path: DHOLERA_PATH,
              id: s.id,
              contentUrl: s.preview.src,
              name: `${s.name} — OP/FP map`,
              caption: s.caption,
              width: s.preview.width,
              height: s.preview.height,
              creditText: DHOLERA_CREDIT,
            })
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
                <li>
                  <Link href="/areas" className="transition-colors hover:text-[#fe5545]">
                    Areas Served
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-[#fe5545]">Dholera TP Scheme Maps</li>
              </ol>
            </nav>
          </HeroReveal>

          <HeroReveal delay={0.05}>
            <div className="mb-8 flex items-center gap-4">
              <span className="h-px w-6 bg-[#fe5545]" />
              <span className="t-eyebrow">Dholera SIR · Town planning</span>
            </div>
          </HeroReveal>

          <h1 className="mb-10">
            <span className="t-display block">
              <WordReveal text="Dholera," delay={0.1} />
              <br />
              <WordReveal text="plot by plot." delay={0.3} />
            </span>
            <span className="t-hero-sub measure-wide mt-7 block">
              Dholera TP Scheme Maps — Draft TPS 1 to 6 (DSIRDA)
            </span>
          </h1>

          <FadeUp delay={0.5}>
            <p className="t-lede measure">
              DSIRDA&rsquo;s original plot and final plot plans for Draft TP
              Schemes 1 to 6, covering {villages.length} villages and
              zoomable down to the plot number. Find your village, read the
              final plot the scheme allots against your survey number, and see
              what to check before you buy land in Dholera — from a land and
              revenue practice that verifies Dholera titles.
            </p>
          </FadeUp>

          <FadeUp delay={0.65} className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
            {DHOLERA_SCHEMES.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="t-action border-b border-[#161513]/40 pb-1 transition-colors duration-300 hover:border-[#fe5545] hover:text-[#fe5545]"
              >
                {s.name.replace("Dholera ", "")} ↓
              </a>
            ))}
            <a
              href="#villages"
              className="t-action border-b border-[#161513]/40 pb-1 transition-colors duration-300 hover:border-[#fe5545] hover:text-[#fe5545]"
            >
              Find your village ↓
            </a>
          </FadeUp>
        </div>
      </section>

      {/* ── The maps ───────────────────────────────────────────── */}
      {DHOLERA_SCHEMES.map((s, i) => (
        <section
          key={s.id}
          id={s.id}
          aria-labelledby={`${s.id}-title`}
          className={`scroll-mt-24 border-t border-[#cdc6b9]/40 px-6 py-16 md:px-12 md:py-24 ${
            i % 2 === 0 ? "bg-[#eeebe5]" : ""
          }`}
        >
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="t-eyebrow mb-3">{s.plan}</p>
              <h2 id={`${s.id}-title`} className="t-section">
                {s.name}
              </h2>
            </div>
            <p className="t-meta inline-flex w-fit items-center gap-2 border border-[#fe5545] px-3 py-2 text-[#fe5545]">
              {s.status}
            </p>
          </div>

          <p className="t-body-sm measure-wide mb-6 text-[#161513]/75">{s.statusDetail}</p>

          <TpMapPlans map={zoomMapOf(s)} plans={s.plans ?? []} priority={i === 0} />

          <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3">
            <div>
              <p className="t-eyebrow mb-3">Villages (part)</p>
              <p className="t-body">{s.villages.map((v) => v.name).join(" · ")}</p>
              {s.totalAreaSqKm !== undefined && (
                <p className="t-body-sm mt-2 text-[#161513]/65">{s.totalAreaSqKm.toFixed(2)} sq km</p>
              )}
              {s.subSchemes.length > 0 && (
                <p className="t-body-sm mt-2 text-[#161513]/65">
                  Sub-schemes {s.subSchemes.join(" · ")}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <p className="t-eyebrow">TP Scheme {s.number} in detail</p>
              <p className="t-body-sm text-[#161513]/75">
                Village areas, what the plan shows and questions on this scheme.
              </p>
              <Link
                href={schemePath(s)}
                className="t-action text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
              >
                Dholera TP Scheme {s.number} map — full details →
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              <p className="t-eyebrow">Source</p>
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
          </div>
        </section>
      ))}

      {/* ── All six schemes ────────────────────────────────────── */}
      <section aria-labelledby="all-schemes" className="border-t border-[#cdc6b9]/40 px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="all-schemes" className="t-section mb-4">
            All Dholera TP schemes
          </h2>
          <DrawLine className="mb-12 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <ul className="grid grid-cols-1 border-t border-[#cdc6b9]/60 md:grid-cols-2 md:gap-x-12">
          {DHOLERA_ALL_SCHEMES.map((row) => {
            const hosted = DHOLERA_SCHEMES.find((s) => s.number === row.number);
            return (
              <li key={row.number} className="flex items-baseline justify-between gap-6 border-b border-[#cdc6b9]/60 py-5">
                <span>
                  <span className="t-card block">Draft TP Scheme {row.number}</span>
                  <span className="t-body-sm mt-1 block text-[#161513]/60">
                    {hosted
                      ? `${hosted.villages.map((v) => v.name).join(", ")} · sanctioned ${hosted.sanctioned}`
                      : "Plan not hosted here"}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  {hosted && (
                    <Link
                      href={schemePath(hosted)}
                      className="t-action text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
                    >
                      Map →
                    </Link>
                  )}
                  <a
                    href={row.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="t-meta text-[#161513]/55 transition-colors duration-200 hover:text-[#fe5545]"
                  >
                    DSIRDA ↗
                  </a>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="t-body mt-10 flex flex-wrap gap-x-10 gap-y-3">
          <Link href={DP_PATH} className="t-action transition-colors duration-200 hover:text-[#fe5545]">
            Development Plan land-use map →
          </Link>
          <Link href={DOCS_PATH} className="t-action transition-colors duration-200 hover:text-[#fe5545]">
            Sanction notifications and gazettes →
          </Link>
        </p>
      </section>

      {/* ── Village index ──────────────────────────────────────── */}
      <section aria-labelledby="villages" className="scroll-mt-24 bg-[#eeebe5] px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="villages" className="t-section mb-4">
            Find your village
          </h2>
          <p className="t-body measure mb-12 text-[#161513]/70">
            Each village below lies partly in the TP schemes listed beside it.
            A village can fall in more than one scheme, so check which scheme
            your survey number is in. A linked village name opens its
            Government of Gujarat village map, to find the survey number first.
          </p>
        </FadeUp>
        <ul className="grid grid-cols-1 border-t border-[#cdc6b9]/60 sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-3">
          {villages.map((v) => (
            <li key={v.village} className="flex items-baseline justify-between gap-6 border-b border-[#cdc6b9]/60 py-4">
              <span className="t-card">
                {neighbourSlug(v.village) ? (
                  <Link
                    href={`${VILLAGES_PATH}/${neighbourSlug(v.village)}`}
                    aria-label={`${v.village} village map`}
                    className="transition-colors duration-200 hover:text-[#fe5545]"
                  >
                    {v.village}
                  </Link>
                ) : (
                  v.village
                )}
              </span>
              <span className="flex gap-3">
                {v.schemes.map((n) => {
                  const s = DHOLERA_SCHEMES.find((x) => x.number === n)!;
                  return (
                    <Link
                      key={n}
                      href={schemePath(s)}
                      aria-label={`${v.village} on Dholera TP Scheme ${n} map`}
                      className="t-action text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
                    >
                      TPS-{n}
                    </Link>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Reading the map ────────────────────────────────────── */}
      <section aria-labelledby="legend-title" className="border-t border-[#cdc6b9]/40 px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="legend-title" className="t-section mb-4">
            Reading the map
          </h2>
          <DrawLine className="mb-12 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <dl className="grid grid-cols-1 gap-x-16 md:grid-cols-2">
          {LEGEND.map((row) => (
            <div key={row.term} className="border-b border-[#cdc6b9]/60 py-5">
              <dt className="t-card mb-2">{row.term}</dt>
              <dd className="t-body text-[#161513]/75">{row.meaning}</dd>
            </div>
          ))}
        </dl>
        <p className="t-body-sm measure-wide mt-8 text-[#161513]/65">
          Every plan is marked &ldquo;this plan should not be used for
          measurements&rdquo;. Read positions and numbers from them; take
          areas from the scheme documents and the revenue record.
        </p>
      </section>

      {/* ── OP vs FP ───────────────────────────────────────────── */}
      <section aria-labelledby="opfp-title" className="bg-[#eeebe5] px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="opfp-title" className="t-section mb-4">
            Original plot and final plot
          </h2>
          <DrawLine className="mb-12 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <div className="measure-wide space-y-6">
          <p className="t-lede">
            A town planning scheme takes the existing holdings in an area —
            each one an <strong>original plot (OP)</strong>, traced to its
            survey number — and redraws them around new roads and public
            plots. Each holder is allotted a <strong>final plot (FP)</strong>{" "}
            in return.
          </p>
          <p className="t-body">
            The final plot is usually smaller than the original holding. The
            sanction notifications for TP Schemes 3 and 5 direct an average
            deduction of 50%, except for gauchar, water bodies, religious
            places, burial grounds and crematoria. The deduction for a given
            plot is fixed in the scheme documents.
          </p>
          <p className="t-body">
            Under the Gujarat Town Planning and Urban Development Act, 1976 a
            scheme moves from a declaration of intention (section 41) to a
            draft scheme (section 42), which is sanctioned under section 48;
            the Town Planning Officer then prepares the preliminary and final
            schemes. In the Dholera Special Investment Region the sanctioning
            Apex Authority is the Gujarat Infrastructure Development Board,
            acting under the Gujarat Special Investment Region Act, 2009. For
            TP Scheme 3, DSIRDA declared its intention on 5 January 2012 and
            submitted the draft on 13 December 2012; GIDB sanctioned it on 24
            October 2013.
          </p>
        </div>
      </section>

      {/* ── Before you buy ─────────────────────────────────────── */}
      <section aria-labelledby="buy-title" className="px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="buy-title" className="t-section mb-4">
            Before you buy a plot in Dholera
          </h2>
          <DrawLine className="mb-16 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <div className="grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-10">
          {CHECKLIST.map((item, i) => (
            <FadeUp key={item.heading} delay={(i % 3) * 0.08}>
              <span className="t-section mb-6 block leading-none text-[#fe5545]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="t-card mb-4">{item.heading}</h3>
              <p className="t-body">{item.body}</p>
            </FadeUp>
          ))}
        </div>
        <FadeUp delay={0.2} className="mt-16">
          <Link
            href="/land-due-diligence-in-gujarat"
            className="t-action group inline-flex items-center gap-2 border-b border-[#161513]/40 pb-1 text-[#161513] transition-colors duration-300 hover:border-[#fe5545] hover:text-[#fe5545]"
          >
            Land due diligence in Gujarat
            <span className="text-[#fe5545] transition-transform duration-300 group-hover:translate-x-1.5">→</span>
          </Link>
        </FadeUp>
      </section>

      <FaqSection
        faqs={DHOLERA_FAQS}
        eyebrow="Dholera"
        title="Dholera map — common questions"
        className="border-t border-[#cdc6b9]/40"
      />

      {/* ── Close ──────────────────────────────────────────────── */}
      <section className="border-t border-[#cdc6b9]/40 bg-[#ece2cf] px-6 py-20 md:px-12 md:py-24">
        <FadeUp>
          <div className="grid grid-cols-1 items-end gap-10 md:grid-cols-2 md:gap-16">
            <div>
              <p className="t-eyebrow mb-4">Buying in Dholera?</p>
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

      <DholeraDisclaimer schemes={DHOLERA_SCHEMES} />

      <Footer />
    </main>
  );
}
