import { compose, rotationX, rotationY, scaling, translation, type Mat4, type Vec3 } from '../engine/core/mat4';
import { MeshBuilder, PATTERN, type PatternId } from '../engine/gen/mesh';
import { drawTree, type TreeRole } from '../engine/gen/tree/tree.gen';
import { ball } from '../engine/parts/actors/kit';
import { MIST } from '../engine/gen/airborne';
import { tube, roundedRect } from '../engine/parts/ground/kit';
import { beatTime, type BuildSequence } from '../effects/buildTimeline';
import type { LifeStage } from '../engine/life/api';

export const ink = '#253044',
  cream = '#fff0cc',
  red = '#f35b40',
  gold = '#ffb52d',
  sea = '#218d93';
export const ground = 1.6;
export const pose = (x: number, y: number, z: number, yaw = 0, size = 1) =>
  compose(translation(x, y, z), rotationY(yaw), scaling(size));

export class Model extends MeshBuilder {
  screen(tile: number, [x, y, z]: Vec3, width: number, height: number) {
    const l = x - width / 2,
      r = x + width / 2;
    this.with({ pattern: PATTERN.display, edge: tile, ink: 'display' }, () =>
      this.quad([l, y, z], [r, y, z], [r, y + height, z], [l, y + height, z], {
        colors: [0, 0xff0000, 0xffff00, 0x00ff00],
      }),
    );
  }
  block(color: string, p: Vec3, size: Vec3, pattern: PatternId = PATTERN.none) {
    this.with({ color, pattern, ink: color }, () => this.boxAt(p, size));
  }
  slab(color: string, p: Vec3, w: number, h: number, d: number, r = 0.3, pattern: PatternId = PATTERN.none) {
    this.with({ color, pattern, ink: color }, () =>
      this.at(translation(...p), () => this.extrude(roundedRect(-w / 2, -d / 2, w / 2, d / 2, r), 0, h)),
    );
  }
  rod(color: string, a: Vec3, b: Vec3, r = 0.06) {
    this.with({ color, ink: color }, () => tube(this, [a, b], r));
  }
  disc(color: string, p: Vec3, r: number, h: number, vertical = true) {
    this.with({ color, ink: color }, () =>
      this.at(compose(translation(...p), rotationX(vertical ? Math.PI / 2 : 0)), () =>
        this.lathe(
          [
            [r, 0],
            [r, h],
          ],
          { segments: 20, capTop: true, capBottom: true },
        ),
      ),
    );
  }
  halo(radius: number) {
    this.with({ color: '#ffcb55', pattern: MIST }, () => ball(this, 0, 0, 0, radius));
  }
  plant(kind: TreeRole, x: number, y: number, z: number, s: number) {
    this.at(pose(x, y, z, x * z, s), () => drawTree(this, kind, Math.round(x * 131 + z * 37 + 4000)));
  }
}

export type Motion = (time: number) => Mat4;
export type Builder = (
  part: (beat: number, pivot?: number, duration?: number) => Model,
  move: (part: Model, motion: Motion, opacity?: (t: number) => number, delay?: number) => void,
) => void;

export function chapter(stage: LifeStage, base: Mat4, build: Builder, timeline: BuildSequence, index: number) {
  const groups: { model: Model; start: number; pivot: number; duration?: number }[] = [];
  build(
    (beat, pivot = 0, duration) => {
      const model = new Model();
      groups.push({ model, start: beatTime(index, beat), pivot, duration });
      return model;
    },
    (model, motion, opacity, delay = 0) => {
      const { start, pivot, duration } = groups[groups.length - 1];
      timeline.add(stage.spawnMesh(model.build(), base), {
        base,
        start: start + delay,
        pivot,
        duration,
        motion,
        opacity,
      });
    },
  );
  for (const { model, start, pivot, duration } of groups) {
    const data = model.build();
    if (data.position.length) timeline.add(stage.spawnMesh(data, base), { start, pivot, duration });
  }
}
