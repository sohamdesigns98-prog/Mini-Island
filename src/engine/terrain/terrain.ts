import { columnIndex, inColumnBounds, SIZE_X, SIZE_Z } from '../core/grid';
import { MAT, type Terrain } from '../core/world';

export function terrainFromHeights(seed: number, height: Uint8Array): Terrain {
  if (height.length !== SIZE_X * SIZE_Z) throw new Error('terrainFromHeights: height must have 48 × 48 entries');
  const material = new Uint8Array(SIZE_X * SIZE_Z);
  const h = (x: number, z: number): number => (inColumnBounds(x, z) ? height[columnIndex(x, z)]! : 0);
  for (let z = 0; z < SIZE_Z; z++) {
    for (let x = 0; x < SIZE_X; x++) {
      const here = h(x, z);
      let mat: number = MAT.grass;
      if (here === 0) mat = MAT.water;
      else if (here === 1 && (h(x - 1, z) === 0 || h(x + 1, z) === 0 || h(x, z - 1) === 0 || h(x, z + 1) === 0)) mat = MAT.sand;
      material[columnIndex(x, z)] = mat;
    }
  }
  return { seed, height, material };
}
