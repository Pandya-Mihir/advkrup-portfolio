import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { HeroReveal, FadeUp } from "@/components/ui/animations";
import { WordReveal } from "@/components/ui/parallax";
import { PRACTICE } from "@/lib/seo/site";
import { DOCS_PATH, DOCS_UPDATED, type DholeraDoc } from "@/lib/seo/dholera-docs";

/**
 * Pieces shared by the Dholera SIR documents library and the Development
 * Plan, GDCR and SIR Act pages: metadata, hero, a document's download row,
 * the closing call and the source disclaimer.
 */

export function docsMetadata(opts: {
  path: string;
  title: string;
  description: string;
  keywords: string[];
  image: string;
  imageAlt: string;
}): Metadata {
  // Written out in full: a page's openGraph and twitter REPLACE the
  // layout's in this Next version (see app/areas/page.tsx).
  return {
    title: { absolute: opts.title },
    description: opts.description,
    keywords: opts.keywords,
    alternates: { canonical: opts.path },
    openGraph: {
      type: "website",
      url: opts.path,
      siteName: PRACTICE.name,
      locale: "en_IN",
      title: opts.title,
      description: opts.description,
      images: [{ url: opts.image, width: 1200, height: 630, alt: opts.imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      site: "@SavjaniKrupal",
      creator: "@SavjaniKrupal",
      title: opts.title,
      description: opts.description,
      images: [opts.image],
    },
  };
}

export function DocsHero({
  crumb,
  eyebrow,
  display,
  h1,
  children,
}: {
  crumb: string;
  eyebrow: string;
  display: [string, string];
  h1: string;
  children: ReactNode;
}) {
  return (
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
              {crumb !== "Dholera SIR Documents" && (
                <>
                  <li>
                    <Link href={DOCS_PATH} className="transition-colors hover:text-[#fe5545]">
                      Dholera SIR Documents
                    </Link>
                  </li>
                  <li aria-hidden="true">/</li>
                </>
              )}
              <li className="text-[#fe5545]">{crumb}</li>
            </ol>
          </nav>
        </HeroReveal>

        <HeroReveal delay={0.05}>
          <div className="mb-8 flex items-center gap-4">
            <span className="h-px w-6 bg-[#fe5545]" />
            <span className="t-eyebrow">{eyebrow}</span>
          </div>
        </HeroReveal>

        <h1 className="mb-10">
          <span className="t-display block">
            <WordReveal text={display[0]} delay={0.1} />
            <br />
            <WordReveal text={display[1]} delay={0.3} />
          </span>
          <span className="t-hero-sub measure-wide mt-7 block">{h1}</span>
        </h1>

        <FadeUp delay={0.5}>
          <p className="t-lede measure">{children}</p>
        </FadeUp>
      </div>
    </section>
  );
}

/** One document: what it is, as printed, with its PDF. */
export function DocRow({ doc }: { doc: DholeraDoc }) {
  return (
    <li id={doc.id} className="grid scroll-mt-28 grid-cols-1 gap-4 border-b border-[#cdc6b9]/60 py-8 md:grid-cols-12 md:gap-10">
      <div className="md:col-span-4">
        <h3 className="t-card mb-2">{doc.title}</h3>
        <p className="t-body-sm text-[#161513]/65">{doc.issuer}</p>
      </div>
      <div className="md:col-span-5">
        <p className="t-body text-[#161513]/80">{doc.summary}</p>
        <dl className="t-body-sm mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[#161513]/70">
          {doc.number && (
            <>
              <dt>No.</dt>
              <dd>{doc.number}</dd>
            </>
          )}
          <dt>Date</dt>
          <dd>{doc.date}</dd>
          <dt>Language</dt>
          <dd>
            {doc.language} · {doc.pages} {doc.pages === 1 ? "page" : "pages"}
          </dd>
        </dl>
      </div>
      <div className="flex flex-col gap-3 md:col-span-3">
        <a
          href={doc.file}
          download
          className="t-action text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
        >
          Download PDF →
        </a>
        {doc.related && (
          <Link
            href={doc.related.href}
            className="t-action text-[#161513]/70 transition-colors duration-200 hover:text-[#fe5545]"
          >
            {doc.related.label} →
          </Link>
        )}
      </div>
    </li>
  );
}

export function DocsClose({ eyebrow }: { eyebrow: string }) {
  return (
    <section className="border-t border-[#cdc6b9]/40 bg-[#ece2cf] px-6 py-20 md:px-12 md:py-24">
      <FadeUp>
        <div className="grid grid-cols-1 items-end gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <p className="t-eyebrow mb-4">{eyebrow}</p>
            <h2 className="t-section measure">
              Get the plot checked against the Development Plan, the TP scheme
              and the revenue record before you pay.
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
  );
}

export const DOCS_CREDIT =
  "Government of Gujarat; SIR Apex Authority (GIDB); Dholera Special Investment Regional Development Authority (DSIRDA)";

export function DocsDisclaimer() {
  return (
    <section aria-label="Source and disclaimer" className="border-t border-[#cdc6b9]/40 px-8 py-10 md:px-12">
      <p className="t-body-sm measure-wide text-[#161513]/60">
        Documents: {DOCS_CREDIT}. Reproduced from public documents for
        reference; DSIRDA&rsquo;s plans state that no part may be reproduced
        without its written permission. These are not official copies, and
        this site is not affiliated with any of these bodies. Summaries are
        ours and are not legal advice. Plans are not to scale and not for
        measurement. For any transaction, rely on the copy in the Gazette or
        from DSIRDA and check the revenue record. Facts checked{" "}
        {new Date(DOCS_UPDATED).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
          // The build may run in any timezone; the date is an Indian one.
          timeZone: "Asia/Kolkata",
        })}
        .
      </p>
    </section>
  );
}
