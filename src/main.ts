import { mountArchipelago } from './embed/mountArchipelago';

const scene = mountArchipelago({ container: document.querySelector('main')! });
declare global {
  interface Window {
    __getCameraPose?: typeof scene.getCameraPose;
    replayBuild?: typeof scene.replayBuild;
  }
}
// Page-wide shortcuts are confined to the standalone preview.
window.__getCameraPose = scene.getCameraPose;
window.replayBuild = scene.replayBuild;
function key(e: KeyboardEvent) {
  if (e.target !== scene.canvas && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'r')
    scene.replayBuild();
}
window.addEventListener('keydown', key);
import.meta.hot?.dispose(() => {
  window.removeEventListener('keydown', key);
  delete window.__getCameraPose;
  delete window.replayBuild;
  scene.dispose();
});
