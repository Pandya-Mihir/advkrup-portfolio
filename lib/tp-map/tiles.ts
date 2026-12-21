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
 * The preview is enough until the screen asks for more pixels than it has.
 * The 1.25 margin keeps tiles from loading on a barely-soft preview.
 */
export function shouldLoadDetail(
  k: number,
  displayWidth: number,
  dpr: number,
  previewWidth: number
): boolean {
  return k * displayWidth * dpr > previewWidth * 1.25;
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
