// "Find no. N in all K matching areas" (A §13): the number run across every same-named place.
import type { NumberKind } from "@/lib/jantri/types";
import { normNumber } from "@/lib/jantri/match";
import { matchAll, rowsOf, type Side } from "@/lib/jantri/lookup";
import { t, type Lang } from "@/lib/jantri/strings";
import type { Picked } from "./calculator";
import { PlaceLine, placeKey, type Load } from "./shared";

export type FindAll = { number: string; kind: NumberKind; hint: Side | null; places: Picked[] };

export function FindAllList({
  lang, findAll, districts, onPick, onRetry,
}: {
  lang: Lang; findAll: FindAll; districts: Record<string, Load>; onPick: (p: Picked) => void; onRetry: () => void;
}) {
  const rows = findAll.places.map((p) => {
    const load = districts[p.district];
    const count = load?.status === "ready"
      ? matchAll(rowsOf(load.data, p, findAll.kind), findAll.number).filter((m) => m.how !== "others").length
      : null;
    return { p, load, count };
  });
  const failed = rows.some((r) => r.load?.status === "error");
  return (
    <div className="flex min-w-0 flex-col gap-3 bg-white/60 p-4">
      <ul className="flex min-w-0 flex-col gap-3">
        {rows.map(({ p, load, count }) => (
          <li key={placeKey(p)} className="min-w-0">
            <button type="button" onClick={() => onPick(p)} className="block w-full min-w-0 text-left hover:text-[#fe5545]">
              <PlaceLine lang={lang} p={p} />
              <span className="t-body-sm block">
                {load?.status === "error"
                  ? t("status.errorDistrict", lang, { district: p.district })
                  : count === null
                    ? t("status.loadingDistrict", lang, { district: p.district })
                    : t("match.rows", lang, { count, number: normNumber(findAll.number) })}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {failed && (
        <button type="button" onClick={onRetry} className="t-action self-start bg-[#161513] px-6 py-3 text-[#f6f4f0] hover:bg-[#fe5545]">
          {t("status.retry", lang)}
        </button>
      )}
    </div>
  );
}
