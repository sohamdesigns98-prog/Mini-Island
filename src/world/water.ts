import { SEA_Y } from '../engine/core/grid';
import { type Vec3 } from '../engine/core/mat4';
import { MeshBuilder, PATTERN } from '../engine/gen/mesh';
export const oceanScale = 1.2;
export const offshore = (v: number) => 24 + (v - 24) * oceanScale;
export const islets = (
  [
    [-3, 34, 1.75, 'pine'],
    [6, 0, 1.6, 'stacks'],
    [25, -4, 1.45, 'palm'],
    [48, 5, 2.15, 'beacon'],
    [51, 26, 1.4, 'stacks'],
    [37, 49, 1.85, 'pool'],
    [24, 49, 1.48, 'driftwood'],
    [28, 30, 1.25, 'palm'],
    [1, 26, 1.25, 'stacks'],
  ] as const
).map(([x, z, r, kind]) => [offshore(x), offshore(z), r, kind] as const);

export function radius(a: number) {
  return (
    oceanScale *
    (33.8 -
      2.2 * Math.cos(4 * a) +
      2.1 * Math.sin(3 * a + 1) +
      2.05 * Math.sin(7 * a) +
      1.14 * Math.cos(11 * a + 1.5) +
      0.45 * Math.cos(17 * a))
  );
}

// A single polar fan, subdivided so the original shore shader can follow rounded banks.
// Red identifies the outer rim. Green/blue encode the chapter, or the islet index on small shores.
export function ocean(shore: (x: number, z: number, index: number) => number, sites: readonly (readonly number[])[]) {
  const mesh = new MeshBuilder({ ink: 'sea' }).setPattern(PATTERN.ocean);
  const count = 384,
    rings = 106;
  function sample(i: number, j: number) {
    const a = (i * 2 * Math.PI) / count,
      limit = radius(a),
      r = (limit * j) / rings;
    const x = 24 + Math.cos(a) * r,
      z = 24 + Math.sin(a) * r;
    let owner = 0,
      nearest = Infinity;
    sites.forEach(([u, v], k) => {
      const d = (u - x) ** 2 + (v - z) ** 2;
      if (d < nearest) {
        nearest = d;
        owner = k;
      }
    });
    let dist = shore(x, z, owner);
    let satellite = -1;
    for (const [k, [u, v, size]] of islets.entries()) {
      const d = Math.hypot(u - x, v - z) - size * 0.88;
      if (d < dist) {
        dist = Math.max(0, d);
        satellite = k;
      }
    }
    const rim = limit - r;
    return {
      p: [x, SEA_Y, z] as Vec3,
      edge: Math.min(dist, rim),
      color:
        rim < dist
          ? 0xff0000
          : satellite >= 0
            ? 0x800000 + satellite
            : (owner & 1 ? 0xff00 : 0) | (owner & 2 ? 255 : 0),
    };
  }
  type Point = ReturnType<typeof sample>;
  function face(a: Point, b: Point, c: Point) {
    mesh.tri(a.p, b.p, c.p, { edge: [a.edge, b.edge, c.edge], colors: [a.color, b.color, c.color] });
  }
  let row = Array.from({ length: count }, (_, i) => sample(i, 0));
  for (let j = 1; j <= rings; j++) {
    const next = Array.from({ length: count }, (_, i) => sample(i, j));
    for (let i = 0; i < count; i++) {
      const k = (i + 1) % count;
      face(row[i], next[k], next[i]);
      if (j > 1) face(row[i], row[k], next[k]);
    }
    row = next;
  }
  return mesh.build();
}
