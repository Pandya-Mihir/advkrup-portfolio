import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ZOOM,
  clampTransform,
  maxZoomFor,
  pickLevel,
  shouldLoadDetail,
  visibleTiles,
  wheelFilter,
  wheelStep,
  showWheelHint,
  type TileGrid,
} from "../lib/tp-map/tiles.ts";
import { DHOLERA_SCHEMES, tileLevels } from "../lib/seo/dholera.ts";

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

test("wheelStep: one ctrl + mouse-wheel notch zooms about 1.4x, not 4x", () => {
  // A mouse notch is deltaY 100 in pixel mode (deltaMode 0) or 3 lines (1).
  // d3-zoom's default turns a ctrl notch into 2^2 = 4x, so two notches went
  // from the whole map straight to the 12x ceiling.
  const notch = (deltaY: number, deltaMode: number, ctrlKey = true, metaKey = false) =>
    wheelStep({ deltaY, deltaMode, ctrlKey, metaKey });
  for (const [deltaY, deltaMode] of [[-100, 0], [-120, 0], [-3, 1]]) {
    assert.ok(2 ** notch(deltaY, deltaMode) <= 1.5, `${deltaY}/${deltaMode} in`);
    assert.ok(2 ** notch(deltaY, deltaMode) >= 1.3, `${deltaY}/${deltaMode} in`);
    assert.ok(2 ** notch(-deltaY, deltaMode) >= 1 / 1.5, `${deltaY}/${deltaMode} out`);
  }
  assert.ok(2 ** notch(-100, 0, false, true) >= 1.3, "⌘ + wheel zooms like ctrl + wheel");
});

test("wheelStep: a trackpad pinch keeps d3-zoom's own rate", () => {
  // A pinch arrives as many small ctrl + wheel events.
  assert.equal(wheelStep({ deltaY: -4, deltaMode: 0, ctrlKey: true, metaKey: false }), 0.08);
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

const mid: TileGrid = { fullWidth: 8000, fullHeight: 5656, tileSize: 2000, cols: 4, rows: 3 };

test("pickLevel: preview until it goes soft, then the smallest sharp-enough level", () => {
  const levels = [mid, dense];
  assert.equal(pickLevel(levels, 1, 1344, 2, 1600), null);
  assert.equal(pickLevel(levels, 2, 360, 3, 1600), 0);
  assert.equal(pickLevel(levels, 27, 360, 3, 1600), 1);
  assert.equal(pickLevel([grid], 1.5, 1000, 2, 1600), 0);
});

test("never more than 12 tiles mounted, at any zoom, on any screen", () => {
  const screens = [
    { w: 360, h: 254, dpr: 3 },
    { w: 1024, h: 723, dpr: 2 },
    { w: 1344, h: 949, dpr: 2 },
  ];
  for (const levels of [[grid], [mid, dense]]) {
    const finest = levels[levels.length - 1];
    for (const { w, h, dpr } of screens) {
      for (let k = 1; k <= 40; k += 0.05) {
        const index = pickLevel(levels, k, w, dpr, 1600);
        if (index === null) continue;
        const level = levels[index];
        const scaledW = w * k;
        const scaledH = (w * finest.fullHeight / finest.fullWidth) * k;
        for (const f of [0, 0.5, 1]) {
          const view = { viewportWidth: w, viewportHeight: h, displayWidth: w, k,
            x: -f * Math.max(0, scaledW - w), y: -f * Math.max(0, scaledH - h) };
          const n = visibleTiles(view, level).length;
          assert.ok(n <= 12, `${finest.fullWidth}px ${w}@${dpr} k=${k.toFixed(2)} level ${index}: ${n} tiles`);
        }
      }
    }
  }
});

test("pickLevel: a map with no tile set always shows its preview", () => {
  assert.equal(pickLevel([], 6, 360, 3, 1587), null);
  assert.equal(pickLevel([], 1, 1440, 2, 1587), null);
});

test("showWheelHint: only for a plain vertical wheel after the pointer moved onto the map", () => {
  const wheel = { deltaX: 0, deltaY: 100, ctrlKey: false, metaKey: false };
  assert.equal(showWheelHint(wheel, true), true);
  // Scrolling the page with the cursor parked: the map slides under it.
  assert.equal(showWheelHint(wheel, false), false);
  assert.equal(showWheelHint({ ...wheel, ctrlKey: true }, true), false);
  assert.equal(showWheelHint({ ...wheel, metaKey: true }, true), false);
  // A horizontal swipe is not an attempt to zoom.
  assert.equal(showWheelHint({ ...wheel, deltaX: 40, deltaY: 3 }, true), false);
});

test("never more than 12 tiles mounted on any real scheme or plan, at any zoom", () => {
  const maps = DHOLERA_SCHEMES.flatMap((s) => [s, ...(s.plans ?? []).map((p) => p.map)]);
  for (const map of maps) {
    const levels = tileLevels(map).map((l) => l.grid);
    const finest = levels[levels.length - 1];
    const top = map.maxZoom ?? maxZoomFor(finest);
    for (const { w, h, dpr } of [{ w: 360, h: 254, dpr: 3 }, { w: 1024, h: 723, dpr: 2 }, { w: 1344, h: 949, dpr: 2 }]) {
      for (let k = 1; k <= top; k += 0.05) {
        const index = pickLevel(levels, k, w, dpr, map.preview.width);
        if (index === null) continue;
        const scaledW = w * k;
        const scaledH = (w * finest.fullHeight / finest.fullWidth) * k;
        for (const f of [0, 0.5, 1]) {
          const view = { viewportWidth: w, viewportHeight: h, displayWidth: w, k,
            x: -f * Math.max(0, scaledW - w), y: -f * Math.max(0, scaledH - h) };
          const n = visibleTiles(view, levels[index]).length;
          assert.ok(n <= 12, `${map.name} ${w}@${dpr} k=${k.toFixed(2)} level ${index}: ${n}`);
        }
      }
    }
  }
});
