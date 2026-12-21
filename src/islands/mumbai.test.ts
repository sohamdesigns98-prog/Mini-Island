import { expect, test } from 'vitest';
import { validateMesh, findDuplicateFaces } from '../engine/gen/checks';
import { transformPoint } from '../engine/core/mat4';
import { Model, type Motion } from '../scene/kit';
import { lapSeconds, mumbai } from './MumbaiIsland';
import { beatTime, islandStart } from '../effects/buildTimeline';

function assemble() {
  const parts: { beat: number; model: Model }[] = [];
  const motions: Motion[] = [];
  mumbai(
    (beat) => {
      const model = new Model();
      parts.push({ beat, model });
      return model;
    },
    (model, motion) => {
      motions.push(motion);
      parts.push({ beat: parts[parts.length - 1].beat, model });
    },
  );
  return { parts, motions };
}
test('Mumbai assembles valid standalone meshes in the second chapter', () => {
  const { parts } = assemble();
  for (const { beat, model } of parts) {
    const mesh = model.build();
    expect(beatTime(1, beat)).toBeLessThan(islandStart(2));
    expect(validateMesh(mesh), `beat ${beat}`).toEqual([]);
    expect(findDuplicateFaces(mesh), `beat ${beat}`).toBe(0);
  }
});

test('taxi wheels stay on the asphalt and the suspension and heading loop continuously', () => {
  const { parts, motions } = assemble();
  expect(motions).toHaveLength(6);
  // Collect the top faces of the road by asphalt colour in the promenade mesh.
  const { position, color } = parts[0].model.build();
  const triangles: number[][] = [];
  for (let i = 0; i < position.length; i += 9)
    if (color[i] === 0x47 && color[i + 1] === 0x47 && color[i + 2] === 0x50)
      triangles.push(Array.from(position.slice(i, i + 9)));
  function onRoad(x: number, z: number) {
    return triangles.some((t) => {
      for (let i = 0; i < 9; i += 3) {
        const j = (i + 3) % 9;
        if ((t[j] - t[i]) * (z - t[i + 2]) - (t[j + 2] - t[i + 2]) * (x - t[i]) > 1e-6) return false;
      }
      return true;
    });
  }
  for (const motion of motions) motion(0).forEach((v, k) => expect(motion(lapSeconds)[k]).toBeCloseTo(v, 5));
  for (let i = 0; i < motions.length; i += 2) {
    for (let step = 0; step < 240; step++) {
      const t = (step * lapSeconds) / 240,
        wheels = motions[i](t),
        body = motions[i + 1](t);
      expect(Math.abs(body[13] - wheels[13])).toBeLessThan(0.016);
      for (const dx of [-0.5, 0.5])
        for (const dz of [-0.4, 0.4]) {
          const [x, y, z] = transformPoint(wheels, [dx, 0, dz]);
          expect(y).toBeCloseTo(triangles[0][1]);
          expect(onRoad(x, z)).toBe(true);
        }
    }
  }
});
