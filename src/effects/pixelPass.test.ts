import { expect, test, vi } from 'vitest';
import { displayRatio, PIXELATION_ENABLED, pixelStyle, MAX_PIXEL_SIZE, OVERVIEW_ZOOM, CLOSE_ZOOM } from './pixelPass';

test('native output is the default and density is capped at 2', () => {
  expect(PIXELATION_ENABLED).toBe(false);
  try {
    for (const [ratio, expected] of [
      [0, 1],
      [1, 1],
      [1.25, 1.25],
      [2, 2],
      [3, 2],
    ]) {
      vi.stubGlobal('devicePixelRatio', ratio);
      expect(displayRatio()).toBe(expected);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test.each([1, 1.25, 1.5, 2])('optional pixel pass overview keeps single physical pixels at %sx density', (ratio) => {
  const far = pixelStyle(OVERVIEW_ZOOM, ratio);
  const near = pixelStyle(CLOSE_ZOOM, ratio);
  expect(far.block).toBe(1);
  expect(near.block / ratio).toBeCloseTo(MAX_PIXEL_SIZE);
  expect(far.strength).toBeLessThan(near.strength);
  expect(far.lineWidth).toBeLessThan(near.lineWidth);
  let last = far.block;
  for (let i = 1; i <= 100; i++) {
    const block = pixelStyle(OVERVIEW_ZOOM + ((CLOSE_ZOOM - OVERVIEW_ZOOM) * i) / 100, ratio).block;
    expect(block).toBeGreaterThanOrEqual(last);
    expect(block - last).toBeLessThan(0.05);
    last = block;
  }
});
