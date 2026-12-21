import { PATTERN } from '../engine/gen/mesh';
import { panel } from '../scene/brands';
import { Model, cream, ink, pose, type Builder } from '../scene/kit';

export const bangalore: Builder = (part, move) => {
  let m = part(2);
  m.slab('#ded9c9', [0, -0.21, 0.66], 10.1, 0.21, 8.2, 0.97, PATTERN.paving);
  m = part(7);
  // Curved concrete planters paired with low timber seats.
  for (const side of [-1, 1]) {
    const x = side * 3.23;
    m.slab(cream, [x, 0, 3.85], 2.87, 0.59, 1.24, 0.51);
    m.slab('#477f69', [x, 0.59, 3.85], 2.62, 0.055, 0.99, 0.41);
    for (let i = -1; i <= 1; i++) m.plant('bush', x + i * 0.78, 0.65, 3.79, 1.39);
    m.slab(ink, [x, 0, 4.56], 2, 0.42, 0.43, 0.12);
    m.slab('#c9905e', [x, 0.42, 4.56], 2.78, 0.21, 0.69, 0.28);
  }
  m = part(2.6);
  // Arcaded glass wing and a stair-stepped planted roof.
  for (let i = 0; i < 3; i++) {
    const x = -3.76 + i * 1.32,
      y = 1.66 + i * 0.7;
    m.block('#2c646c', [x, 0, -2.36], [1.32, y, 1.69]);
    m.block('#92d2d5', [x, 0.15, -1.5], [1.13, y - 0.38, 0.05], PATTERN.glass);
    m.block(cream, [x, y, -2.36], [1.47, 0.24, 1.92]);
    m.plant('bush', x, y + 0.24, -2.35, 1.58);
  }
  m = part(4.3, 4.74);
  m.slab(cream, [0.64, 4.74, -1.16], 3.12, 0.48, 2.36, 0.54);
  m.slab('#83ad56', [0.64, 5.22, -1.16], 2.94, 0.1, 2.19, 0.46);
  m.plant('palm', -0.04, 5.32, -1.3, 1.96);
  m.plant('bush', 0.54, 5.32, -0.68, 1.54);
  m = part(2);
  for (let i = 0; i < 2; i++) {
    const y = i * 2.22,
      x = 1 + i * 0.36;
    m.slab('#237781', [x, y, -0.6], 5.1, 2.25, 4.1, 0.66);
    for (let j = -2; j <= 2; j++) m.block('#87d8d2', [x + j * 0.92, y + 0.25, 1.44], [0.77, 1.63, 0.08]);
    for (let j = -1; j <= 1; j++) m.block('#87d8d2', [x + 2.55, y + 0.25, -0.6 + j], [0.08, 1.63, 0.83]);
    for (let j = -2; j <= 2; j++)
      m.block('#74bdbd', [x + j * 0.89, y + 0.25, -2.65], [0.75, 1.63, 0.07], PATTERN.glass);
    for (let j = -1; j <= 1; j++) m.block('#74bdbd', [x - 2.55, y + 0.25, -0.6 + j], [0.07, 1.63, 0.83], PATTERN.glass);
    m.slab(cream, [x, y + 2, -0.6], 5.7, 0.36, 4.7, 0.8);
  }
  m = part(3.9, 4.59);
  m.slab('#83ad56', [1.35, 4.59, -0.6], 5, 0.15, 4, 0.7);
  m.plant('palm', 2.94, 4.74, -0.96, 2.55);
  for (let i = 0; i < 4; i++) m.plant('bush', i - 0.25, 4.71, 0.6, 1.15);
  m = part(5.5);
  m.slab(ink, [1, 0.02, 2.32], 3.1, 0.2, 1.35);
  m.block(cream, [1, 0.2, 2.32], [0.9, 0.94, 0.65]);
  m.slab(cream, [1, 1.14, 2.32], 3.1, 0.17, 1.35);
  m.block(ink, [1, 1.32, 2.12], [1.65, 1, 0.12]);
  m.screen(panel.koolio, [1, 1.4, 2.21], 1.49, 0.84);
  m.block(ink, [1, 1.31, 2.6], [1.65, 0.07, 0.7]);
  m.block(cream, [2.59, 1.32, 2.28], [0.61, 0.17, 0.59]);
  m.block(ink, [2.59, 1.49, 2.28], [0.58, 1.13, 0.12]);
  m.screen(panel.kiwi, [2.59, 1.57, 2.36], 0.5, 0.92);
  for (let i = 0; i < 4; i++) m.block(cream, [0.46 + 0.33 * i, 1.44, 2.67], [0.26, 0.025, 0.16]);
  part(5.8);
  for (let i = 0; i < 2; i++) {
    const ui = new Model();
    const w = i ? 3.7 : 2.74,
      h = i ? 2.04 : 3.43;
    ui.block(ink, [0, 0, 0], [w + 0.24, h + 0.24, 0.22]);
    ui.screen(i ? panel.koolio : panel.kiwi, [0, 0.12, 0.13], w, h);
    move(
      ui,
      (t) =>
        pose(
          -3.68 + i * 1.39,
          1.75 - i + 0.21 * Math.sin(t + i),
          -0.3 + 2.35 * i,
          -0.28 + 0.18 * Math.sin(t * 0.8 + i),
          1 - i * 0.14,
        ),
      undefined,
      i * 0.085,
    );
  }
};
