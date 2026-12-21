import { swimPose } from './dolphins';
import { islets, radius } from './water';
import { expect, test } from 'vitest';
import { columnIndex, SIZE_X, SIZE_Z } from '../engine/core/grid';
import { terrainHeights } from '../scene/terrain';
import { offsets } from '../config/islands';
import { channel, buoys } from './boats';

test('satellite shores fit inside the ocean', () => {
  for (const [x, z, r] of islets) {
    for (let i = 0; i < 64; i++) {
      const a = (i * Math.PI) / 32,
        u = x - 24 + r * Math.cos(a),
        v = z - 24 + r * Math.sin(a);
      expect(radius(Math.atan2(v, u)) - Math.hypot(u, v), `islet at ${x},${z}`).toBeGreaterThan(0.25);
    }
  }
});

test('the full ferry footprint clears the shoreline and buoys around the loop', () => {
  const patches = offsets.map((_, i) => terrainHeights(i));
  function onLand(x: number, z: number) {
    for (let i = 0; i < offsets.length; i++) {
      const u = Math.floor(x - offsets[i][0]),
        v = Math.floor(z - offsets[i][1]);
      if (u >= 0 && u < SIZE_X && v >= 0 && v < SIZE_Z && patches[i][columnIndex(u, v)]) return true;
    }
    return false;
  }
  for (const [x, z] of buoys)
    for (const dx of [-0.4, 0.4])
      for (const dz of [-0.4, 0.4]) expect(onLand(x + dx, z + dz), `Buoy at ${x}, ${z}`).toBe(false);
  for (let i = 0; i < 1500; i++) {
    const p = channel.getPointAt(i / 1500);
    const d = channel.getTangentAt(i / 1500);
    for (let j = -8; j <= 8; j++)
      for (let k = -4; k <= 4; k++) {
        const x = p.x + 0.21 * j * d.x + 0.18 * k * d.z,
          z = p.z + 0.21 * j * d.z - 0.18 * k * d.x;
        if (onLand(x, z)) throw new Error(`Grounding at ${x}, ${z}`);
        if (Math.hypot(x - 24, z - 24) > radius(Math.atan2(z - 24, x - 24)) - 0.25)
          throw new Error(`Outside at ${x}, ${z}`);
        for (const [u, v, r] of islets)
          if (Math.hypot(x - u, z - v) < r + 0.35) throw new Error(`Islet conflict at ${u}, ${v}`);
        for (const [u, v] of buoys)
          if ((u - x) ** 2 + (v - z) ** 2 < 0.36 ** 2) throw new Error(`Buoy conflict at ${u}, ${v}`);
      }
  }
  expect(channel.getPointAt(0).distanceTo(channel.getPointAt(1))).toBeLessThan(0.001);
});

test('both dolphin tracks stay in open water past the Opera House and away from traffic', () => {
  const boats = channel.getSpacedPoints(500);
  for (let i = 0; i < 240; i++) {
    const t = i / 20;
    const adult = swimPose(t, false),
      calf = swimPose(t - 0.45, true);
    expect(Math.hypot(adult.x - calf.x, adult.z - calf.z)).toBeGreaterThan(3.5);
    for (const { x, z } of [adult, calf]) {
      expect(radius(Math.atan2(z - 24, x - 24)) - Math.hypot(x - 24, z - 24)).toBeGreaterThan(2.2);
      expect(x).toBeGreaterThan(53);
      for (const [u, v, r] of islets) expect(Math.hypot(x - u, z - v)).toBeGreaterThan(r + 2.2);
      for (const [u, v] of buoys) expect(Math.hypot(x - u, z - v)).toBeGreaterThan(2.6);
      expect(boats.every((p) => Math.hypot(x - p.x, z - p.z) > 4.5)).toBe(true);
    }
  }
});
