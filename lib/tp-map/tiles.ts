/**
 * Pan/zoom geometry for the TP scheme map viewer.
 *
 * Kept free of React, d3 and path aliases so `node --test` can import it
 * directly. All view coordinates are CSS pixels: the map is drawn
 * `displayWidth` wide at k = 1, then translated by (x, y) and scaled by k.
 * Tile coordinates are pixels of the full-resolution render.
 */

export type TileGrid = {
  fullWidth: number;
  fullHeight: number;
  tileSize: number;
  cols: number;
  rows: number;
};

export type View = {
  x: number;
  y: number;
  k: number;
  viewportWidth: number;
  viewportHeight: number;
  displayWidth: number;
};

/** Deep enough to read plot numbers on the 8000 px render from a phone. */
export const MAX_ZOOM = 12;

/**
 * A denser render needs a deeper zoom to reach the same detail on screen:
 * the limit scales with the render's width (8000 px → 12, 18000 px → 27).
 */
export function maxZoomFor(grid: TileGrid): number {
  return Math.max(MAX_ZOOM, Math.round((MAX_ZOOM * grid.fullWidth) / 8000));
}

function displayHeight(view: View, grid: TileGrid): number {
  return (view.displayWidth * grid.fullHeight) / grid.fullWidth;
}

/** Tiles whose area overlaps the viewport, in row-major order. */
export function visibleTiles(view: View, grid: TileGrid): { row: number; col: number }[] {
  const toSource = grid.fullWidth / view.displayWidth;
  const left = Math.max(0, (-view.x / view.k) * toSource);
  const top = Math.max(0, (-view.y / view.k) * toSource);
  const right = Math.min(grid.fullWidth, ((view.viewportWidth - view.x) / view.k) * toSource);
  const bottom = Math.min(grid.fullHeight, ((view.viewportHeight - view.y) / view.k) * toSource);
  if (right <= left || bottom <= top) return [];

  const firstCol = Math.floor(left / grid.tileSize);
  const lastCol = Math.min(grid.cols - 1, Math.ceil(right / grid.tileSize) - 1);
  const firstRow = Math.floor(top / grid.tileSize);
  const lastRow = Math.min(grid.rows - 1, Math.ceil(bottom / grid.tileSize) - 1);

  const tiles: { row: number; col: number }[] = [];
  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) tiles.push({ row, col });
  }
  return tiles;
}

/**
 * The preview is enough until the visitor zooms in and the screen asks for
 * more pixels than it has. Never at k = 1: a wide retina screen would
 * otherwise pull every tile on page load. The 1.25 margin keeps tiles from
 * loading on a barely-soft preview.
 */
export function shouldLoadDetail(
  k: number,
  displayWidth: number,
  dpr: number,
  previewWidth: number
): boolean {
  return k > 1 && k * displayWidth * dpr > previewWidth * 1.25;
}

function clampAxis(offset: number, scaled: number, viewport: number): number {
  if (scaled <= viewport) return (viewport - scaled) / 2;
  return Math.min(0, Math.max(viewport - scaled, offset));
}

/** Keeps the scaled map covering the viewport, or centred where it is smaller. */
export function clampTransform(view: View, grid: TileGrid): { x: number; y: number; k: number } {
  return {
    x: clampAxis(view.x, view.displayWidth * view.k, view.viewportWidth),
    y: clampAxis(view.y, displayHeight(view, grid) * view.k, view.viewportHeight),
    k: view.k,
  };
}

export type GestureEvent = {
  type: string;
  ctrlKey: boolean;
  metaKey: boolean;
  button?: number;
  touches?: { length: number };
};

/**
 * d3-zoom's event filter. The map sits in a long page, so it only takes the
 * gestures that cannot mean "scroll the page": a plain wheel scrolls past
 * the map, while ctrl/⌘ + wheel (how browsers report a trackpad pinch),
 * mouse drag and double-click zoom it.
 *
 * Touch is left to the page until the map is zoomed: one finger scrolls,
 * and the viewer's own pinch handler takes a pinch from k = 1. d3-zoom only
 * tracks fingers whose touchstart passed this filter, so it cannot pick up
 * a pinch halfway through. Once zoomed in, d3-zoom pans and pinches.
 */
export function wheelFilter(e: GestureEvent, k: number): boolean {
  if (e.type === "wheel") return e.ctrlKey || e.metaKey;
  if (e.type.startsWith("touch")) return k > 1;
  return (e.button ?? 0) === 0;
}

/**
 * Whether a wheel event over the map should show "Hold Ctrl/⌘ to zoom".
 * Only a plain vertical wheel, and only once the pointer has moved onto the
 * map (`armed`): while the page scrolls under a parked cursor the map slides
 * beneath it, and dimming it on every pass would get in the way of reading.
 */
export function showWheelHint(
  e: { deltaX: number; deltaY: number; ctrlKey: boolean; metaKey: boolean },
  armed: boolean
): boolean {
  return armed && !e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) > Math.abs(e.deltaX);
}

/**
 * d3-zoom's wheelDelta: log2 of the scale change for one wheel event. The
 * rate is d3-zoom's own (×10 with a modifier, so a trackpad pinch's many
 * small events feel natural), capped at half a power of two per event: a
 * ctrl/⌘ + mouse-wheel notch would otherwise zoom 4×, and two notches would
 * jump from the whole map to the ceiling.
 */
export function wheelStep(e: { deltaY: number; deltaMode: number; ctrlKey: boolean; metaKey: boolean }): number {
  const step = -e.deltaY * (e.deltaMode === 1 ? 0.05 : e.deltaMode ? 1 : 0.002) * (e.ctrlKey || e.metaKey ? 10 : 1);
  return Math.max(-0.5, Math.min(0.5, step));
}

/**
 * Which resolution level to mount, or null for the preview alone. `levels`
 * runs from coarsest to finest. The smallest level that is still sharp at
 * this zoom wins, so a dense render is never mounted at a zoom where most of
 * it is on screen: one step past the preview on an 18000 px map would
 * otherwise mount 20–63 full-size tiles and exhaust mobile Safari's memory.
 */
export function pickLevel(
  levels: TileGrid[],
  k: number,
  displayWidth: number,
  dpr: number,
  previewWidth: number
): number | null {
  if (levels.length === 0 || !shouldLoadDetail(k, displayWidth, dpr, previewWidth)) return null;
  const needed = k * displayWidth * dpr;
  const index = levels.findIndex((level) => level.fullWidth * 1.25 >= needed);
  return index === -1 ? levels.length - 1 : index;
}
