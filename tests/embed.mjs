/* global window, document */
import process from 'node:process';
import console from 'node:console';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer, preview } from 'vite';

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1500, height: 950 }, reducedMotion: 'reduce' });
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
let dev, prod;
try {
  prod = await preview({ preview: { host: '127.0.0.1', port: 4191 } });
  await page.goto(prod.resolvedUrls.local[0]);
  await page.waitForFunction(() => document.querySelector('canvas')?.style.opacity === '1');
  const pose = await page.evaluate(() => window.__getCameraPose());
  await page.mouse.move(740, 560);
  await page.mouse.wheel(0, -740);
  await page.waitForFunction((zoom) => window.__getCameraPose().zoom > zoom, pose.zoom);
  await page.keyboard.press('r');
  await page.waitForFunction(() => document.querySelector('canvas').style.opacity === '0');
  assert.deepEqual(await page.evaluate(() => window.__getCameraPose()), pose);
  await page.waitForFunction(() => document.querySelector('canvas').style.opacity === '1');
  await page.waitForTimeout(10000);
  assert.deepEqual(errors, []);
  dev = await createServer({ server: { host: '127.0.0.1', port: 5191 } });
  await dev.listen();
  await page.route('**/embed-test', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<main style="width:1380px;height:800px;margin:45px"></main>' }),
  );
  await page.goto(dev.resolvedUrls.local[0] + 'embed-test');
  await page.evaluate(async () => {
    const { mountArchipelago } = await import('/src/embed/mountArchipelago.ts');
    window.selections = [];
    window.ready = 0;
    window.mount = () =>
      mountArchipelago({
        container: document.querySelector('main'),
        onReady: () => window.ready++,
        onSelectChapter: (id) => window.selections.push(id),
      });
    window.instance = window.mount();
  });
  await page.waitForFunction(() => window.ready === 1);
  const canvas = page.locator('canvas');
  for (const [x, y] of [
    [694, 514],
    [423, 392],
    [645, 304],
    [940, 393],
  ])
    await canvas.click({ position: { x, y } });
  assert.deepEqual(await page.evaluate(() => window.selections), ['film', 'mumbai', 'bangalore', 'sydney']);
  await page.evaluate(() => {
    document.querySelector('main').style.width = '730px';
  });
  await page.waitForFunction(() => window.instance.canvas.width === 730);
  await canvas.focus();
  await page.keyboard.press('r');
  await page.waitForFunction(() => window.instance.canvas.style.opacity === '0');
  await page.evaluate(() => {
    window.context = window.instance.canvas.getContext('webgl2');
    window.instance.dispose();
    window.instance.dispose();
  });
  await page.waitForFunction(() => window.context.isContextLost());
  assert.equal(await canvas.count(), 0);
  await page.evaluate(() => {
    window.instance = window.mount();
  });
  await page.waitForFunction(() => window.ready === 2);
  assert.equal(await canvas.count(), 1);
  await page.evaluate(() => window.instance.dispose());
  assert.deepEqual(errors, []);
  console.log('Production replay and embedded chapter clicks, resize, disposal and remount passed.');
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
  await dev?.close();
  prod?.httpServer.close();
}
