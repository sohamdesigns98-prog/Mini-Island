import { SEA_Y } from '../engine/core/grid';
import { compose, identity, rotationX, rotationZ, translation, type Vec3 } from '../engine/core/mat4';
import type { LifeStage } from '../engine/life/api';
import { ball, flatRing } from '../engine/parts/actors/kit';
import { COMPLETE, LAUNCH } from '../effects/buildTimeline';
import { ink, Model, pose } from '../scene/kit';

const back = '#355d79',
  flank = '#669db1',
  belly = '#daf4ed';

function dolphin() {
  const m = new Model();
  // Sections from tail stock to beak, with a lighter ventral surface.
  const sections = [
    [-1.42, -0.18, 0.075, 0.08],
    [-1, -0.09, 0.18, 0.16],
    [-0.52, 0.02, 0.34, 0.31],
    [0, 0.04, 0.4, 0.38],
    [0.52, 0.025, 0.37, 0.335],
    [0.8, 0.02, 0.285, 0.22],
    [0.99, -0.03, 0.14, 0.12],
    [1.36, -0.065, 0.055, 0.06],
  ];
  function point(i: number, j: number): Vec3 {
    const [x, y, h, w] = sections[i],
      a = (j * Math.PI) / 5;
    return [x, y + h * Math.cos(a), w * Math.sin(a)];
  }
  for (let j = 0; j < 10; j++) {
    const side = Math.min(j, 9 - j);
    m.with({ color: side < 2 ? back : side < 3 ? flank : belly, ink: 'dolphin' }, () => {
      const last = sections.length - 1;
      for (let i = 0; i < last; i++) m.quad(point(i, j), point(i, j + 1), point(i + 1, j + 1), point(i + 1, j));
      m.tri([sections[0][0], sections[0][1], 0], point(0, j + 1), point(0, j));
      m.tri([sections[last][0], sections[last][1], 0], point(last, j), point(last, j + 1));
    });
  }
  m.with({ color: back, ink: 'dolphin' }, () => {
    m.at(rotationX(-Math.PI / 2), () =>
      m.extrude(
        [
          [-0.52, 0.28],
          [-0.48, 0.53],
          [-0.63, 0.85],
          [-0.29, 0.69],
          [0.06, 0.33],
        ],
        -0.05,
        0.05,
      ),
    );
    for (const s of [-1, 1])
      m.at(rotationX(s * 0.48), () =>
        m.extrude(
          [
            [0.5, s * 0.2],
            [0.2, s * 0.66],
            [-0.24, s * 0.83],
            [0.03, s * 0.23],
          ],
          -0.045,
          0.045,
        ),
      );
  });
  for (const s of [-1, 1]) m.with({ color: ink }, () => ball(m, 0.71, 0.045, s * 0.26, 0.063));
  const tail = new Model();
  tail.with({ color: back, ink: 'dolphin' }, () =>
    tail.extrude(
      [
        [0.17, 0],
        [-0.04, 0.47],
        [-0.45, 0.72],
        [-0.29, 0],
        [-0.45, -0.72],
        [-0.04, -0.47],
      ],
      -0.045,
      0.045,
    ),
  );
  return { body: m.build(), flukes: tail.build() };
}

const period = 4,
  omega = (2 * Math.PI) / (3 * period);
const crossing = Math.acos(0.32 / 1.55) / (3 * omega);
export function swimPose(time: number, calf: boolean) {
  const phase = omega * (time - 2);
  const a = phase + 0.65 + (calf ? -0.42 : 0.42),
    r = calf ? 3.4 : 3.95;
  const x = 57.6 - r * Math.sin(a),
    z = 37.45 + r * Math.cos(a);
  const y = 1.55 * Math.cos(3 * phase) - 0.32;
  return { x, y, z, yaw: Math.atan2(Math.sin(a), -Math.cos(a)), pitch: Math.atan2(-4.65 * Math.sin(3 * phase), r) };
}

export function dolphins(stage: LifeStage) {
  const { body, flukes } = dolphin();
  const foam = new Model();
  foam.with({ color: '#efffff' }, () => {
    flatRing(foam, 0, 0.91, 1, 20, 0.25, 4.9);
    flatRing(foam, 0, 0.89, 0.98, 6, 5.2, 6.25);
    flatRing(foam, 0, 0.67, 0.72, 10, 3, 5.9);
  });
  const ripple = foam.build();
  const pod = [false, true].map((calf) => {
    const torso = stage.spawnMesh(body, identity()),
      tail = stage.spawnMesh(flukes, identity());
    const rings = [2 - crossing, 2 + crossing].map((at) => ({ at, ring: stage.spawnMesh(ripple, identity()) }));
    return (clock: number, active: boolean) => {
      const t = clock - (calf ? 0.45 : 0),
        size = calf ? 0.8 : 1.12;
      const { x, y, z, yaw, pitch } = swimPose(t, calf);
      torso.setVisible(active);
      tail.setVisible(active);
      if (active) {
        const base = compose(pose(x, SEA_Y + y, z, yaw, size), rotationZ(pitch));
        torso.setMatrix(base);
        tail.setMatrix(compose(base, translation(-1.42, -0.18, 0), rotationZ(0.35 * Math.sin(t * 6))));
      }
      // Leave each ring at the water crossing as the pod moves on.
      for (const { at, ring } of rings) {
        const age = (t - at + period) % period;
        ring.setVisible(active && t >= at && age < 1);
        if (active && t >= at && age < 1) {
          const hit = swimPose(t - age, calf);
          ring.setMatrix(pose(hit.x, SEA_Y + 0.03, hit.z, hit.yaw, size * (0.25 + age)));
        }
      }
    };
  });
  return (t: number, elapsed: number) => {
    const still = t === 0 && elapsed >= COMPLETE;
    for (const swim of pod) swim(still ? 2.08 : t, still || (elapsed > LAUNCH && t > 0));
  };
}
