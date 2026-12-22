import Link from "next/link";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { FadeUp, DrawLine } from "@/components/ui/animations";
import { TpMapViewer } from "@/components/ui/tp-map-viewer";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqSection } from "@/components/seo/faq-section";
import { breadcrumbSchema, faqSchema, graph, imageObjectSchema, webPageSchema } from "@/lib/seo/schema";
import { abs } from "@/lib/seo/site";
import type { ZoomMap } from "@/lib/seo/dholera";
import {
  DHOLERA_DOCS,
  DOCS_PATH,
  DOCS_UPDATED,
  DP_DESCRIPTION,
  DP_FAQS,
  DP_PATH,
  DP_TITLE,
  LAND_USE_ZONES,
} from "@/lib/seo/dholera-docs";
import { DocRow, DocsClose, DocsDisclaimer, DocsHero, docsMetadata } from "../dholera-sir-documents/shared";

/**
 * The Dholera Development Plan — `/dholera-development-plan`.
 *
 * DSIRDA's proposed land-use plan 2010–2040 as a zoomable map (cut to the
 * drawing by `scripts/render-tp-maps/build.mjs`), its 15 zones and the
 * sanction history, with the documents behind it.
 */
const MAPS = "/maps/dholera";
const SHARE = `${MAPS}/dholera-development-plan-land-use-share.jpg`;

const LAND_USE_MAP: ZoomMap = {
  name: "Dholera Development Plan land-use map",
  alt: "Dholera SIR Development Plan proposed land-use map 2010–2040 (DSIRDA), showing industrial, residential, city centre, high access corridor and other zones",
  preview: { src: `${MAPS}/dholera-development-plan-land-use-map.webp`, width: 1600, height: 1125 },
  grid: { fullWidth: 10000, fullHeight: 7032, tileSize: 2000, cols: 5, rows: 4 },
  midTiles: {
    grid: { fullWidth: 6000, fullHeight: 4219, tileSize: 2000, cols: 3, rows: 3 },
    base: `${MAPS}/dholera-development-plan-land-use-map-tiles-6000`,
  },
  tileBase: `${MAPS}/dholera-development-plan-land-use-map-tiles`,
};

export const metadata = docsMetadata({
  path: DP_PATH,
  title: DP_TITLE,
  description: DP_DESCRIPTION,
  keywords: [
    "dholera development plan",
    "dholera land use map",
    "dholera sir land use plan",
    "dholera zoning map",
    "dholera master plan",
    "dholera development plan 2040",
  ],
  image: SHARE,
  imageAlt: LAND_USE_MAP.alt,
});

const trail = [
  { name: "Home", path: "/" },
  { name: "Dholera SIR Documents", path: DOCS_PATH },
  { name: "Development Plan", path: DP_PATH },
];

const HISTORY = [
  { date: "24 December 2010", what: "DSIRDA submits the Draft Development Plan with the GDCR to the Apex Authority." },
  { date: "5 January 2011", what: "The draft is published." },
  { date: "5 January 2012", what: "Its modifications are published." },
  { date: "31 May 2012", what: "The plan is submitted under section 16 of the SIR Act." },
  { date: "10 September 2012", what: "The Apex Authority (GIDB) sanctions it as the Final Development Plan, in force the same day (SIRAA/01/2012/525)." },
];

const docs = DHOLERA_DOCS.filter((d) => d.group === "development-plan");

export default function DevelopmentPlanPage() {
  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <JsonLd
        id="schema-dholera-dp"
        data={graph(
          webPageSchema({
            path: DP_PATH,
            name: DP_TITLE,
            description: DP_DESCRIPTION,
            primaryImage: abs(LAND_USE_MAP.preview.src),
            dateModified: DOCS_UPDATED,
          }),
          breadcrumbSchema(trail),
          faqSchema(DP_FAQS, DP_PATH),
          imageObjectSchema({
            path: DP_PATH,
            id: "map",
            contentUrl: LAND_USE_MAP.preview.src,
            name: "Dholera Development Plan — proposed land-use plan 2010–2040",
            caption: LAND_USE_MAP.alt,
            width: LAND_USE_MAP.preview.width,
            height: LAND_USE_MAP.preview.height,
            creditText: "Dholera Special Investment Regional Development Authority (DSIRDA), Gandhinagar",
          })
        )}
      />

      <Navbar />

      <DocsHero
        crumb="Development Plan"
        eyebrow="Dholera SIR · Development Plan"
        display={["Every zone,", "on one map."]}
        h1="Dholera Development Plan and land-use map, 2010–2040"
      >
        DSIRDA&rsquo;s proposed land-use plan for the whole Dholera Special
        Investment Region, sanctioned by the Apex Authority (GIDB) on 10
        September 2012. Zoom in to see which zone an area falls in.
      </DocsHero>

      {/* ── The map ────────────────────────────────────────────── */}
      <section aria-labelledby="map-title" className="border-t border-[#cdc6b9]/40 bg-[#eeebe5] px-6 py-16 md:px-12 md:py-24">
        <div className="mb-8">
          <p className="t-eyebrow mb-3">Proposed land-use plan 2010–2040</p>
          <h2 id="map-title" className="t-section">
            Dholera land-use map
          </h2>
        </div>
        <p className="t-body-sm measure-wide mb-6 text-[#161513]/75">
          The title block reads &ldquo;Draft Development Plan&rdquo; and, beside
          it, &ldquo;Sanctioned by Apex Authority (GIDB) on 10/09/2012 and came
          into force on 10-09-2012&rdquo;. Not to scale.
        </p>
        <TpMapViewer map={LAND_USE_MAP} priority note="Colours are the zones listed below and in the map's own legend." />
        <a
          href={`${MAPS}/dholera-development-plan-land-use-map.pdf`}
          download
          className="t-action mt-8 inline-block text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
        >
          Download the land-use plan (PDF, DSIRDA) →
        </a>
      </section>

      {/* ── Zones ──────────────────────────────────────────────── */}
      <section aria-labelledby="zones-title" className="px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="zones-title" className="t-section mb-4">
            The 15 land-use zones
          </h2>
          <p className="t-body measure mb-10 text-[#161513]/70">
            As named in the plan&rsquo;s legend. What each zone permits is set
            by chapter 10 of the GDCR.
          </p>
          <DrawLine className="mb-10 h-px w-full bg-[#cdc6b9]/30" />
        </FadeUp>
        <ul className="grid grid-cols-1 gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {LAND_USE_ZONES.map((z) => (
            <li key={z.name} className="t-body flex items-center gap-4">
              <span aria-hidden="true" className="h-5 w-8 shrink-0 border border-[#161513]/20" style={{ background: z.colour }} />
              {z.name}
            </li>
          ))}
        </ul>
        <Link
          href="/dholera-gdcr"
          className="t-action mt-10 inline-block border-b border-[#161513]/40 pb-1 transition-colors duration-300 hover:border-[#fe5545] hover:text-[#fe5545]"
        >
          The GDCR, chapter by chapter →
        </Link>
      </section>

      {/* ── History ────────────────────────────────────────────── */}
      <section aria-labelledby="history-title" className="bg-[#eeebe5] px-8 py-20 md:px-12 md:py-28">
        <FadeUp>
          <h2 id="history-title" className="t-section mb-10">
            From draft to sanction
          </h2>
        </FadeUp>
        <ol className="max-w-4xl border-t border-[#cdc6b9]/60">
          {HISTORY.map((h) => (
            <li key={h.date} className="grid grid-cols-1 gap-2 border-b border-[#cdc6b9]/60 py-5 md:grid-cols-4 md:gap-8">
              <span className="t-meta text-[#161513]/65">{h.date}</span>
              <span className="t-body md:col-span-3">{h.what}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Documents ──────────────────────────────────────────── */}
      <section aria-labelledby="docs-title" className="px-8 py-16 md:px-12 md:py-24">
        <h2 id="docs-title" className="t-section mb-6">
          Development Plan documents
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

      <FaqSection
        faqs={DP_FAQS}
        eyebrow="Dholera Development Plan"
        title="Development Plan — common questions"
        className="border-t border-[#cdc6b9]/40"
      />

      <DocsClose eyebrow="Buying in Dholera?" />
      <DocsDisclaimer />
      <Footer />
    </main>
  );
}
