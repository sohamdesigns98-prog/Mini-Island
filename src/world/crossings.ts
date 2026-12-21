import type { LifeStage } from '../engine/life/api';
import { CROSSINGS, type BuildSequence } from '../effects/buildTimeline';
import { Model, pose } from '../scene/kit';
import { sites } from '../config/islands';

// A short shoal between the two closest studios. The other channels stay open.
export function crossings(stage: LifeStage, timeline: BuildSequence) {
  const [x, z] = sites[1],
    [u, v] = sites[2];
  const yaw = Math.atan2(u - x, v - z);
  const halfSpan = (Math.hypot(u - x, v - z) - 16.7) / 2;
  const count = Math.ceil(2 * halfSpan);
  for (let index = 0; index <= count; index++) {
    const j = ((2 * index) / count - 1) * halfSpan + 0.65;
    const stone = new Model();
    const h = 0.84 + 0.11 * Math.cos(j * 0.84);
    stone.slab(index % 2 ? '#c7a782' : '#dac09a', [0, 0, 0], 1.29, h, 0.87, 0.32);
    const at = pose(
      (x + u) / 2 + j * Math.sin(yaw),
      0,
      (z + v) / 2 + j * Math.cos(yaw) + 0.27 * Math.sin(j),
      yaw + 0.17 * Math.cos(j),
    );
    timeline.add(stage.spawnMesh(stone.build(), at), { start: CROSSINGS + (index / count) * 0.33, duration: 0.29 });
  }
}
