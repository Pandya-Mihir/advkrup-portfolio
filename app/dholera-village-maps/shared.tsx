import Link from "next/link";
import { FadeUp, DrawLine } from "@/components/ui/animations";
import { DHOLERA_PATH } from "@/lib/seo/dholera";
import { VILLAGES_UPDATED } from "@/lib/seo/dholera-villages";

export const VILLAGES_CREDIT = "Government of Gujarat, Village Map of Gujarat State";

/**
 * Source credit and disclaimer, shared by the master village page and every
 * village page. The maps carry the Government's own note that they are for
 * official use only, not to scale and not for measurement; this repeats it.
 */
export function VillagesDisclaimer() {
  return (
    <section aria-label="Source and disclaimer" className="border-t border-[#cdc6b9]/40 px-8 py-10 md:px-12">
      <p className="t-body-sm measure-wide text-[#161513]/60">
        Maps: {VILLAGES_CREDIT}. Each map is marked &ldquo;For official use
        only&rdquo;. Reproduced for reference and identification only. This is
        not an official copy, and this site is not affiliated with the
        Government of Gujarat. The maps are not to scale and cannot be used
        for measurement. For any transaction, obtain a certified map from the
        District Inspector of Land Records (DILR) and check the revenue
        record. Facts checked{" "}
        {new Date(VILLAGES_UPDATED).toLocaleDateString("en-IN", {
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

const STEPS = [
  {
    title: "Find the survey number",
    body: "Zoom in on the village map and find your holding's survey number. A number written with \"/P\" or \"paiki\" is part of a holding that has been split.",
  },
  {
    title: "Open the TP scheme map",
    body: "Open the Dholera TP scheme map that covers the village and zoom in to the same village. The survey numbers there are printed in black.",
  },
  {
    title: "Read the OP and FP",
    body: "Beside the survey number, the original plot (OP) number is in green and the final plot (FP) number in red. Confirm the FP and its area with DSIRDA before relying on it.",
  },
];

/** "From survey number to final plot" — how the village map and TP map connect. */
export function SurveyToFinalPlot({ schemeLinks }: { schemeLinks?: { href: string; label: string }[] }) {
  return (
    <section aria-labelledby="trace-title" className="bg-[#eeebe5] px-8 py-20 md:px-12 md:py-28">
      <FadeUp>
        <h2 id="trace-title" className="t-section mb-4">
          From survey number to final plot
        </h2>
        <DrawLine className="mb-12 h-px w-full bg-[#cdc6b9]/30" />
      </FadeUp>
      <ol className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
        {STEPS.map((step, i) => (
          <li key={step.title} className="border-l-2 border-[#fe5545] pl-5">
            <p className="t-meta mb-2 text-[#161513]/60">Step {i + 1}</p>
            <h3 className="t-card mb-3">{step.title}</h3>
            <p className="t-body text-[#161513]/80">{step.body}</p>
          </li>
        ))}
      </ol>
      <ul className="mt-12 flex flex-wrap gap-x-10 gap-y-3">
        {(schemeLinks ?? [{ href: DHOLERA_PATH, label: "All Dholera TP scheme maps" }]).map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="t-action text-[#161513] transition-colors duration-200 hover:text-[#fe5545]">
              {l.label} →
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
