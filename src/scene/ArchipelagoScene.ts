import type { Chapter } from '../config/islands';
import { brandAtlas } from './brands';
import { displayRatio } from '../effects/pixelPass';
import { createTownView } from '../engine/render';
import { createSignals } from '../engine/life/signals';
import { island } from './terrain';
import { siteFrame, seed } from '../config/islands';
import { chapter } from './kit';
import { film } from '../islands/FilmIsland';
import { mumbai } from '../islands/MumbaiIsland';
import { bangalore } from '../islands/BangaloreIsland';
import { sydney } from '../islands/SydneyIsland';
import { controller } from '../config/camera';
import { harbour } from '../world/boats';
import { crossings } from '../world/crossings';
import { BuildSequence, COMPLETE, clamp01, LAUNCH, ENVIRONMENT_DURATION } from '../effects/buildTimeline';

export function createArchipelagoScene(
  canvas: HTMLCanvasElement,
  onReady?: () => void,
  onSelectChapter?: (id: Chapter) => void,
) {
  const atlas = brandAtlas();
  const kiosk = { open: false };
  let disposed = false,
    ready = false,
    raf = 0;
  const timeline = new BuildSequence();
  const cleanup: (() => void)[] = [atlas.dispose];
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(raf);
    for (const release of cleanup.reverse()) release();
    cleanup.length = 0;
  }
  try {
    const view = createTownView(canvas, {
      displayAtlas: atlas.texture,
      groundStageProps: true,
      diorama: true,
      pixelRatio: displayRatio(),
      shores: timeline.shores,
      isletWave: timeline.isletWave,
    });
    cleanup.push(() => view.dispose());
    const signals = createSignals(seed);
    signals.hold('day');
    signals.holdSeason('summer');
    signals.holdWeather('clear');
    signals.settleWeather();
    const ambient = island(view, timeline);
    const traffic = harbour(view.stage);
    [film, mumbai, bangalore, sydney(kiosk)].forEach((build, i) =>
      chapter(view.stage, siteFrame(i), build, timeline, i),
    );
    crossings(view.stage, timeline);
    const camera = controller(
      view,
      () => {
        kiosk.open = !kiosk.open;
      },
      timeline.shores,
      onSelectChapter,
    );
    cleanup.push(camera.dispose);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let last = performance.now(),
      idle = 0,
      sailing = 0,
      manual = false;

    function replayBuild() {
      if (disposed) return;
      camera.reset();
      manual = true;
      timeline.replay();
      sailing = 0;
    }
    function frame(now: number) {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      const step = reduced.matches ? 0 : Math.min(0.1, dt);
      idle += step;
      signals.advance(step);
      camera.update();
      // Some drivers compile the first draw asynchronously. Start only after a warm frame.
      if (view.started?.() === false) {
        view.canvas.style.opacity = '0';
        view.render(signals);
        raf = requestAnimationFrame(frame);
        return;
      }
      const elapsed = timeline.sample(now, idle, reduced.matches && !manual);
      const fade = clamp01(elapsed / ENVIRONMENT_DURATION);
      view.canvas.style.opacity = String(fade * fade * (3 - 2 * fade));
      if (elapsed > LAUNCH) sailing += step;
      traffic(sailing, elapsed);
      ambient(idle, elapsed);
      view.render(signals);
      if (!ready && elapsed >= COMPLETE && atlas.ready()) {
        ready = true;
        onReady?.();
        if (disposed) return;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return {
      replayBuild,
      getCameraPose: camera.getCameraPose,
      reset: camera.reset,
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
