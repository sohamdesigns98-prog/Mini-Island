import { oceanScale } from '../world/water';
import { fitZoom } from '../effects/pixelPass';
import { OrthographicCamera, Vector3, MathUtils } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CELL_H } from '../engine/core/grid';
import type { TownView } from '../engine/render';
import { transformPoint } from '../engine/core/mat4';
import { siteFrame, sites, radii, chapters, type Chapter } from './islands';

export function controller(
  view: TownView,
  togglePrototype: () => void,
  visible: readonly number[],
  select?: (chapter: Chapter) => void,
) {
  const canvas = view.canvas;
  // OrbitControls owns the input pose. TownView still draws every pass.
  const camera = new OrthographicCamera(-24, 24, 24, -24, 0.1, 400);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.095;
  controls.rotateSpeed = 0.62;
  controls.zoomToCursor = true;
  controls.screenSpacePanning = false;
  controls.minPolarAngle = MathUtils.degToRad(15);
  controls.maxPolarAngle = MathUtils.degToRad(69);
  const center = new Vector3(24, 2.6, 24);
  let fit = 1;
  function reset() {
    // Consume any residual pan or orbit inertia before restoring the landing pose.
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = true;
    controls.target.copy(center);
    camera.position.copy(center).add(new Vector3(-81, 62, 112));
    camera.zoom = fit;
    camera.updateProjectionMatrix();
    controls.update();
  }
  function resize() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight);
    view.resize(w, h);
    const aspect = w / h;
    camera.right = 24 * aspect;
    camera.left = -camera.right;
    const prev = fit;
    fit = fitZoom(aspect) / oceanScale;
    controls.minZoom = fit * 0.75;
    controls.maxZoom = 5;
    camera.zoom *= fit / prev;
    camera.updateProjectionMatrix();
  }
  resize();
  reset();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.ondblclick = reset;
  const kiosk = transformPoint(siteFrame(3), [1.7, 1.92, 2.26]);
  function hit(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * canvas.clientWidth) / rect.width;
    const y = ((e.clientY - rect.top) * canvas.clientHeight) / rect.height;
    const [kx, ky] = view.worldToScreen(kiosk);
    if (visible[3] && Math.hypot(kx - x, ky - y) < Math.max(11, (camera.zoom * canvas.clientHeight) / 58))
      return 'kiosk';
    if (!select) return;
    const { origin, dir } = view.screenToRay(x, y);
    // Intersect the shore plane first, then the narrower elevated landmarks.
    for (const height of [1.6, 4, 7, 10, 13]) {
      const t = (height - origin[1]) / dir[1];
      const index = sites.findIndex(
        ([cx, cz], i) =>
          visible[i] &&
          height <= [7, 13, 10, 13][i] &&
          Math.hypot(origin[0] + t * dir[0] - cx, origin[2] + t * dir[2] - cz) <
            radii[i] * (height < 2 ? 1 : height < 8 ? 0.72 : 0.38),
      );
      if (index >= 0) return chapters[index];
    }
  }
  let down: PointerEvent | undefined;
  canvas.onpointerdown = (e) => {
    down = e.isPrimary ? e : undefined;
  };
  canvas.onpointercancel = () => {
    down = undefined;
  };
  canvas.onpointermove = (e) => {
    canvas.style.cursor = e.buttons ? 'grabbing' : hit(e) ? 'pointer' : 'grab';
  };
  canvas.onpointerup = (e) => {
    const tap =
      down &&
      e.pointerId === down.pointerId &&
      e.button === 0 &&
      Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 5;
    down = undefined;
    canvas.style.cursor = 'grab';
    if (!tap) return;
    const result = hit(e);
    if (result === 'kiosk') togglePrototype();
    else if (result) select?.(result);
  };
  const delta = new Vector3();
  const getCameraPose = () => ({
    position: camera.position.toArray(),
    target: controls.target.toArray(),
    zoom: camera.zoom,
  });
  return {
    reset,
    getCameraPose,
    dispose() {
      observer.disconnect();
      controls.dispose();
      canvas.ondblclick =
        canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
          null;
    },
    update: () => {
      controls.update();
      const target = controls.target;
      delta.copy(target);
      target.x = MathUtils.clamp(target.x, 2, 46);
      target.z = MathUtils.clamp(target.z, 2, 46);
      target.y = center.y;
      camera.position.sub(delta.sub(target));
      view.setCamera({
        yaw: MathUtils.radToDeg(controls.getAzimuthalAngle()),
        pitch: 90 - MathUtils.radToDeg(controls.getPolarAngle()),
        zoom: camera.zoom,
        target: [target.x, target.y / CELL_H, target.z],
      });
    },
  };
}
