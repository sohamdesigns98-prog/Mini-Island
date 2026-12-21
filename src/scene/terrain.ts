import { ocean } from '../world/water';
import { waterline, buildLandPatch } from '../engine/gen/terrain/terrain.gen';
import { beatTime, islandStart, type BuildSequence } from '../effects/buildTimeline';
import { CELL_H, columnIndex, SIZE_X, SIZE_Z } from '../engine/core/grid';
import { compose, translation, transformPoint } from '../engine/core/mat4';
import { terrainFromHeights } from '../engine/terrain/terrain';
import { terrainSites, offsets, seed, sites, radii } from '../config/islands';
import { satellites } from '../islands/SatelliteIslets';
import { clouds } from '../world/clouds';
import { createFacts, type FactsBase } from '../engine/resolve/facts/api';
import type { ShapePlan } from '../engine/resolve/plan';
import type { TownView } from '../engine/render';
import { lump, rngOf, tuft } from '../engine/parts/ground/kit';
import { Model, ground, pose, ink } from './kit';

export function terrainHeights(only?: number) {
  const heights = new Uint8Array(SIZE_X * SIZE_Z);
  terrainSites.forEach(([cx, cz, yaw], i) => {
    if (only !== undefined && only !== i) return;
    for (let z = 0; z < SIZE_Z; z++)
      for (let x = 0; x < SIZE_X; x++) {
        const u = x + 0.5 - cx,
          v = z + 0.5 - cz,
          a = Math.atan2(v, u);
        const r = Math.hypot(u, v);
        const shore =
          radii[i] + 0.55 * Math.cos(3 * a + i * 2) + 0.44 * Math.sin(5 * a + i) + 0.29 * Math.cos(8 * a + i * 3);
        const back = u * Math.sin(yaw) + v * Math.cos(yaw);
        // Leave a shallow inlet along the film island's southeast ferry lane.
        const shelf = i === 0 ? Math.min(shore - r, 8.85 - v, (11.65 - u - 0.9 * v) / 1.35) : shore - r;
        const level =
          shelf < 0
            ? 0
            : shelf < 1.25
              ? 1
              : i !== 1 && back < -4.2 && shelf > 1.8
                ? i === 0 && back < -5.6
                  ? 4
                  : 3
                : 2;
        const k = columnIndex(x, z);
        heights[k] = Math.max(heights[k], level + (i === 2 && shelf > 1.85 ? 1 : 0));
      }
  });
  return heights;
}

function furniture(m: Model) {
  for (const x of [-1, 1]) {
    m.block(ink, [x, 0, 0], [0.12, 0.64, 0.7]);
    m.block(ink, [x, 0.55, -0.32], [0.12, 0.76, 0.11]);
  }
  for (let i = 0; i < 3; i++) m.block('#c47945', [0, 0.62, -0.28 + i * 0.28], [2.7, 0.12, 0.24]);
  for (let i = 0; i < 2; i++) m.block('#d79050', [0, 0.87 + i * 0.25, -0.32], [2.7, 0.21, 0.11]);
}
export function island(view: TownView, timeline: BuildSequence) {
  const heights = terrainHeights();
  // The renderer needs only a terrain plan. All architecture is built on the stage.
  const base: FactsBase = {
    world: { version: 1, seed, nextSeq: 1, blocks: new Map(), floors: new Map(), edges: new Map() },
    terrain: terrainFromHeights(seed, heights),
    kinds: new Map(),
    structures: new Map(),
    structureAt: new Map(),
    floorAt: new Map(),
    edgeAt: new Map(),
    supports: [],
  };
  const facts = createFacts(base);
  const plan: ShapePlan = {
    ...base,
    facts,
    roles: new Map(),
    tags: new Map(),
    features: [],
    featuresByStructure: new Map(),
    sockets: [],
    socketsByOwner: new Map(),
    claims: new Map(),
    trace: [],
    hash: seed,
  };
  facts.attachShape(plan);
  view.setTown(plan, null);
  const patches = sites.map((_, i) => ({ ...plan, terrain: terrainFromHeights(seed, terrainHeights(i)) }));
  const shores = patches.map(waterline);
  view.stage.spawnMesh(
    ocean((x, z, i) => shores[i](x - offsets[i][0], z - offsets[i][1]), sites),
    translation(0, 0, 0),
  );
  satellites(view.stage, timeline);
  const rand = rngOf(seed);
  const elevation = (x: number, z: number) => CELL_H * heights[columnIndex(Math.floor(x), Math.floor(z))];
  terrainSites.forEach(([cx, cz, yaw], i) => {
    const [dx, dz] = offsets[i];
    const shift = translation(dx, 0, dz);
    const patch = patches[i];
    const land = buildLandPatch(patch, 0, 0, SIZE_X, SIZE_Z);
    timeline.add(view.stage.spawnMesh(land, shift), { start: islandStart(i), duration: 0.56 });
    // Mumbai has its own paved waterfront, road and planting in islands/MumbaiIsland.
    if (i === 1) return;
    const spread = i === 0 ? 1.18 : 1;
    const frame = pose(cx, 0, cz, yaw);
    let m = new Model();
    const detailBeat = i === 3 ? 8.65 : 7;
    const finish = (beat: number, pivot = ground) => {
      timeline.add(view.stage.spawnMesh(m.build(), shift), { start: beatTime(i, beat), pivot });
      m = new Model();
    };
    function local(x: number, z: number) {
      const [u, , v] = transformPoint(frame, [x, 0, z]);
      return pose(u, elevation(u, v), v, yaw);
    }
    for (const [x, z] of [
      [-4.7, 2.7],
      [4.7, 2.9],
      [4.6, -3.4],
    ]) {
      timeline.add(
        view.stage.spawn({ prop: 'lamp' }, compose(shift, local(x * spread, z * spread), pose(0, 0, 0, 0, 2.15))),
        {
          start: beatTime(i, detailBeat + (0.2 * x) / 5),
        },
      );
    }
    if (i !== 2) m.at(compose(local(4.85 * spread, 0.55), pose(0, 0, 0, -1.45, 0.85)), () => furniture(m));
    if (i !== 3)
      for (let n = 0; n < 6; n++) {
        m.at(local(0.46 * Math.sin(n * 0.7), 3.2 * spread + n * 0.61), () =>
          m.slab(n % 2 ? '#dbc496' : '#f5deb6', [0, -0.03, 0], 1.42, 0.09, 0.56, 0.14),
        );
      }
    m.at(local(-5.14 * spread, -1.2), () => {
      for (let k = 0; k < 3; k++) {
        m.at(pose(0, k === 2 ? 0.87 : 0, k === 2 ? 0.42 : k, 0.08 * k), () => {
          m.block('#b87944', [0, 0, 0], [0.96, 0.85, 0.87]);
          for (const x of [-0.36, 0.36]) m.block('#f4b673', [x, 0, 0], [0.1, 0.89, 0.93]);
          for (const y of [0.05, 0.7]) m.block('#79472d', [0, y, 0], [1, 0.08, 0.91]);
        });
      }
    });
    finish(detailBeat);
    // Irregular groves on the upper terraces, clear of the facade and the landing.
    for (let j = 0; j < 16; j++) {
      if (i !== 0 && j % 2 === 1) continue;
      const a = Math.PI + ((j + rand(i, j) * 0.65) * Math.PI) / 16;
      const x = Math.cos(a) * 6.1 * spread,
        z = Math.sin(a) * 5.64 * spread;
      const tree = new Model();
      const size = 1.95 + rand(i, j, 12) * 1.6;
      tree.plant(i === 2 ? 'palm' : j % 3 === 0 ? 'pine' : j % 3 === 1 ? 'round-tree' : 'cypress', 0, 0, 0, size);
      tree.plant('bush', 0.45, 0, 0.33, 1.56);
      timeline.add(view.stage.spawnMesh(tree.build(), compose(shift, local(x, z))), {
        start: beatTime(i, detailBeat + 0.26) + j * 0.012,
        duration: 0.38,
      });
    }
    for (const sign of [-1, 1])
      for (let j = 0; j < 9; j++) {
        const x = sign * (2.83 + j * 0.32),
          z = 5.14 - j * 0.22;
        if (i === 3 && x < 0 && x > -3.14) continue;
        m.at(local(x * spread, z * spread), () => m.plant('bush', 0, 0, 0, 0.84 + 0.64 * rand(i, j, 91)));
      }
    for (let j = 0; j < 135; j++) {
      const a = j * 2.4 + i,
        r = (4.9 + rand(i, j) * 4.7) * spread;
      const x = cx + r * Math.cos(a),
        z = cz + r * Math.sin(a),
        y = elevation(x, z);
      const side = Math.cos(a + yaw) * r,
        depth = Math.sin(a + yaw) * r;
      if (y === 0) continue;
      if (y === CELL_H) {
        const w = 0.13 + 0.41 * rand(i, j, 3);
        m.with({ color: j % 2 ? '#a8998a' : '#c9b49a', ink: 'shore' }, () =>
          lump(m, x, y - 0.07, z, w, w * 0.77, w * 0.86),
        );
      } else if (depth < -4.15 * spread || Math.abs(side) > 5.55 * spread) {
        if (j < 13 && (depth < 0 || i === 0)) {
          const kind =
            i === 2 ? 'palm' : j % 4 === 0 ? 'pine' : j % 3 === 0 ? 'cypress' : j % 2 ? 'fruit-tree' : 'round-tree';
          m.plant(kind, x, y, z, 1.6 + rand(i, j, 5) * 1.65);
        } else if (j % 3 === 0) m.plant('bush', x, y, z, 0.95 + rand(i, j, 9) * 0.65);
        else tuft(m, x, y, z, 0.2 + rand(i, j) * 0.26, rand);
      } else if (Math.abs(side) > 1.55 && depth > 4.7 && i !== 3) tuft(m, x, y, z, 0.21, rand);
    }
    finish(detailBeat + 0.58, 0.8);
  });

  return clouds(view);
}
