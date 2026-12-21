import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';

// Source rectangles in image pixels. Each panel has its own aspect ratio in world space.
const panels = [
  [new URL('../assets/filmmaking-set.jpg', import.meta.url), 0, 0, 1440, 1080],
  [new URL('../assets/kiwi-ui.png', import.meta.url), 564, 94, 790, 986],
  [new URL('../assets/koolio-ui.png', import.meta.url), 629, 362, 650, 356],
  [new URL('../assets/uts-mark.png', import.meta.url), 305, 226, 2400, 1050],
  [new URL('../assets/manthan-case-study-02.svg', import.meta.url), 0, 0, 1092, 607],
  [new URL('../assets/tipsy-tiger-13.jpg', import.meta.url), 622, 752, 1170, 650],
] as const;
export const panel = { film: 0, kiwi: 1, koolio: 2, uts: 3, manthan: 4, tiger: 5 } as const;

export function brandAtlas() {
  const canvas = document.createElement('canvas');
  const size = 1024;
  canvas.width = size * 2;
  canvas.height = size * Math.ceil(panels.length / 2);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = true;
  texture.generateMipmaps = true;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  const images: HTMLImageElement[] = [];
  let loaded = 0;
  panels.forEach(([url, x, y, w, h], i) => {
    const img = new Image();
    images.push(img);
    img.onload = () => {
      ctx.drawImage(img, x, y, w, h, (i % 2) * size, Math.floor(i / 2) * size, size, size);
      img.onload = null;
      loaded++;
      texture.needsUpdate = true;
    };
    img.src = url.href;
  });
  return {
    texture,
    ready: () => loaded === panels.length,
    dispose() {
      for (const image of images) image.onload = null;
      images.length = 0;
      texture.dispose();
      canvas.width = canvas.height = 0;
    },
  };
}
