"use client";

import { useEffect, useRef, useState } from "react";
import { select, zoom, zoomIdentity, zoomTransform, type ZoomBehavior } from "d3";
import {
  clampTransform,
  maxZoomFor,
  shouldLoadDetail,
  visibleTiles,
  wheelFilter,
} from "@/lib/tp-map/tiles";
import { tileUrl, type TpScheme } from "@/lib/seo/dholera";

/**
 * A zoomable TP scheme map.
 *
 * The 1600 px preview is a real <img> in the server HTML — it is what search
 * engines index and what a visitor sees first. Zooming past the point where
 * the preview would be upscaled mounts the 2000 px tiles of the 8000 px
 * render, and only the ones in view: a whole 45 MP render decoded at once is
 * what crashes mobile Safari.
 *
 * Gestures are split with the page it sits in (see wheelFilter): a plain
 * wheel or one-finger swipe scrolls past an unzoomed map; ctrl/⌘ + wheel,
 * pinch, drag, double-click and the buttons zoom it.
 */
const CONTROLS = [
  { label: "Zoom in", text: "+", factor: 2 },
  { label: "Zoom out", text: "−", factor: 0.5 },
  { label: "Reset zoom", text: "⟲", factor: 0 },
];

export function TpMapViewer({ scheme, priority = false }: { scheme: TpScheme; priority?: boolean }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const tileKeyRef = useRef("");
  const [tiles, setTiles] = useState<{ row: number; col: number }[]>([]);
  const [zoomed, setZoomed] = useState(false);

  const { grid, preview } = scheme;

  useEffect(() => {
    const frame = frameRef.current;
    const layer = layerRef.current;
    if (!frame || !layer) return;
    const sel = select(frame);

    const view = (t: { x: number; y: number; k: number }) => ({
      ...t,
      viewportWidth: frame.clientWidth,
      viewportHeight: frame.clientHeight,
      displayWidth: frame.clientWidth,
    });

    const behavior = zoom<HTMLDivElement, unknown>()
      .scaleExtent([1, maxZoomFor(grid)])
      .filter((event) => wheelFilter(event, zoomTransform(frame).k))
      .constrain((t) => {
        const c = clampTransform(view(t), grid);
        return zoomIdentity.translate(c.x, c.y).scale(c.k);
      })
      .on("zoom", ({ transform: t }) => {
        layer.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.k})`;
        // Native vertical scroll over the unzoomed map; the map's own once zoomed.
        frame.style.touchAction = t.k > 1 ? "none" : "pan-y";
        setZoomed(t.k > 1);

        const next = shouldLoadDetail(t.k, frame.clientWidth, window.devicePixelRatio || 1, preview.width)
          ? visibleTiles(view(t), grid)
          : [];
        const key = next.map((tile) => `${tile.row}-${tile.col}`).join(",");
        if (key !== tileKeyRef.current) {
          tileKeyRef.current = key;
          setTiles(next);
        }
      });

    sel.call(behavior);
    frame.style.touchAction = "pan-y";
    zoomRef.current = behavior;

    // A pinch that starts on the unzoomed map. d3-zoom is not listening to
    // touch yet (one finger must still scroll the page), so the first pinch
    // is driven from here; once k > 1 d3-zoom takes over.
    let pinch: { distance: number; k: number } | null = null;
    const distance = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2 && zoomTransform(frame).k <= 1) {
        pinch = { distance: distance(e.touches), k: 1 };
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const rect = frame.getBoundingClientRect();
      const mid: [number, number] = [
        (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left,
        (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top,
      ];
      behavior.scaleTo(sel, (pinch.k * distance(e.touches)) / pinch.distance, mid);
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
    };
    frame.addEventListener("touchstart", onTouchStart, { passive: true });
    frame.addEventListener("touchmove", onTouchMove, { passive: false });
    frame.addEventListener("touchend", onTouchEnd);
    frame.addEventListener("touchcancel", onTouchEnd);

    // Re-clamp (and re-pick tiles) when the frame is resized. translateBy
    // goes through `constrain`; zoom.transform would apply the stale
    // transform as-is and leave a gap after a rotation.
    const resize = new ResizeObserver(() => behavior.translateBy(sel, 0, 0));
    resize.observe(frame);

    return () => {
      resize.disconnect();
      frame.removeEventListener("touchstart", onTouchStart);
      frame.removeEventListener("touchmove", onTouchMove);
      frame.removeEventListener("touchend", onTouchEnd);
      frame.removeEventListener("touchcancel", onTouchEnd);
      sel.on(".zoom", null);
    };
  }, [grid, preview.width]);

  const zoomBy = (factor: number) => {
    const frame = frameRef.current;
    if (frame && zoomRef.current) zoomRef.current.scaleBy(select(frame), factor);
  };
  const reset = () => {
    const frame = frameRef.current;
    if (frame && zoomRef.current) zoomRef.current.transform(select(frame), zoomIdentity);
  };

  const pct = (value: number, of: number) => `${(value / of) * 100}%`;

  return (
    <figure className="m-0">
      <div
        ref={frameRef}
        role="group"
        aria-label={`Zoomable map: ${scheme.name}`}
        className={`relative w-full overflow-hidden border border-[#cdc6b9]/70 bg-white select-none ${
          zoomed ? "cursor-grab active:cursor-grabbing" : ""
        }`}
        style={{ aspectRatio: `${preview.width} / ${preview.height}` }}
      >
        <div ref={layerRef} className="absolute inset-0 origin-top-left">
          {/* eslint-disable-next-line @next/next/no-img-element -- static asset, sized by the frame; the custom loader would pass it through untouched */}
          <img
            src={preview.src}
            alt={scheme.alt}
            width={preview.width}
            height={preview.height}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full"
          />
          {tiles.map(({ row, col }) => {
            const left = col * grid.tileSize;
            const top = row * grid.tileSize;
            return (
              // eslint-disable-next-line @next/next/no-img-element -- detail tile, positioned in map space
              <img
                key={`${row}-${col}`}
                src={tileUrl(scheme, row, col)}
                alt=""
                decoding="async"
                draggable={false}
                className="absolute"
                style={{
                  left: pct(left, grid.fullWidth),
                  top: pct(top, grid.fullHeight),
                  width: pct(Math.min(grid.tileSize, grid.fullWidth - left), grid.fullWidth),
                  height: pct(Math.min(grid.tileSize, grid.fullHeight - top), grid.fullHeight),
                }}
              />
            );
          })}
        </div>

        <div className="absolute right-3 top-3 flex flex-col gap-1">
          {CONTROLS.map((b) => (
            <button
              key={b.label}
              type="button"
              aria-label={b.label}
              title={b.label}
              onClick={() => (b.factor ? zoomBy(b.factor) : reset())}
              className="flex h-10 w-10 items-center justify-center border border-[#cdc6b9] bg-[#f6f4f0]/95 text-lg text-[#161513] transition-colors duration-200 hover:bg-[#161513] hover:text-[#f6f4f0]"
            >
              {b.text}
            </button>
          ))}
        </div>
      </div>
      <figcaption className="t-body-sm mt-3 text-[#161513]/65">
        <span className="[@media(pointer:coarse)]:hidden">Ctrl/⌘ + scroll, double-click or + and − to zoom; drag to move. </span>
        <span className="hidden [@media(pointer:coarse)]:inline">Pinch, or use + and −, to zoom. </span>
        Plot numbers: red = final plot, green = original plot, black = survey number.
      </figcaption>
    </figure>
  );
}
