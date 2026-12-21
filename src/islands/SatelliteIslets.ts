import { SEA_Y } from '../engine/core/grid';
import { islets } from '../world/water';
import { PATTERN } from '../engine/gen/mesh';
import { lump } from '../engine/parts/ground/kit';
import { Model, cream, red, ink, gold, pose } from '../scene/kit';
import type { LifeStage } from '../engine/life/api';
import { isletStart, type BuildSequence } from '../effects/buildTimeline';

export function satellites(stage: LifeStage, timeline: BuildSequence) {
  islets.forEach(([x, z, r, kind], i) => {
    const m = new Model();
    const rock = kind === 'stacks';
    const outline = Array.from({ length: 14 }, (_, k) => {
      const a = (k * Math.PI) / 7,
        s = r * (0.94 + 0.11 * Math.sin(3 * a + i) + 0.05 * Math.sin(6 * a));
      return [s * Math.cos(a), s * 0.81 * Math.sin(a)] as [number, number];
    });
    m.with({ ink: 'sand', color: rock ? '#bca88f' : '#f4d398', pattern: PATTERN.sand }, () =>
      m.extrude(outline, -0.23, 0.29),
    );
    if (kind === 'pine' || kind === 'palm' || kind === 'beacon') {
      m.disc('#9abb65', [0, 0.27, 0], r * 0.69, 0.2, false);
      m.plant('bush', 0.56, 0.47, 0.23, 1.23);
      if (kind === 'beacon') {
        for (let j = 0; j < 4; j++) m.disc(j % 2 ? red : cream, [0, 0.47 + 0.68 * j, 0], 0.79 - j * 0.08, 0.68, false);
        m.disc(ink, [0, 3.19, 0], 0.83, 0.16, false);
        m.disc(gold, [0, 3.35, 0], 0.48, 0.7, false);
        m.with({ color: red, ink: red }, () =>
          m.lathe(
            [
              [0.73, 4.05],
              [0.07, 4.61],
            ],
            { segments: 10, capBottom: true },
          ),
        );
      } else m.plant(kind, 0, 0.47, 0, 2.5);
    } else if (kind === 'pool') m.disc('#54bfbd', [0, 0.29, 0], 0.85, 0.04, false);
    else if (kind === 'driftwood') {
      m.rod('#99613b', [-1, 0.39, 0.23], [0.86, 0.39, -0.25], 0.14);
      m.rod('#99613b', [0, 0.39, 0], [0.35, 0.65, 0.37], 0.08);
    }
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + i,
        s = rock ? 0.65 - j * 0.07 : 0.22 + j * 0.05,
        d = r * (rock ? 0.45 : 0.87);
      m.with({ color: j % 2 ? '#a39487' : '#c8af96', ink: 'stone' }, () =>
        lump(m, d * Math.cos(a), 0.25, 0.79 * d * Math.sin(a), s, rock ? s * (2.3 + Math.sin(i + j)) : s, s),
      );
    }
    timeline.add(stage.spawnMesh(m.build(), pose(x, SEA_Y, z, i)), { start: isletStart(i), duration: 0.32 });
  });
}
