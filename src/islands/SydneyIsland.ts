import { compose, rotationX, translation } from '../engine/core/mat4';
import { PATTERN } from '../engine/gen/mesh';
import { operaHouse } from './operaHouse';
import { panel } from '../scene/brands';
import { Model, cream, ink, red, gold, sea, pose, type Builder } from '../scene/kit';

// Raised, extruded lettering so the sign holds up in oblique views.
function letters(m: Model) {
  const white = '#fffdf6';
  for (const x of [0, 0.56]) m.block(white, [x, 0.04, 0], [0.16, 0.85, 0.065]);
  m.block(white, [0.28, 0, 0], [0.56, 0.17, 0.065]);
  m.block(white, [1.12, 0, 0], [0.16, 0.89, 0.065]);
  m.block(white, [1.12, 0.73, 0], [0.72, 0.16, 0.065]);
  for (const y of [0, 0.37, 0.73]) m.block(white, [1.99, y, 0], [0.66, 0.16, 0.065]);
  m.block(white, [1.74, 0.42, 0], [0.16, 0.42, 0.065]);
  m.block(white, [2.24, 0.06, 0], [0.16, 0.38, 0.065]);
}

export const sydney =
  (kiosk: { open: boolean }): Builder =>
  (part, move) => {
    let m = part(2);
    m.slab('#dfcba9', [0, -0.21, 0], 10.3, 0.21, 7.25, 0.55, PATTERN.paving);
    const bronze = '#754d37',
      concrete = '#c69b68',
      window = '#302f33';
    m.at(pose(-0.52, 0, -1.18), () => {
      // Stepped podium and sheltered street entrance.
      for (let i = 0; i < 2; i++) {
        const w = 8.45 - i * 1.1,
          d = 4.58 - i * 0.82,
          y = i * 1.25;
        m.block('#594339', [0, y, 0], [w, 1.23, d]);
        for (const side of [-1, 1]) {
          for (let j = -4; j <= 4; j++) m.block(window, [j * 0.77, y + 0.36, (side * d) / 2], [0.57, 0.48, 0.06]);
          for (let j = -2; j <= 2; j++) m.block(window, [(side * w) / 2, y + 0.36, j * 0.69], [0.06, 0.48, 0.42]);
        }
        m.block(bronze, [0, y + 0.99, 0], [w + 0.24, 0.29, d + 0.25]);
      }
      m.block(ink, [0, 0.01, 2.35], [2.4, 1.03, 0.21]);
      for (const j of [-1, 0, 1]) m.block('#ac9373', [j * 1.08, 0, 2.49], [0.1, 1.06, 0.09]);
      m.block('#ac9373', [0, 1, 2.56], [2.8, 0.21, 1.03]);
    });
    m = part(3.6, 2.5, 0.68);
    m.at(pose(-0.52, 0, -1.18), () => {
      // Continuous recessed glazing between projecting precast sunshades.
      m.block(window, [0, 2.5, 0], [5.85, 9.5, 2.86]);
      for (let i = 0; i < 13; i++) {
        const y = 2.5 + i * 0.72;
        m.block('#ab784b', [0, y, 0], [6.18, 0.32, 3.22]);
        m.block(concrete, [0, y + 0.24, 0], [6.37, 0.15, 3.39]);
        for (const sign of [-1, 1]) {
          for (let j = -5; j <= 5; j++) m.block('#896044', [j * 0.53, y + 0.39, 1.44 * sign], [0.061, 0.33, 0.07]);
          for (let j = -2; j <= 2; j++) m.block('#896044', [2.94 * sign, y + 0.39, j * 0.52], [0.07, 0.33, 0.061]);
        }
      }
    });
    m = part(6.05, 11.86, 0.34);
    m.at(pose(-0.52, 0, -1.18), () => {
      m.block('#ad7f50', [0, 11.86, 0], [6.36, 1.58, 3.38]);
      m.block('#daba8e', [0, 13.44, 0], [6.45, 0.15, 3.46]);
      m.block('#8a705c', [0, 13.59, 0], [6.09, 0.07, 3.11]);
      for (const sign of [-1, 1]) {
        m.at(pose(-1.23 * sign, 11.94, sign * 1.71, sign === 1 ? 0 : Math.PI), () =>
          m.screen(panel.uts, [0, 0, 0], 3.27, 1.42),
        );
        m.at(pose(3.2 * sign, 11.98, 0, (sign * Math.PI) / 2), () => m.screen(panel.uts, [0, 0, 0], 3.06, 1.34));
        m.block('#aa825d', [sign * 2.22, 13.66, 0], [1.26, 0.37, 2.4]);
      }
    });
    m = part(6.8);
    m.rod(ink, [-3.9, 0, 2.2], [-3.9, 4.4, 2.2], 0.07);
    m.rod(ink, [-3.9, 4.32, 2.2], [-2.49, 4.32, 2.2], 0.06);
    part(7.1, 4.32);
    const flag = new Model();
    flag.block('#da231f', [0, -2.87, 0], [1.15, 2.84, 0.08]);
    flag.at(pose(-0.45, -0.69, 0.06, 0, 0.4), () => letters(flag));
    flag.block(cream, [0, -2.62, 0.06], [0.73, 0.08, 0.06]);
    move(flag, (t) => compose(translation(-3.17, 4.32, 2.2), rotationX(0.07 * Math.sin(1.7 * t))));
    m = part(8.3);
    m.disc(cream, [1.7, 0, 1.94], 1.28, 0.23, false);
    m.block(red, [1.7, 0.23, 1.94], [1, 0.88, 0.6]);
    m.block(ink, [1.7, 1.1, 1.94], [1.65, 1.39, 0.4]);
    m.block(sea, [1.7, 1.21, 2.16], [1.4, 1.13, 0.08]);
    m.disc(cream, [1.7, 1.78, 2.26], 0.32, 0.04);
    const response = new Model();
    response.block(gold, [0, 0, 0], [1.4, 1.13, 0.06]);
    response.rod(ink, [-0.39, 0.55, 0.08], [-0.12, 0.27, 0.08], 0.08);
    response.rod(ink, [-0.12, 0.27, 0.08], [0.38, 0.86, 0.08], 0.08);
    move(response, () => pose(1.7, 1.21, kiosk.open ? 2.36 : 1.94));
    const glow = new Model();
    glow.halo(0.83);
    move(
      glow,
      (t) => pose(1.7, 3.34 + 0.12 * Math.sin(t * 2), 2),
      (t) => 0.36 + 0.18 * Math.sin(t * 2),
    );
    const beacon = new Model();
    beacon.disc(gold, [0, 0, 0], 0.37, 0.16);
    beacon.disc(cream, [0, 0, 0.17], 0.22, 0.04);
    move(beacon, (t) => pose(1.7, 3.34 + 0.12 * Math.sin(t * 2), 2, 0, 0.9 + 0.2 * Math.sin(t * 2)));
    m = part(7.7, -1.45);
    for (let i = 0; i < 5; i++) m.block('#c9af91', [1.48, -0.26 - i * 0.24, 6.89 + i * 0.59], [3.2, 0.27, 0.61]);
    operaHouse(part);
  };
