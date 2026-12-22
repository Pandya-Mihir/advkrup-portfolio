"use client";

import { useState } from "react";
import { TpMapViewer } from "@/components/ui/tp-map-viewer";
import type { TpPlan, ZoomMap } from "@/lib/seo/dholera";

/**
 * A scheme's map with a switch between its combined OP & FP plan and its
 * separate original plot (OP) and final plot (FP) plans, where we have them.
 *
 * The combined plan is what the server renders and search engines index;
 * the others load only when chosen. The viewer is keyed by the plan, so a
 * switch starts the new plan at the whole sheet, with no tiles.
 */
const NOTES = {
  op: "Original plot plan: each holding with its survey number and original plot (OP) number.",
  fp: "Final plot plan: the final plots (FP), roads and public purpose plots the scheme proposes.",
};

export function TpMapPlans({
  map,
  plans,
  priority = false,
}: {
  map: ZoomMap;
  plans: TpPlan[];
  priority?: boolean;
}) {
  const [kind, setKind] = useState<"op-fp" | TpPlan["kind"]>("op-fp");
  const plan = plans.find((p) => p.kind === kind);

  if (plans.length === 0) return <TpMapViewer map={map} priority={priority} />;

  const options = [{ kind: "op-fp" as const, label: "OP & FP" }, ...plans];
  return (
    <div>
      <div role="group" aria-label="Plan shown" className="mb-4 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.kind}
            type="button"
            aria-pressed={kind === o.kind}
            onClick={() => setKind(o.kind)}
            className={`t-meta border px-3 py-2 transition-colors duration-200 ${
              kind === o.kind
                ? "border-[#161513] bg-[#161513] text-[#f6f4f0]"
                : "border-[#cdc6b9] bg-[#f6f4f0] text-[#161513] hover:border-[#161513]"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      {plan ? (
        <>
          <TpMapViewer key={plan.kind} map={plan.map} note={NOTES[plan.kind]} />
          <a
            href={plan.pdf}
            download
            className="t-action mt-4 inline-block text-[#fe5545] transition-colors duration-200 hover:text-[#161513]"
          >
            Download the {plan.label.toLowerCase()} plan (PDF) →
          </a>
        </>
      ) : (
        <TpMapViewer key="op-fp" map={map} priority={priority} />
      )}
    </div>
  );
}
