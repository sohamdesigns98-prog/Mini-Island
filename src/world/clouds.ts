import type { TownView } from '../engine/render';
import { translation } from '../engine/core/mat4';
import { pose } from '../scene/kit';
import { rngOf } from '../engine/parts/ground/kit';
import { seed } from '../config/islands';
import { radius as oceanRadius } from './water';
import { clamp01 } from '../effects/buildTimeline';

export function clouds(view: TownView) {
  const rand = rngOf(seed);
  // Keep the mist outside the shores. Thin the foreground banks as they pass the camera.
  const clouds = Array.from({ length: 12 }, (_, i) => {
    const lobes = Array.from({ length: 8 }, (_, j) =>
      view.stage.spawn({ actor: 'cloud', params: { look: j } }, translation(0, 0, 0)),
    );
    return (time: number, yaw: number, elapsed: number) => {
      const a = (i * Math.PI) / 6 + 0.12 + time * (0.003 + 0.0006 * (i % 4));
      const arrival = clamp01((elapsed - (i % 5) * 0.14) / 1.3);
      const radius = oceanRadius(Math.PI / 2 - a) + 1.6 + (i % 3) * 1.4 + 7 * (1 - arrival) ** 2;
      const alpha = 0.72 - 0.61 * Math.max(0, Math.cos(a - yaw)) ** 3;
      lobes.forEach((p, j) => {
        const h = Math.sin((j * Math.PI) / 7);
        p.setParams(alpha * arrival, j, 1);
        p.setMatrix(
          pose(
            24 + Math.sin(a) * radius + j * 0.85 - 3,
            2 + (i % 4) * 1.6 + h * 1.35,
            24 + Math.cos(a) * radius + rand(i, j) * 1.6,
            0,
            1.85 + h * 2.05,
          ),
        );
      });
    };
  });
  return (t: number, elapsed: number) => {
    const yaw = (view.getCamera().yaw * Math.PI) / 180;
    for (const drift of clouds) drift(t, yaw, elapsed);
  };
}
