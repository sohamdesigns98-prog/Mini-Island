import { compose, scaling, translation, type Mat4, type Mat4Like } from '../engine/core/mat4';
import type { InstanceHandle } from '../engine/life/api';

// Seconds. A beat is a PROP_STAGGER measured from the start of its chapter.
export const ENVIRONMENT_DURATION = 0.8;
export const ISLAND_STAGGER = 1.68;
export const PROP_STAGGER = 0.175;
export const SPRING_DURATION = 0.48;
export const islandStart = (i: number) => ENVIRONMENT_DURATION + i * ISLAND_STAGGER;
export const beatTime = (i: number, beat: number) => islandStart(i) + beat * PROP_STAGGER;
export const LAST_SHELL_BEAT = 11.55;
export const CROSSINGS = beatTime(3, LAST_SHELL_BEAT) + SPRING_DURATION;
export const ISLET_INTERVAL = 0.064;
export const isletStart = (i: number) => CROSSINGS + i * ISLET_INTERVAL;
export const LAUNCH = CROSSINGS + 0.87;
export const COMPLETE = LAUNCH + 1.15;

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export function spring(progress: number) {
  const u = clamp01(progress) - 1;
  return 1 + u * u * (2.36 * u + 1.36);
}

type Track = {
  start: number;
  pivot?: number;
  duration?: number;
  base?: Mat4Like;
  motion?: (time: number) => Mat4;
  opacity?: (time: number) => number;
};

// All transforms are absolute. No incremental scaling or mesh rebuilds on replay.
export class BuildSequence {
  readonly isletWave = { value: -1 };
  readonly shores: [number, number, number, number] = [0, 0, 0, 0];
  private tracks: ((elapsed: number, idle: number) => void)[] = [];
  private origin: number | undefined;

  add(handle: InstanceHandle, track: Track) {
    const { start, pivot = 0, duration = SPRING_DURATION, base = handle.base, motion, opacity } = track;
    let settled = false;
    this.tracks.push((elapsed, idle) => {
      const progress = clamp01((elapsed - start) / duration);
      if (progress === 1 && settled && !motion && !opacity) return;
      settled = progress === 1;
      handle.setVisible(progress > 0);
      if (!progress) return;
      const local = motion?.(idle);
      if (settled) handle.setMatrix(local ? compose(base, local) : base);
      else {
        const s = spring(progress);
        // Grow vertically from the support surface. Keep the footprint in place.
        const rise = compose(translation(0, pivot * (1 - s), 0), scaling(1, s, 1));
        handle.setMatrix(local ? compose(base, rise, local) : compose(base, rise));
      }
      if (opacity) handle.setParams(opacity(idle));
    });
  }

  replay() {
    this.origin = undefined;
  }

  sample(now: number, idle: number, skip = false) {
    this.origin ??= now;
    const elapsed = skip ? COMPLETE : Math.max(0, (now - this.origin) / 1000);
    for (let i = 0; i < 4; i++) this.shores[i] = clamp01((elapsed - islandStart(i)) / 0.23);
    this.isletWave.value = (elapsed - CROSSINGS) / ISLET_INTERVAL;
    for (const apply of this.tracks) apply(elapsed, idle);
    return elapsed;
  }
}
