import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ZOOM,
  clampTransform,
  maxZoomFor,
  shouldLoadDetail,
  visibleTiles,
  wheelFilter,
  type TileGrid,
} from "../lib/tp-map/tiles.ts";

const grid: TileGrid = { fullWidth: 8000, fullHeight: 5651, tileSize: 2000, cols: 4, rows: 3 };
const desktop = { viewportWidth: 1000, viewportHeight: 707, displayWidth: 1000 };

test("visibleTiles: the whole map at k = 1 shows every tile", () => {
  assert.equal(visibleTiles({ ...desktop, x: 0, y: 0, k: 1 }, grid).length, 12);
});

test("visibleTiles: top-left corner at k = 8 shows only the first tile", () => {
  assert.deepEqual(visibleTiles({ ...desktop, x: 0, y: 0, k: 8 }, grid), [{ row: 0, col: 0 }]);
});

test("visibleTiles: a mid-map view at k = 8 shows the two tiles it straddles", () => {
  // Source rect x 3500–4500, y 2000–2707: across the col 1 / col 2 seam.
  assert.deepEqual(visibleTiles({ ...desktop, x: -3500, y: -2000, k: 8 }, grid), [
    { row: 1, col: 1 },
    { row: 1, col: 2 },
  ]);
});

test("visibleTiles: a phone at max zoom never mounts more than four tiles", () => {
  const phone = { viewportWidth: 360, viewportHeight: 254, displayWidth: 360, k: MAX_ZOOM };
  const scaledW = 360 * MAX_ZOOM;
  const scaledH = (360 * 5651 / 8000) * MAX_ZOOM;
  for (let fx = 0; fx <= 1; fx += 0.125) {
    for (let fy = 0; fy <= 1; fy += 0.125) {
      const x = -fx * (scaledW - 360);
      const y = -fy * (scaledH - 254);
      assert.ok(visibleTiles({ ...phone, x, y }, grid).length <= 4, `at ${fx},${fy}`);
    }
  }
});

test("shouldLoadDetail: only once the preview would be upscaled", () => {
  // A retina desktop at k = 1 must not pull all 12 tiles on page load.
  assert.equal(shouldLoadDetail(1, 1000, 2, 1600), false);
  assert.equal(shouldLoadDetail(1.5, 1000, 2, 1600), true);
  assert.equal(shouldLoadDetail(1, 600, 1, 1600), false);
  assert.equal(shouldLoadDetail(4, 600, 1, 1600), true);
});

test("shouldLoadDetail: never at k = 1, however wide and dense the screen", () => {
  // A 1440 px retina MacBook draws the frame ~1344 CSS px wide at DPR 2.
  assert.equal(shouldLoadDetail(1, 1344, 2, 1600), false);
  assert.equal(shouldLoadDetail(1, 2560, 3, 1600), false);
});

test("clampTransform: cannot pan past the left or right edge", () => {
  assert.equal(clampTransform({ ...desktop, x: 50, y: 0, k: 2 }, grid).x, 0);
  assert.equal(clampTransform({ ...desktop, x: -5000, y: 0, k: 2 }, grid).x, -1000);
});

test("clampTransform: centres the map on an axis where it is smaller than the viewport", () => {
  const tall = { viewportWidth: 1000, viewportHeight: 1000, displayWidth: 1000 };
  const mapH = 1000 * 5651 / 8000;
  assert.equal(clampTransform({ ...tall, x: 0, y: -300, k: 1 }, grid).y, (1000 - mapH) / 2);
});

test("wheelFilter: plain wheel scrolls the page; ctrl/⌘ + wheel (trackpad pinch) zooms", () => {
  assert.equal(wheelFilter({ type: "wheel", ctrlKey: false, metaKey: false }, 1), false);
  assert.equal(wheelFilter({ type: "wheel", ctrlKey: true, metaKey: false }, 1), true);
  assert.equal(wheelFilter({ type: "wheel", ctrlKey: false, metaKey: true }, 1), true);
});

test("wheelFilter: touch belongs to the page until the map is zoomed", () => {
  // At k = 1 a pinch is picked up by the viewer's own handler: d3-zoom only
  // registers the finger whose touchstart passed the filter, so letting it
  // see just the second finger would turn a pinch into a one-finger pan.
  const oneFinger = { type: "touchstart", ctrlKey: false, metaKey: false, touches: { length: 1 } };
  assert.equal(wheelFilter(oneFinger, 1), false);
  assert.equal(wheelFilter({ ...oneFinger, touches: { length: 2 } }, 1), false);
  assert.equal(wheelFilter(oneFinger, 2), true);
  assert.equal(wheelFilter({ ...oneFinger, touches: { length: 2 } }, 2), true);
});

test("wheelFilter: primary-button drag and double-click are always the map's", () => {
  assert.equal(wheelFilter({ type: "mousedown", ctrlKey: false, metaKey: false, button: 0 }, 1), true);
  assert.equal(wheelFilter({ type: "mousedown", ctrlKey: false, metaKey: false, button: 2 }, 1), false);
  assert.equal(wheelFilter({ type: "dblclick", ctrlKey: false, metaKey: false, button: 0 }, 1), true);
});

const dense: TileGrid = { fullWidth: 18000, fullHeight: 12726, tileSize: 2000, cols: 9, rows: 7 };

test("maxZoomFor: deeper zoom for a denser render", () => {
  assert.equal(maxZoomFor(grid), 12);
  assert.equal(maxZoomFor(dense), 27);
});

test("visibleTiles: a phone at the dense map's max zoom never mounts more than four tiles", () => {
  const k = maxZoomFor(dense);
  const phone = { viewportWidth: 360, viewportHeight: 254, displayWidth: 360, k };
  const scaledW = 360 * k;
  const scaledH = (360 * dense.fullHeight / dense.fullWidth) * k;
  for (let fx = 0; fx <= 1; fx += 0.1) {
    for (let fy = 0; fy <= 1; fy += 0.1) {
      const view = { ...phone, x: -fx * (scaledW - 360), y: -fy * (scaledH - 254) };
      assert.ok(visibleTiles(view, dense).length <= 4, `at ${fx},${fy}`);
    }
  }
});
