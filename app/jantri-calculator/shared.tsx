// Small pieces shared by the location step's components.
import { Loader2 } from "lucide-react";
import type { DistrictData } from "@/lib/jantri/types";
import { ALIASES } from "@/lib/jantri/aliases";
import { t, type Lang, type StringKey } from "@/lib/jantri/strings";
import type { Picked } from "./calculator";

/** A district file's load state. */
export type Load = { status: "loading" } | { status: "error"; error: string } | { status: "ready"; data: DistrictData };

export const placeKey = (p: { district: string; taluka: string; area: string }) => `${p.district}|${p.taluka}|${p.area}`;
export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
export const aliasOf = (p: { district: string; taluka: string; area: string }) =>
  ALIASES.find((a) => a.district === p.district && (a.taluka ?? "") === p.taluka && (a.area ?? "SODHI") === p.area);

export function Spinner({ text }: { text: string }) {
  return (
    <p role="status" className="t-body flex items-center gap-3 text-[#161513]/70">
      <Loader2 aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin text-[#fe5545]" />
      {text}
    </p>
  );
}

export function ErrorBox({ lang, text, detail, onRetry }: { lang: Lang; text: string; detail?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="border-l-2 border-[#fe5545] bg-white/60 px-5 py-4">
      <p className="t-body">{text}</p>
      {detail && <p className="t-body-sm mt-1 break-words text-[#161513]/60">{detail}</p>}
      <button
        type="button"
        onClick={onRetry}
        className="t-action mt-4 bg-[#161513] px-6 py-3 text-[#f6f4f0] transition-colors duration-200 hover:bg-[#fe5545]"
      >
        {t("status.retry", lang)}
      </button>
    </div>
  );
}

export function PlaceLine({ lang, p }: { lang: Lang; p: Picked }) {
  return (
    <>
      <span className="t-card block break-words">
        {p.alias ? `${titleCase(p.alias)} · ${p.area}` : p.area}
      </span>
      <span className="t-meta mt-1 block break-words">
        {[p.taluka, p.district, p.tp !== null ? t("row.tp", lang, { tp: p.tp }) : null,
          ...p.books.map((b) => t(b === "na" && p.gamtalOnly ? "book.gamtalOnly" : (`book.${b}` as StringKey), lang))].filter(Boolean).join(" · ")}
      </span>
    </>
  );
}
