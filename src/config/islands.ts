import { CELL_H } from '../engine/core/grid';
import { ground, pose } from '../scene/kit';
export const chapters = ['film', 'mumbai', 'bangalore', 'sydney'] as const;
export type Chapter = (typeof chapters)[number];
export const radii = [9.6, 9.25, 8.59, 8.31] as const;
// Clockwise from the southwest. Each site has a local street grid.
export const terrainSites = [
  [12.5, 37.5, -0.19],
  [10.5, 14.5, 0.21],
  [31.5, 10.5, -0.38],
  [37.5, 32.5, 0.13],
] as const;
// Build in the original 48-cell grid so shore contours, terraces and seeded props
// remain identical. Translate each complete patch into open water afterwards.
export const offsets = [
  [-1, 6],
  [-3, -5],
  [2, -6],
  [5, 3],
] as const;
export const sites = terrainSites.map(([x, z, yaw], i) => [x + offsets[i][0], z + offsets[i][1], yaw] as const);
export const seed = 229;
export function siteFrame(i: number) {
  const [x, z, yaw] = sites[i];
  return pose(x, ground + (i === 2 ? CELL_H : 0) + (i === 0 ? 0.49 : 0.13), z, yaw, 0.88);
}
