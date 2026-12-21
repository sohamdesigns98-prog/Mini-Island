import { createArchipelagoScene } from '../scene/ArchipelagoScene';
import type { Chapter } from '../config/islands';
export type { Chapter };

export interface ArchipelagoOptions {
  container: HTMLElement;
  /** Called once after the initial build and all six images have rendered. */
  onReady?: () => void;
  onSelectChapter?: (chapter: Chapter) => void;
}

export function mountArchipelago({ container, onReady, onSelectChapter }: ArchipelagoOptions) {
  const canvas = document.createElement('canvas');
  canvas.tabIndex = 0;
  canvas.setAttribute(
    'aria-label',
    'Career archipelago. Drag to orbit, scroll to zoom, double-click to reset, R to replay.',
  );
  Object.assign(canvas.style, {
    display: 'block',
    width: '100%',
    height: '100%',
    cursor: 'grab',
    touchAction: 'none',
    opacity: '0',
  });
  container.append(canvas);
  try {
    const scene = createArchipelagoScene(canvas, onReady, onSelectChapter);
    function key(e: KeyboardEvent) {
      if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'r') scene.replayBuild();
    }
    canvas.addEventListener('keydown', key);
    return {
      canvas,
      ...scene,
      dispose() {
        canvas.removeEventListener('keydown', key);
        scene.dispose();
        canvas.remove();
      },
    };
  } catch (error) {
    canvas.remove();
    throw error;
  }
}
