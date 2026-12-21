import { compose, rotationX, rotationZ, translation } from '../engine/core/mat4';
import { panel } from '../scene/brands';
import { Model, cream, gold, ink, red, pose, type Builder } from '../scene/kit';

export const film: Builder = (part, move) => {
  let m = part(2, -0.56);
  // Raised stage, alternating boards, stringers and steps.
  for (let i = 0; i < 19; i++) {
    m.block(['#c38857', '#dda56e', '#d39962'][i % 3], [0, -0.18, -4.14 + i * 0.46], [11.32, 0.18, 0.448]);
    for (const side of [-1, 1]) m.disc(ink, [side * 5.4, 0, -4.14 + i * 0.46], 0.035, 0.013, false);
  }
  for (let i = -2; i <= 2; i++) m.block('#75432c', [i * 2.55, -0.61, 0], [0.36, 0.44, 8.65]);
  for (let i = 0; i < 2; i++) m.block('#c28b57', [0, -0.29 - i * 0.17, 4.58 + i * 0.39], [2.69, 0.17, 0.41]);
  m = part(6.9);
  for (const x of [-2.4, 4.02]) {
    m.at(pose(x, 0, 3.34, x < 0 ? 0.12 : -0.43), () => {
      m.block('#354355', [0, 0, 0], [1.92, 0.85, 1.09]);
      m.block(ink, [0, 0.62, 0], [1.99, 0.23, 1.13]);
      for (const j of [-1, 1]) {
        m.block('#aea89b', [j * 0.74, 0, 0], [0.11, 0.89, 1.15]);
        m.block(gold, [j * 0.43, 0.49, 0.58], [0.16, 0.25, 0.06]);
      }
      if (x < 0) m.block(ink, [0, 0.84, 0], [0.58, 0.12, 0.2]);
    });
  }
  // Cable runs and three concentric loops beside the camera.
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 24; j++) {
      const point = (a: number): [number, number, number] => [
        1.82 + (0.52 + i * 0.11) * Math.cos(a),
        0.05,
        3.44 + (0.36 + i * 0.075) * Math.sin(a),
      ];
      m.rod(ink, point((j * Math.PI) / 12), point(((j + 1) * Math.PI) / 12), 0.039);
    }
  m.rod(ink, [2.3, 0.04, 3.09], [3.15, 0.04, 1.8], 0.04);
  m.rod(ink, [3.15, 0.04, 1.8], [4.48, 0.04, -0.92], 0.04);
  function tripod(x: number, y: number, z: number) {
    for (let i = 0; i < 3; i++)
      m.rod(ink, [x, y * 0.72, z], [x + Math.cos(i * 2.094), 0, z + Math.sin(i * 2.094)], 0.09);
    m.rod(ink, [x, y * 0.65, z], [x, y, z], 0.13);
  }
  m = part(4.5);
  // A second softbox, overhead boom and foam microphone.
  tripod(-4.62, 5.25, -3.12);
  m.at(pose(-4.62, 5.25, -3.12, 0.46), () => {
    m.block(ink, [0, -0.87, 0], [1.81, 1.88, 0.76]);
    m.block(cream, [0, -0.75, 0.38], [1.55, 1.64, 0.07]);
  });
  m = part(5.2);
  const pivot = [4.48, 6.85, -3.24] as const;
  tripod(...pivot);
  m.rod(ink, [5.5, 6.55, -3.85], pivot, 0.085);
  m.rod(ink, pivot, [0.6, 7.96, -0.56], 0.075);
  m.disc(gold, pivot, 0.16, 0.14);
  m.rod(ink, [0.6, 7.96, -0.56], [0.6, 7.49, -0.56], 0.045);
  m.rod('#525566', [0.1, 7.67, -0.56], [1.07, 7.31, -0.56], 0.19);
  m = part(3.5);
  m.block(ink, [-1.84, 2.54, 1], [0.36, 1.39, 1.56]);
  m.block('#385664', [-2.04, 2.76, 1], [0.07, 0.92, 1.12]);
  m.block(ink, [-2.02, 3.88, 1], [0.72, 0.09, 1.62]);
  tripod(0.5, 2.6, 1);
  m.block(ink, [0.5, 2.5, 1], [2.5, 1.35, 1.2]);
  m.screen(panel.film, [0.45, 2.59, 1.62], 1.57, 1.18);
  m.rod(ink, [-0.7, 3.2, 1], [-1.6, 3.2, 1], 0.5);
  m.rod(gold, [-1.4, 3.2, 1], [-1.56, 3.2, 1], 0.56);
  for (const x of [-0.28, 1.25]) {
    const reel = new Model();
    reel.disc(ink, [0, 0, 0], 0.82, 0.62);
    reel.disc('#a7adb1', [0, 0, 0.62], 0.69, 0.05);
    for (let i = 0; i < 5; i++)
      reel.disc(ink, [Math.cos(i * 1.257) * 0.43, Math.sin(i * 1.257) * 0.43, 0.68], 0.17, 0.04);
    reel.disc(gold, [0, 0, 0.68], 0.1, 0.05);
    move(reel, (t) => compose(translation(x, 4.38, 0.8), rotationZ(t * 0.45)));
  }
  m = part(3);
  // Cross-braced canvas chair.
  m.at(pose(-4.16, 0, 1.5, 0.39), () => {
    for (const side of [-1, 1]) {
      m.rod('#a45a33', [-side, 0.05, 0.7], [side, 1.45, -0.7], 0.09);
      for (const j of [-1, 1]) m.rod('#a45a33', [side * 0.92, 0, j * 0.8], [side * 0.92, 1.5, -j * 0.8], 0.1);
      m.block(ink, [side * 0.92, 1.4, -0.66], [0.14, 1.7, 0.16]);
      m.block(ink, [side * 0.92, 1.95, 0], [0.2, 0.14, 1.6]);
    }
    m.block(red, [0, 1.37, 0], [2, 0.16, 1.55]);
    m.block(red, [0, 2.27, -0.65], [2, 0.87, 0.15]);
    m.disc(cream, [0, 2.7, -0.56], 0.21, 0.04);
  });
  m = part(4.9);
  tripod(4.48, 5.28, -0.92);
  m.at(pose(4.48, 5.28, -0.92, -0.46), () => m.block(ink, [0, -1, 0], [2.15, 2.2, 0.85]));
  const light = new Model();
  light.block('#ffe294', [0, -0.96, 0.42], [1.95, 2, 0.12]);
  light.block('#fff9d6', [0, -0.83, 0.54], [1.72, 1.74, 0.05]);
  move(light, () => pose(4.48, 5.28, -0.92, -0.46));
  const glow = new Model();
  glow.halo(1.65);
  move(
    glow,
    () => pose(4.19, 5.28, -0.36),
    (t) => 0.22 + 0.15 * Math.cos(t * 2),
  );
  m = part(5.9);
  m.at(pose(-2.32, 0.62, -3.19, -0.2, 0.6), () => {
    m.rod(ink, [0, -1.04, 0], [0, 3, 0], 0.11);
    m.block(ink, [0, 2, 0], [3.35, 2.3, 0.22]);
    for (const y of [2.4, 2.85, 3.25]) m.block(cream, [0, y, 0.13], [2.8, 0.08, 0.04]);
    for (const angle of [0, 0.29])
      m.at(compose(translation(-1.65, 3.9, 0), rotationZ(angle)), () => {
        m.block(ink, [1.65, 0, 0], [3.35, 0.42, 0.25]);
        for (let i = 0; i < 5; i++)
          m.at(compose(translation(0.27 + i * 0.65, 0.02, 0.13), rotationZ(-0.4)), () =>
            m.block(cream, [0, 0, 0], [0.33, 0.44, 0.04]),
          );
      });
  });
  const playback = pose(4.02, 0, 3.34, -0.43);
  m = part(7.1, 0.85);
  m.at(playback, () => {
    m.block(ink, [0, 0.85, 0], [1.05, 0.13, 0.57]);
    m.block(ink, [0, 0.94, 0], [0.19, 0.64, 0.22]);
    m.block(ink, [0, 1.56, 0], [2.86, 2.2, 0.2]);
    m.screen(panel.film, [0, 1.68, 0.12], 2.61, 1.96);
    m.disc(red, [1.2, 1.62, 0.12], 0.045, 0.03);
  });
  // A small enamel creator badge clipped to the playback monitor.
  m = part(7.42, 3.76);
  m.at(playback, () => {
    m.block(ink, [0.84, 3.74, 0], [0.22, 0.24, 0.11]);
    m.at(compose(translation(0.84, 4.24, 0), rotationX(Math.PI / 2)), () => {
      m.slab(ink, [0, -0.08, 0], 1.46, 0.16, 1, 0.23);
      m.slab('#ff0000', [0, 0.08, 0], 1.36, 0.045, 0.9, 0.19);
    });
    m.with({ color: '#ffffff' }, () => m.tri([0.67, 4, 0.14], [1.12, 4.24, 0.14], [0.67, 4.48, 0.14]));
  });
};
