"use client";

import { useEffect, useState } from "react";

export type TocItem = { id: string; text: string };

/**
 * "In this guide": the post's section headings as jump links.
 *
 * On large screens it is an always-open list that marks the section being
 * read; on phones it folds into a disclosure above the article so it does
 * not push the text down. Jumping uses plain #anchors, so it works without
 * JavaScript and the global smooth-scroll and scroll-padding apply.
 */
export function TableOfContents({ items }: { items: TocItem[] }) {
  const active = useActiveHeading(items);
  if (items.length < 2) return null;

  const list = (closeOnPick = false) => (
    <ol className="space-y-1 border-l border-[#161513]/10">
      {items.map((item, i) => {
        const isActive = item.id === active;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={
                closeOnPick
                  ? (e) => e.currentTarget.closest("details")?.removeAttribute("open")
                  : undefined
              }
              aria-current={isActive ? "location" : undefined}
              className={`-ml-px flex gap-3 border-l py-1.5 pl-4 pr-2 text-[0.9rem] leading-snug transition-colors duration-200 ${
                isActive
                  ? "border-[#c43b27] text-[#161513]"
                  : "border-transparent text-[#161513]/55 hover:text-[#c43b27]"
              }`}
            >
              <span className="tabular-nums text-[#161513]/30">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{item.text}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <>
      {/* Phones and tablets */}
      <details className="group border-y border-[#161513]/10 py-4 lg:hidden">
        <summary className="t-eyebrow flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          In this guide · {items.length} sections
          <span className="text-lg leading-none transition-transform duration-200 group-open:rotate-45">
            +
          </span>
        </summary>
        <div className="mt-4">
          {/* Fold the list away once a section is picked. */}
          {list(true)}
        </div>
      </details>

      {/* Desktop */}
      <nav aria-label="In this guide" className="hidden lg:block">
        <span className="t-eyebrow mb-4 block">In this guide</span>
        {list()}
      </nav>
    </>
  );
}

/** The last heading that has scrolled past the top of the viewport. */
function useActiveHeading(items: TocItem[]): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const headings = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      let current: string | null = null;
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= line) current = h.id;
        else break;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items]);

  return active;
}
