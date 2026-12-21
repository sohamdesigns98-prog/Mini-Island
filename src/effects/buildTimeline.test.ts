import { expect, test } from 'vitest';
import { compose, rotationY, scaling, translation } from '../engine/core/mat4';
import type { InstanceHandle } from '../engine/life/api';
import { BuildSequence, COMPLETE, islandStart, spring } from './buildTimeline';

function fixture() {
  const original = compose(translation(21, 1.6, 7), rotationY(0.38), scaling(0.88));
  let visible = true,
    matrix = original;
  const handle: InstanceHandle = {
    base: original,
    setMatrix(m) {
      matrix = Array.from(m);
    },
    setVisible(v) {
      visible = v;
    },
    setParams() {},
    release() {},
  };
  return {
    handle,
    get visible() {
      return visible;
    },
    get matrix() {
      return matrix;
    },
    original,
  };
}

test('the islands reveal in sequence and return to exact rest after replay and a suspended frame', () => {
  const seq = new BuildSequence();
  const sites = Array.from({ length: 4 }, fixture);
  sites.forEach((s, i) => seq.add(s.handle, { start: islandStart(i), pivot: 2.5 }));
  for (const origin of [0, 120000]) {
    seq.replay();
    seq.sample(origin, 0);
    expect(sites.every((s) => !s.visible)).toBe(true);
    for (let i = 0; i < 4; i++) {
      seq.sample(origin + 1000 * (islandStart(i) + 0.13), 0);
      expect(sites.map((s) => s.visible)).toEqual(sites.map((_, j) => j <= i));
      expect(sites[i].matrix).not.toEqual(sites[i].original);
    }
    seq.sample(origin + 60000, 0);
    expect(seq.shores).toEqual([1, 1, 1, 1]);
    for (const s of sites) {
      expect(s.visible).toBe(true);
      expect(s.matrix).toEqual(s.original);
    }
  }
});

test('a settled animated prop follows its local motion even after skipping the build', () => {
  const seq = new BuildSequence(),
    s = fixture();
  const motion = (t: number) => translation(0, 0.18 * Math.sin(t), 0);
  seq.add(s.handle, { start: islandStart(3), motion });
  expect(seq.sample(100, 1, true)).toBe(COMPLETE);
  expect(s.matrix).toEqual(compose(s.original, motion(1)));
  seq.sample(20100, 2);
  expect(s.matrix).toEqual(compose(s.original, motion(2)));
  expect(spring(0.6)).toBeGreaterThan(1);
  expect(spring(3)).toBe(1);
});
