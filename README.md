# Mini Island

Soham Mundhe’s interactive portfolio intro follows four chapters across an illustrated archipelago — filmmaking, advertising in Mumbai, product design in Bangalore and interaction design in Sydney.

## Run locally

Use Node.js 22.12+ and run `npm ci`, then `npm run dev`. Drag to orbit, scroll to zoom, double-click to reset or press **R** to replay construction. The standalone preview exposes `window.__getCameraPose()` and `window.replayBuild()`.

## Embed

Keep the relative paths under `src/` together and install Three.js from the package manifest. Give the host element a width and height, then mount it in the browser.

```ts
import { mountArchipelago } from './src/embed/mountArchipelago';

const scene = mountArchipelago({
  container: document.querySelector<HTMLElement>('#archipelago')!,
  onReady: () => console.log('Scene ready'),
  onSelectChapter: id => console.log(id),
});

// On unmount
scene.dispose();
```

The optional selection callback receives `film`, `mumbai`, `bangalore` or `sydney`. The handle also exposes `canvas`, `getCameraPose()`, `reset()` and `replayBuild()`. The embedded scene scopes keyboard controls to its canvas.

## Verify

Run `npm run check` for types, lint, scene tests and the production build. Run `npm run e2e` with Playwright Chromium installed for browser checks. Vite bundles all six images locally and writes the standalone site to `dist/`.
