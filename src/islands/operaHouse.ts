import { Vector3 } from 'three';
import { type Vec3 } from '../engine/core/mat4';
import { pose, type Model, type Builder } from '../scene/kit';
import { LAST_SHELL_BEAT } from '../effects/buildTimeline';

const ivory = '#fffaf0',
  trim = '#ede4d4',
  sandstone = '#d2b49a',
  glass = '#507383';
const deck = -0.69;
const site = pose(4.95, 0, 9.6, -0.51);

// A rounded seaward lip shared by the forecourt and the two stair flights.
function apron(
  m: Model,
  x: number,
  back: number,
  front: number,
  r: number,
  bow: number,
  y: number,
  h: number,
  color: string,
) {
  const outline: [number, number][] = [
    [x - r, back],
    [x + r, back],
  ];
  for (let j = 0; j <= 14; j++) {
    const a = (Math.PI * j) / 14;
    outline.push([x + r * Math.cos(a), front + bow * Math.sin(a)]);
  }
  m.with({ color, ink: color }, () => m.extrude(outline, y, y + h));
}

// Each half vault is a triangular patch of a sphere through the springing
// point, the projecting tip and the rear ridge. Mirror it across the ridge.
function shell(m: Model, w: number, h: number, reach: number, depth: number, heel: number, glazed: boolean) {
  const foot = new Vector3(w, 0, 0),
    tip = new Vector3(0, h, reach),
    back = new Vector3(0, heel, -depth);
  const u = tip.clone().sub(foot),
    v = back.clone().sub(foot);
  const n = u.clone().cross(v);
  const center = foot.clone().add(
    v
      .clone()
      .cross(n)
      .multiplyScalar(u.lengthSq())
      .add(n.clone().cross(u).multiplyScalar(v.lengthSq()))
      .divideScalar(2 * n.lengthSq()),
  );
  center.addScaledVector(n.normalize(), center.distanceTo(foot) * 1.21);
  const radius = center.distanceTo(foot);
  // Cut each sphere at x=0 so both halves use the very same circular spine.
  const axis = new Vector3(0, center.y, center.z);
  const spineRadius = axis.distanceTo(tip);
  const steps = 10;
  for (const sign of [-1, 1]) {
    function point(i: number, j: number, inside = false): Vec3 {
      const count = i + j;
      const p = tip.clone().lerp(back, j / (count || 1));
      p.sub(axis).setLength(spineRadius).add(axis);
      if (count < steps)
        p.lerp(foot, 1 - count / steps)
          .sub(center)
          .setLength(radius)
          .add(center);
      return [sign * p.x, p.y - (inside && count > 0 ? 0.052 : 0), p.z];
    }
    for (const inside of [false, true]) {
      m.with({ color: inside ? '#dacfc4' : sign === 1 ? ivory : '#fffdf9', ink: 'shell' }, () => {
        const tri = (a: Vec3, b: Vec3, c: Vec3) => (sign === (inside ? 1 : -1) ? m.tri(a, b, c) : m.tri(a, c, b));
        for (let i = 0; i < steps; i++)
          for (let j = 0; j < steps - i; j++) {
            const a = point(i, j, inside),
              b = point(i + 1, j, inside),
              c = point(i, j + 1, inside);
            tri(a, b, c);
            if (i + j + 1 < steps) tri(b, point(i + 1, j + 1, inside), c);
          }
      });
    }
    // Trace both curtain walls directly from the rim. The glazing recedes
    // under the projecting tip and sweeps forward at the lintel.
    for (const front of [false, true]) {
      const windows = front && glazed;
      const wall = (k: number, t: number): Vec3 => {
        const [x, y, z] = front ? point(k, 0) : point(0, k);
        const recess = windows ? 0.54 + 0.13 * t : front ? 0.14 + 0.62 * t : 0.62 + 0.38 * t;
        return [x * (1 - ((1 - t) * 0.035 * k) / steps), Math.max(0, y - 0.045) * t, z * recess];
      };
      m.with({ color: windows ? glass : front ? '#ece4d6' : '#dbd1c4', ink: windows ? 'glazing' : 'soffit' }, () => {
        for (let k = 0; k < steps; k++) {
          const a = wall(k, 1),
            b = wall(k + 1, 1),
            c = wall(k + 1, 0),
            d = wall(k, 0);
          if ((sign === 1) === front) {
            m.tri(a, b, c);
            if (k) m.tri(a, c, d);
          } else {
            m.tri(a, c, b);
            if (k) m.tri(a, d, c);
          }
          if (front) {
            const f = point(k, 0, true),
              g = point(k + 1, 0, true);
            if (!k) {
              if (sign === 1) m.tri(f, g, b);
              else m.tri(f, b, g);
            } else if (sign === 1) m.quad(f, g, b, a);
            else m.quad(a, b, g, f);
          }
        }
      });
      if (windows) {
        for (let k = 2; k <= (sign === 1 ? steps : steps - 2); k += 2) m.rod(trim, wall(k, 0), wall(k, 1), 0.019);
        for (let k = 0; k < steps; k++) m.rod('#bad2d1', wall(k, 0.55), wall(k + 1, 0.55), 0.014);
      }
    }
    m.with({ color: trim, ink: 'shell' }, () => {
      for (let k = 0; k < steps; k++) {
        const rim = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => (sign === -1 ? m.quad(a, b, c, d) : m.quad(d, c, b, a));
        if (!k) {
          const corner = point(0, 0);
          const lip = (a: Vec3, b: Vec3) => (sign === 1 ? m.tri(corner, b, a) : m.tri(corner, a, b));
          lip(point(1, 0, true), point(1, 0));
          lip(point(0, 1), point(0, 1, true));
          continue;
        }
        rim(point(k, 0), point(k, 0, true), point(k + 1, 0, true), point(k + 1, 0));
        rim(point(0, k + 1), point(0, k + 1, true), point(0, k, true), point(0, k));
      }
    });
  }
}

export function operaHouse(part: Parameters<Builder>[0]) {
  const base = part(9, -1.56);
  base.at(site, () => {
    apron(base, 0, -3.51, 2.37, 3.38, 1.26, -1.64, 0.39, sandstone);
    apron(base, 0, -3.46, 2.36, 3.33, 1.22, -1.25, 0.11, trim);
    base.slab('#d8bda6', [-0.3, -1.14, -0.8], 5.87, 0.39, 4.96, 0.18);
    base.slab('#f3e6d4', [-0.3, -0.75, -0.8], 5.94, 0.06, 5.06, 0.21);
    for (const [x, z, w] of [
      [0.73, 1.43, 1.38],
      [-1.92, 1.03, 1.18],
    ]) {
      for (let i = 0; i < 5; i++)
        apron(
          base,
          x,
          0.64,
          z + 0.64 - i * 0.136,
          w + 0.09 - i * 0.037,
          0.76 - i * 0.045,
          -1.14 + 0.09 * i,
          0.091,
          i % 2 ? trim : '#f7e9d7',
        );
    }
  });

  // The larger hall has a fourth, reverse-facing shell. Each pair of roofs
  // shares a springing line, with the smaller hall set slightly farther back.
  const rows = [
    { x: 0.73, z: 1.43, w: 1.32, yaw: 0.055, scale: 1 },
    { x: -1.92, z: 1.03, w: 1.11, yaw: -0.065, scale: 0.83 },
  ];
  rows.forEach(({ x, z, w, yaw, scale }, index) => {
    const profiles = [
      [0, 1.08, 1.08, 1.16, 0.73],
      [-1.02, 2.36, 1.03, 1.53, 0.91],
      [-2.34, 3.42, 1.03, 1.37, 0.88],
    ];
    if (!index) profiles.push([-3.43, 1.96, 0.93, 1.12, 0.72]);
    profiles.forEach(([offset, h, reach, depth, heel], j) => {
      const m = part(9.75 + j * 0.46 + index * 0.22, deck, 0.39);
      m.at(site, () =>
        m.at(pose(x, deck, z, yaw), () =>
          m.at(pose(0, 0, offset * scale, j === 3 ? Math.PI : 0), () => {
            shell(m, w, h * scale, reach * scale, depth * scale, heel * scale, j === 0 || j === 3);
          }),
        ),
      );
    });
  });

  const restaurant = part(LAST_SHELL_BEAT, deck, 0.38);
  restaurant.at(site, () =>
    restaurant.at(pose(2.63, deck, -2.05, -0.28), () => {
      restaurant.slab(trim, [0, -0.45, 0], 1.38, 0.45, 2.05, 0.34);
      for (const side of [-1, 1])
        restaurant.at(pose(0, 0, side * 0.26, side === 1 ? 0 : Math.PI), () => {
          shell(restaurant, 0.6, side === 1 ? 0.92 : 0.67, 0.63, 0.55, 0.33, true);
        });
    }),
  );
}
