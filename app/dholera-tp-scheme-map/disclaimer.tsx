import type { TpScheme } from "@/lib/seo/dholera";
import { DHOLERA_UPDATED } from "@/lib/seo/dholera";

export const DHOLERA_CREDIT =
  "Dholera Special Investment Regional Development Authority (DSIRDA), Gandhinagar";

/**
 * Source credit and disclaimer, shared by the master map page and every
 * scheme page: the maps are DSIRDA's draft plans, reproduced for reference.
 */
export function DholeraDisclaimer({ schemes }: { schemes: TpScheme[] }) {
  return (
    <section aria-label="Source and disclaimer" className="border-t border-[#cdc6b9]/40 px-8 py-10 md:px-12">
      <p className="t-body-sm measure-wide text-[#161513]/60">
        Maps: {DHOLERA_CREDIT}, published on{" "}
        {schemes.map((s, i) => (
          <span key={s.id}>
            {i > 0 && (i === schemes.length - 1 ? " and " : ", ")}
            <a
              href={s.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[#fe5545]"
            >
              {s.sourceUrl.replace("https://", "")}
            </a>
          </span>
        ))}
        . Reproduced from DSIRDA&rsquo;s public documents for reference. This
        is not an official copy and this site is not affiliated with DSIRDA.
        The plans are not for measurement, and draft schemes can change before
        the final scheme. Verify any plot with DSIRDA and the revenue record
        before relying on it. Facts checked{" "}
        {new Date(DHOLERA_UPDATED).toLocaleDateString("en-IN", {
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
