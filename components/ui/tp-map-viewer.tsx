"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { select, zoom, zoomIdentity, zoomTransform, type ZoomBehavior } from "d3";
import {
  clampTransform,
  maxZoomFor,
  pickLevel,
  visibleTiles,
  wheelFilter,
  showWheelHint,
  wheelStep,
} from "@/lib/tp-map/tiles";
import { tileLevels, type ZoomMap } from "@/lib/seo/dholera";

/**
 * A zoomable map: a TP scheme plan (preview plus detail tiles) or a village
 * map (one image, no tiles).
 *
 * The 1600 px preview is a real <img> in the server HTML — it is what search
 * engines index and what a visitor sees first. Zooming past the point where
 * the preview would be upscaled mounts 2000 px tiles from the smallest render
 * level still sharp at that zoom (see pickLevel), and only the ones in view:
 * a whole 45 MP render — or dozens of tiles of an 18000 px one — decoded at
 * once is what crashes mobile Safari.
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

const TP_NOTE = "Plot numbers: red = final plot, green = original plot, black = survey number.";

export function TpMapViewer({
  map,
  priority = false,
  note = TP_NOTE,
}: {
  map: ZoomMap;
  priority?: boolean;
  /** What the numbers on the map are, after the gesture help. */
  note?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const tileKeyRef = useRef("");
  // The level being shown and its tiles in view; level -1 = preview only.
  const [tiles, setTiles] = useState<{ level: number; cells: { row: number; col: number }[] }>({
    level: -1,
    cells: [],
  });
  const [zoomed, setZoomed] = useState(false);
  // "Hold Ctrl/⌘ to zoom", shown when the wheel scrolls the page over the map.
  const [hint, setHint] = useState({ shown: false, key: "Ctrl" });

  const { grid, preview } = map;
  const maxZoom = map.maxZoom ?? maxZoomFor(grid);
  const levels = useMemo(() => tileLevels(map), [map]);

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
      .scaleExtent([1, maxZoom])
      .filter((event) => wheelFilter(event, zoomTransform(frame).k))
      .wheelDelta(wheelStep)
      .constrain((t) => {
        const c = clampTransform(view(t), grid);
        return zoomIdentity.translate(c.x, c.y).scale(c.k);
      })
      .on("zoom", ({ transform: t }) => {
        layer.style.transform = `translate(${t.x}px, ${t.y}px) scale(${t.k})`;
        // Native vertical scroll over the unzoomed map; the map's own once zoomed.
        frame.style.touchAction = t.k > 1 ? "none" : "pan-y";
        setZoomed(t.k > 1);

        const level = pickLevel(
          levels.map((l) => l.grid),
          t.k,
          frame.clientWidth,
          window.devicePixelRatio || 1,
          preview.width
        );
        const cells = level === null ? [] : visibleTiles(view(t), levels[level].grid);
        const key = `${level}:${cells.map((tile) => `${tile.row}-${tile.col}`).join(",")}`;
        if (key !== tileKeyRef.current) {
          tileKeyRef.current = key;
          setTiles({ level: level ?? -1, cells });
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
    // A plain wheel scrolls the page, so say how to zoom instead — the same
    // overlay Google Maps embeds show — but only to someone who pointed at
    // the map (see showWheelHint). Scrolling disarms it until the pointer
    // moves again; the browser's own hover updates after a scroll have no
    // movement, so they do not re-arm it.
    let hintTimer: number | undefined;
    let armed = false;
    const onPointerMove = (e: PointerEvent) => {
      if (e.movementX || e.movementY) armed = true;
    };
    const onScroll = () => {
      armed = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (!showWheelHint(e, armed)) return;
      const key = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
      setHint((h) => (h.shown && h.key === key ? h : { shown: true, key }));
      window.clearTimeout(hintTimer);
      hintTimer = window.setTimeout(() => setHint((h) => ({ ...h, shown: false })), 1200);
    };
    frame.addEventListener("pointermove", onPointerMove);
    window.addEventListener("scroll", onScroll, { passive: true });
    frame.addEventListener("wheel", onWheel, { passive: true });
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
      window.clearTimeout(hintTimer);
      frame.removeEventListener("wheel", onWheel);
      frame.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      frame.removeEventListener("touchstart", onTouchStart);
      frame.removeEventListener("touchmove", onTouchMove);
      frame.removeEventListener("touchend", onTouchEnd);
      frame.removeEventListener("touchcancel", onTouchEnd);
      sel.on(".zoom", null);
    };
  }, [levels, grid, maxZoom, preview.width]);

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
        aria-label={`Zoomable map: ${map.name}`}
        className={`relative w-full overflow-hidden border border-[#cdc6b9]/70 bg-white select-none ${
          zoomed ? "cursor-grab active:cursor-grabbing" : ""
        }`}
        style={{ aspectRatio: `${preview.width} / ${preview.height}` }}
      >
        <div ref={layerRef} className="absolute inset-0 origin-top-left">
          {/* eslint-disable-next-line @next/next/no-img-element -- static asset, sized by the frame; the custom loader would pass it through untouched */}
          <img
            src={preview.src}
            alt={map.alt}
            width={preview.width}
            height={preview.height}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : undefined}
            decoding="async"
            draggable={false}
            className="absolute inset-0 h-full w-full"
          />
          {tiles.cells.map(({ row, col }) => {
            const { grid: g, base } = levels[tiles.level];
            const left = col * g.tileSize;
            const top = row * g.tileSize;
            return (
              // eslint-disable-next-line @next/next/no-img-element -- detail tile, positioned in map space
              <img
                key={`${tiles.level}-${row}-${col}`}
                src={`${base}/${row}-${col}.webp`}
                alt=""
                decoding="async"
                draggable={false}
                className="absolute"
                style={{
                  left: pct(left, g.fullWidth),
                  top: pct(top, g.fullHeight),
                  width: pct(Math.min(g.tileSize, g.fullWidth - left), g.fullWidth),
                  height: pct(Math.min(g.tileSize, g.fullHeight - top), g.fullHeight),
                }}
              />
            );
          })}
        </div>

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex items-center justify-center bg-[#161513]/45 px-6 text-center transition-opacity duration-300 ${
            hint.shown ? "opacity-100" : "opacity-0"
          }`}
        >
          <span className="t-body text-[#f6f4f0]">Hold {hint.key} and scroll to zoom the map</span>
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
        {note}
      </figcaption>
    </figure>
  );
}
