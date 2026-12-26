import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { ALL_CONFIRMED, OWNER_ITEMS } from "@/lib/jantri/rules";
import { ALIASES } from "@/lib/jantri/aliases";
import { t, type Lang } from "@/lib/jantri/strings";
// Server only: both modules carry the scheme data. The client gets the small
// link map built below as a prop.
import { DHOLERA_SCHEMES, schemePath } from "@/lib/seo/dholera";
import { DHOLERA_VILLAGES, villagePath } from "@/lib/seo/dholera-villages";
import { Calculator, type DholeraLinks } from "./calculator";
import "./print.css";

/**
 * The Gujarat jantri and stamp duty calculator — `/jantri-calculator`.
 *
 * Kept out of the menu, the sitemap and the Services page, and marked
 * noindex, until the owner confirms every item in OWNER_ITEMS (launch is a
 * separate step). `?lang=gu` opens it in Gujarati; `?village=` pre-fills the
 * search box.
 */
const TITLE = "Gujarat Jantri Rate & Stamp Duty Calculator";
const DESCRIPTION =
  "Find a property in the Gujarat jantri, get its current jantri value at the 2023 multipliers, and see the stamp duty and registration fee, with the working.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/jantri-calculator" },
  robots: ALL_CONFIRMED ? undefined : { index: false, follow: false },
};

const fold = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, "");

/**
 * The Dholera village and TP scheme pages for each Dholera village, keyed
 * `${district}|${taluka}|${area}` as the 2011 books name it (Sodhi, with no
 * 2011 rows, as SODHI). Matched by name: the alias table uses today's
 * spellings and the site's pages their own (Ambli, Otariya, Mingalpur).
 */
function dholeraLinks(): DholeraLinks {
  const out: DholeraLinks = {};
  for (const a of ALIASES) {
    const names = new Set([a.name, ...(a.also ?? []), ...(a.area ? [a.area] : [])].map(fold));
    const village = DHOLERA_VILLAGES.find((v) => [v.name, ...v.altNames].some((n) => names.has(fold(n))));
    const schemes = DHOLERA_SCHEMES.filter((s) => s.villages.some((v) => names.has(fold(v.name))))
      .sort((x, y) => x.number - y.number)
      .map((s) => ({ n: s.number, href: schemePath(s) }));
    if (!village && schemes.length === 0) continue;
    out[`${a.district}|${a.taluka ?? ""}|${a.area ?? a.name}`] = {
      ...(village ? { village: villagePath(village) } : {}),
      schemes,
    };
  }
  return out;
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function JantriCalculatorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const lang: Lang = one(params.lang) === "gu" ? "gu" : "en";
  const village = one(params.village)?.slice(0, 80) ?? "";
  const unconfirmed = OWNER_ITEMS.filter((i) => !i.confirmed);

  return (
    <main className="bg-[#f6f4f0] text-[#161513]">
      <Navbar />

      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-6 pb-10 pt-36 md:px-12 md:pb-14 md:pt-40">
        <div className="relative z-10 w-full max-w-6xl">
          <nav aria-label="Breadcrumb" className="mb-8">
            <ol className="t-meta flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="transition-colors hover:text-[#fe5545]">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="text-[#fe5545]">Jantri Calculator</li>
            </ol>
          </nav>
          <div className="mb-8 flex items-center gap-4">
            <span className="h-px w-6 bg-[#fe5545]" />
            <span className="t-eyebrow">Jantri 2011 · GR 13-04-2023</span>
          </div>
          <h1 className="t-display-sm measure-wide mb-8">{t("page.title", lang)}</h1>
          <p className="t-lede measure">{t("page.intro", lang)}</p>
        </div>
      </section>

      {process.env.NODE_ENV === "development" && !ALL_CONFIRMED && (
        <section
          aria-label="Unconfirmed rules"
          className="mx-6 mb-10 border-l-2 border-[#fe5545] bg-[#ece2cf] px-5 py-5 md:mx-12"
        >
          <p className="t-meta mb-3 text-[#161513]">
            Development only · {unconfirmed.length} rules await the owner&rsquo;s confirmation
          </p>
          <ol className="t-body-sm measure-wide list-decimal space-y-1 pl-5">
            {unconfirmed.map((i) => (
              <li key={i.id}>{i.text}</li>
            ))}
          </ol>
        </section>
      )}

      <Calculator initialLang={lang} initialVillage={village} dholeraLinks={dholeraLinks()} />

      {/* ── Source and disclaimer ──────────────────────────────── */}
      <section aria-label="Source and disclaimer" className="border-t border-[#cdc6b9]/40 px-6 py-10 md:px-12">
        <p className="t-body-sm measure-wide mb-3 text-[#161513]/70">{t("credit", lang)}</p>
        <p className="t-body-sm measure-wide text-[#161513]/60">{t("disclaimer", lang)}</p>
      </section>

      <Footer />
    </main>
  );
}
