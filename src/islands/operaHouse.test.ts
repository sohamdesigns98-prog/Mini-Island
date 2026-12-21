import { expect, test } from 'vitest';
import { validateMesh, findDuplicateFaces } from '../engine/gen/checks';
import { Model } from '../scene/kit';
import { operaHouse } from './operaHouse';
import { beatTime, CROSSINGS, SPRING_DURATION } from '../effects/buildTimeline';

test('the podium, two halls and Bennelong assemble before the crossings', () => {
  const steps: { model: Model; beat: number; duration: number }[] = [];
  operaHouse((beat, _pivot, duration = SPRING_DURATION) => {
    const model = new Model();
    steps.push({ model, beat, duration });
    return model;
  });
  expect(steps).toHaveLength(1 + 4 + 3 + 1);
  for (const { model, beat, duration } of steps) {
    const mesh = model.build();
    expect(validateMesh(mesh)).toEqual([]);
    expect(findDuplicateFaces(mesh), `duplicate faces at beat ${beat}`).toBe(0);
    expect(beatTime(3, beat) + duration).toBeLessThanOrEqual(CROSSINGS);
  }
  expect(Math.min(...steps.slice(1).map((s) => s.beat))).toBeGreaterThan(steps[0].beat);
});
