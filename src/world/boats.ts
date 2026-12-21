import { dolphins } from './dolphins';
import { offshore } from './water';
import { LAUNCH, spring } from '../effects/buildTimeline';
import { CatmullRomCurve3, Vector3 } from 'three';
import { SEA_Y } from '../engine/core/grid';
import { compose, identity, rotationX, rotationZ, translation } from '../engine/core/mat4';
import type { LifeStage } from '../engine/life/api';
import { ringPose, swellAt } from '../engine/life/boats/afloat';
import { sailboatRig } from '../engine/parts/actors/boats/rig';
import { Model, cream, gold, ink, red, pose, sea } from '../scene/kit';

// Shared arc-length clock keeps the boats spaced through turns and across the seam.
export const channel = new CatmullRomCurve3(
  [
    [23, 23],
    [21.8, 29],
    [24, 38],
    [20, 46],
    [12, 49],
    [4, 45],
    [0, 38],
    [1, 31],
    [7, 26],
    [0, 21],
    [-1, 12],
    [2, 4.8],
    [12, 1.6],
    [21, 1],
    [32, -2.6],
    [41, 4],
    [43, 13],
    [37, 21],
    [30, 22],
  ].map(([x, z]) => new Vector3(offshore(x), SEA_Y, offshore(z))),
  true,
);

export const buoys = [
  [19, 24],
  [25, 34],
  [21, 8],
  [28, 25],
  [9, 27],
  [44, 20],
  [46, 39],
  [18, 50],
].map(([x, z]) => [offshore(x), offshore(z)]);

function ferry() {
  const m = new Model();
  m.slab('#b42f25', [0, -0.15, 0], 1.32, 0.44, 3.36, 0.62);
  m.slab(cream, [0, 0.28, 0], 1.44, 0.15, 3.46, 0.64);
  m.slab(sea, [0, 0.43, 0], 1.18, 0.62, 2.67, 0.34);
  for (const side of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      m.block(ink, [side * 0.59, 0.57, i * 0.45], [0.045, 0.34, 0.31]);
      m.block(ink, [i * 0.17, 0.57, side * 1.33], [0.13, 0.34, 0.045]);
    }
  m.slab(cream, [0, 1, 0], 1.39, 0.14, 2.94, 0.35);
  m.block(ink, [0, 1.14, 0.65], [0.88, 0.37, 0.78]);
  m.block(gold, [0, 1.51, 0.65], [1, 0.1, 0.92]);
  m.disc(red, [0, 1.14, -0.55], 0.23, 0.6, false);
  m.disc(ink, [0, 1.67, -0.55], 0.245, 0.13, false);
  return m.build();
}

export function harbour(stage: LifeStage) {
  const rig = sailboatRig();
  const boats = ['ferry', 'sailboat', 'rowboat', 'sailboat', 'ferry', 'rowboat', 'sailboat', 'rowboat'].map(
    (kind, i) => {
      const sail = kind === 'sailboat';
      const scale = sail ? 3.2 : kind === 'rowboat' ? 3.4 : 1;
      const hull =
        kind === 'ferry'
          ? stage.spawnMesh(ferry(), identity())
          : stage.spawn({ actor: sail ? 'sailboat' : 'rowboat', params: { look: i } }, identity());
      const canvas = sail
        ? ['main', 'jib'].map((variant) =>
            stage.spawn({ actor: 'boat-sail', variant, params: { look: i, side: 1 } }, identity()),
          )
        : null;
      const wake = Array.from({ length: 4 }, () => stage.spawn({ actor: 'water-ring', variant: 'hull' }, identity()));
      const length = kind === 'rowboat' ? 2.1 : 3.3;
      return (t: number, elapsed: number) => {
        const age = elapsed - LAUNCH - i * 0.085;
        const launched = age > 0;
        hull.setVisible(launched);
        canvas?.forEach((s) => s.setVisible(launched));
        for (const ring of wake) ring.setVisible(age > 0.45);
        if (!launched) return;
        const rise = spring(age / 0.5);
        const u = (i / 8 + t / 132 + 0.012) % 1;
        const p = channel.getPointAt(u),
          dir = channel.getTangentAt(u);
        const yaw = Math.atan2(dir.x, dir.z);
        const swell = swellAt(t, i / 8, length, 0.48);
        const base = compose(
          pose(p.x, SEA_Y + swell.heave * 2 - 0.36 * (1 - rise), p.z, yaw, scale * rise),
          rotationZ(swell.roll),
          rotationX(swell.pitch),
        );
        hull.setMatrix(base);
        if (canvas) {
          canvas[0].setMatrix(compose(base, pose(...rig.gooseneck, -0.65 + 0.14 * Math.sin(t * 0.65 + i))));
          canvas[1].setMatrix(compose(base, pose(...rig.jibTack, -0.22), rotationX(-rig.jibSlant)));
        }
        wake.forEach((ring, k) => {
          const age = (t * 0.56 + k * 0.25) % 1;
          const trail = channel.getPointAt((1 + u - (age * 2.1 + length * 0.39) / channel.getLength()) % 1);
          const matrix = identity();
          ringPose(age, trail.x, trail.z, yaw, 0.45, 0.32, 2.7, matrix);
          ring.setMatrix(matrix);
        });
      };
    },
  );
  const buoy = new Model();
  buoy.disc(red, [0, -0.18, 0], 0.33, 0.42, false);
  buoy.disc(cream, [0, 0.24, 0], 0.24, 0.18, false);
  buoy.disc(red, [0, 0.42, 0], 0.15, 0.39, false);
  buoy.disc(gold, [0, 0.81, 0], 0.1, 0.13, false);
  const mesh = buoy.build();
  const swim = dolphins(stage);
  const floats = buoys.map(([x, z], i) => {
    const marker = stage.spawnMesh(mesh, translation(x, SEA_Y, z));
    return (t: number, elapsed: number) => {
      const age = elapsed - LAUNCH + 0.24 - i * 0.045;
      marker.setVisible(age > 0);
      if (age <= 0) return;
      marker.setMatrix(
        compose(
          pose(x, SEA_Y + 0.065 * Math.sin(i + t * 1.6), z, 0, spring(age / 0.42)),
          rotationZ(0.12 * Math.cos(t * 1.28 + i)),
        ),
      );
    };
  });
  return (t: number, elapsed: number) => {
    swim(t, elapsed);
    for (const sail of boats) sail(t, elapsed);
    for (const bob of floats) bob(t, elapsed);
  };
}
