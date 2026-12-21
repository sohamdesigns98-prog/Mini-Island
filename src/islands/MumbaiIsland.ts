import { panel } from '../scene/brands';
import { CatmullRomCurve3, Vector3 } from 'three';
import { compose, rotationX, rotationY, type Vec3 } from '../engine/core/mat4';
import { PATTERN } from '../engine/gen/mesh';
import { pose, type Builder, Model } from '../scene/kit';

const sandstone = '#D4B07A',
  ochre = '#C69D63',
  recess = '#754C32',
  trim = '#F2D299';
const ivory = '#EDE2CC',
  stone = '#D8C7A8',
  rust = '#B9533B',
  copper = '#81392D',
  windowBlue = '#39434B';

type XY = [number, number];
// Extrude upright masonry profiles along the depth of the building.
function relief(m: Model, color: string, outline: XY[], back: number, front: number) {
  m.with({ color, ink: color }, () => m.at(rotationX(-Math.PI / 2), () => m.extrude(outline, -front, -back)));
}
function arch(radius: number, spring: number, point = 0) {
  return Array.from({ length: 11 }, (_, i): XY => {
    const a = (i * Math.PI) / 10;
    return [radius * Math.cos(a), spring + radius * (Math.sin(a) + point * (1 - Math.abs(Math.cos(a))))];
  });
}
function niche(m: Model, r: number, h: number) {
  relief(m, windowBlue, [[r, 0], ...arch(r, h), [-r, 0]], -0.02, 0.025);
  m.block(stone, [0, h * 0.65, 0.03], [2 * r, 0.047, 0.05]);
  m.block(ivory, [0, -0.03, 0.035], [2 * r + 0.09, 0.065, 0.12]);
}

// Each span has a real opening, with a projecting arch moulding on both faces.
function span(m: Model, w: number, d: number, h: number, r: number, spring: number) {
  const curve = arch(r, spring, 0.38);
  for (const side of [-1, 1]) {
    const pier = w / 2 - r;
    m.block(sandstone, [side * (r + pier / 2), 0, 0], [pier, h, d]);
    m.block(ochre, [side * (r + pier / 2), 0, 0], [pier + 0.045, 0.23, d + 0.14]);
    m.at(pose(0, 0, 0, side > 0 ? 0 : Math.PI), () => {
      const z = d / 2;
      relief(m, trim, [...arch(r + 0.09, spring, 0.38), ...curve.slice().reverse()], z, z + 0.085);
      for (const sign of [-1, 1]) {
        m.block(trim, [sign * (r + 0.045), 0, z + 0.04], [0.09, spring, 0.085]);
        m.block(recess, [sign * (r + 0.12), 0.2, z + 0.02], [0.04, spring - 0.2, 0.055]);
      }
    });
  }
  relief(m, ochre, [...curve, [-r, h], [r, h]], -d / 2, d / 2);
  // Recessed soffit and jambs carry the deeper brown through the passage.
  for (const sign of [-1, 1]) m.block(recess, [sign * r, 0, 0], [0.028, spring, d - 0.07]);
  for (const [y, height, extra, color] of [
    [0, 0.085, 0.12, recess],
    [0.085, 0.12, 0.24, trim],
    [0.205, 0.38, 0, ochre],
    [0.585, 0.09, 0.14, trim],
  ] as const)
    m.block(color, [0, h + y, 0], [w + extra, height, d + extra]);
  for (const sign of [-1, 1])
    for (let j = 0; j < Math.floor(w / 0.21); j++)
      m.block(ochre, [(j - (Math.floor(w / 0.21) - 1) / 2) * 0.21, h - 0.14, sign * (d / 2 + 0.04)], [0.1, 0.14, 0.12]);
}
function gateway(m: Model) {
  span(m, 2.94, 2.56, 3.12, 1.03, 1.38);
  for (const side of [-1, 1]) {
    m.at(pose(side * 2.34, 0, 0), () => span(m, 1.74, 2.03, 2.4, 0.36, 0.89));
    m.block(ochre, [side * 3.22, 0.27, 0], [0.09, 1.88, 1.55]);
    m.at(pose(side * 3.27, 0.38, 0, (side * Math.PI) / 2), () => niche(m, 0.41, 0.96));
    m.block(trim, [0, 3.4, side * 1.29], [2.26, 0.24, 0.045]);
    for (let k = -5; k <= 5; k++) m.block(sandstone, [k * 0.2, 3.79, side * 1.24], [0.12, 0.12, 0.13]);
    for (const z of [-1.26, 1.26]) {
      m.at(pose(side * 1.42, 0, z), () => {
        m.with({ ink: 'minaret', color: ochre }, () =>
          m.lathe(
            [
              [0.26, 0],
              [0.26, 0.37],
              [0.19, 0.54],
              [0.19, 3.73],
              [0.25, 3.85],
              [0.2, 4.21],
              [0.24, 4.28],
              [0.15, 4.48],
              [0, 4.71],
            ],
            { segments: 8, smooth: false },
          ),
        );
        for (const y of [0.39, 2.5, 3.14, 3.79, 4.22]) m.disc(trim, [0, y, 0], 0.255, 0.085, false);
        for (let i = 0; i < 8; i++)
          m.at(pose(0, 0, 0, (i * Math.PI) / 4), () => m.block(recess, [0, 3.93, 0.22], [0.065, 0.22, 0.032]));
      });
    }
  }
}

// A hollow quadrangle with continuous galleries along the public faces.
function gallery(m: Model, bays: number, pitch: number) {
  const w = bays * pitch;
  m.block(stone, [0, 0, -0.77], [w, 4.55, 1.54]);
  for (let row = 0; row < 4; row++) {
    const y = row * 1.09;
    m.block(ivory, [0, y + 1.035, 0], [w, 0.095, 0.26]);
    for (let j = 0; j < bays; j++) {
      const x = (j - (bays - 1) / 2) * pitch;
      m.at(pose(x, y + 0.12, 0), () => niche(m, row ? 0.192 : 0.253, row ? 0.56 : 0.62));
      if (row > 0) {
        m.block('#b59876', [x, y + 0.04, 0.11], [pitch * 0.78, 0.085, 0.26]);
        m.block(ivory, [x, y + 0.28, 0.215], [pitch * 0.76, 0.07, 0.06]);
        for (const s of [-1, 1]) m.block(ivory, [x + s * 0.21, y + 0.12, 0.21], [0.055, 0.17, 0.065]);
      }
    }
  }
  for (let j = 0; j <= bays; j++) {
    const x = (j - bays / 2) * pitch;
    m.block(ivory, [x, 0, 0.041], [j % 3 ? 0.07 : 0.14, 4.52, 0.14]);
    if (j % 3 === 0) m.block('#c88766', [x, 0.31, 0.12], [0.061, 3.84, 0.05]);
  }
  m.block(ivory, [0, 4.45, -0.77], [w + 0.12, 0.17, 1.84]);
}
function mansard(m: Model, w: number) {
  const levels = [
    [w / 2, 0.92, 0],
    [w / 2 - 0.34, 0.48, 0.59],
    [w / 2 - 0.52, 0.12, 0.78],
  ];
  for (const sign of [-1, 1]) {
    for (let i = 1; i < levels.length; i++) {
      const [x, z, y] = levels[i - 1],
        [u, v, h] = levels[i];
      m.at(pose(0, 0, 0, sign === 1 ? 0 : Math.PI), () => {
        m.with({ color: i === 1 ? rust : '#cd7052', ink: 'roof' }, () => {
          m.quad([-x, y, z], [x, y, z], [u, h, v], [-u, h, v]);
          m.quad([x, y, z], [x, y, -z], [u, h, -v], [u, h, v]);
        });
      });
    }
  }
  m.block(copper, [0, 0.77, 0], [w - 1, 0.07, 0.25]);
}
function cupola(m: Model) {
  const contour: XY[] = [
    [0.95, 0],
    [1.08, 0.25],
    [1.1, 0.52],
    [1, 0.93],
    [0.77, 1.32],
    [0.36, 1.65],
    [0.14, 1.79],
  ];
  m.disc(ivory, [0, -0.09, 0], 1.09, 0.15, false);
  m.with({ color: rust, ink: 'dome' }, () => m.lathe(contour, { segments: 16, smooth: false, capTop: true }));
  for (let i = 0; i < 8; i++)
    m.at(pose(0, 0, 0, (i * Math.PI) / 4), () => {
      for (let j = 1; j < contour.length; j++) m.rod(copper, [...contour[j - 1], 0], [...contour[j], 0], 0.028);
    });
  m.disc(trim, [0, 1.72, 0], 0.19, 0.25, false);
  m.disc(rust, [0, 1.96, 0], 0.16, 0.13, false);
  m.disc('#dfaa54', [0, 2.08, 0], 0.04, 0.39, false);
}
function taj(m: Model) {
  for (const s of [-1, 1]) {
    m.at(pose(0, 0, s * 2.22, s > 0 ? 0 : Math.PI), () => gallery(m, 14, 0.73));
    m.at(pose(s * 5.11, 0, 0, (s * Math.PI) / 2), () => gallery(m, 6, 0.74));
  }
  m.block(ivory, [0, 0, 1.5], [2.05, 5.56, 2.08]);
  for (let i = 0; i < 4; i++)
    m.at(pose(0, 0, 1.5, (i * Math.PI) / 2), () => {
      for (const j of [-1, 0, 1]) m.at(pose(0.55 * j, 4.68, 1.05), () => niche(m, 0.18, 0.49));
    });
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1]) m.at(pose(0.51 * s, 1.26 + i * 1.08, 2.55), () => niche(m, 0.27, 0.57));
  m.at(pose(0, 0.05, 2.55), () => niche(m, 0.5, 0.61));
  for (const y of [1.22, 2.3, 3.38, 4.46]) {
    m.block(ochre, [0, y - 0.09, 2.59], [2.12, 0.085, 0.22]);
    m.block(ivory, [0, y, 2.64], [2.17, 0.08, 0.25]);
  }
  for (const x of [-0.96, 0.96]) m.block(stone, [x, 0, 2.6], [0.11, 5.54, 0.15]);
  m.block(stone, [0, 5.53, 1.5], [2.25, 0.15, 2.25]);
}
function palaceRoof(m: Model) {
  for (const x of [-1, 1]) {
    m.at(pose(0, 0, x * 1.45), () => mansard(m, 10.45));
    m.at(pose(x * 4.34, 0, 0, Math.PI / 2), () => mansard(m, 4.55));
    for (const z of [-1, 1])
      m.at(pose(x * 4.89, 0, z * 2.02), () => {
        m.disc(ivory, [0, -0.37, 0], 0.49, 1.04, false);
        m.disc(ochre, [0, 0.59, 0], 0.54, 0.12, false);
        m.at(pose(0, 0.72, 0, 0, 0.43), () => cupola(m));
      });
  }
}

function highRise(m: Model, floors: number, width: number, rounded: boolean) {
  const h = floors * 0.55,
    r = rounded ? 0.65 : 0.08;
  m.slab('#b8b1a2', [0, -1.38, 0], width, h + 1.38, 1.5, r);
  for (let i = 0; i < floors; i++) {
    m.slab('#5e686b', [0, 0.12 + i * 0.55, 0], width + 0.025, 0.32, 1.53, r);
    m.slab('#ddd3bf', [0, 0.44 + i * 0.55, 0], width + 0.1, 0.1, 1.61, r);
  }
  for (const s of [-1, 1]) {
    if (!rounded) for (let k = -2; k <= 2; k++) m.block('#cdc2ac', [k * width * 0.19, 0, s * 0.78], [0.065, h, 0.06]);
    if (!rounded) m.block('#d4cbbb', [(s * width) / 2, 0, 0], [0.08, h, 0.32]);
  }
  m.block('#c6bca8', [0, h, 0], [width * 0.87, 0.35, 1.28]);
  m.block('#e1d8c6', [0, h + 0.35, 0], [width * 0.56, 0.32, 0.89]);
  if (floors > 12) m.rod('#8c8577', [0, h + 0.67, 0], [0, h + 1.47, 0], 0.044);
}

const orientation = rotationY(-1.13);
const palaceScale = 0.865,
  gateScale = 1.17,
  palaceZ = -1.08;
const asphaltY = 0.068;
export const lapSeconds = 32;
// Both the tarmac and the cars sample the same closed, arc-length parametrized curve.
const street = new CatmullRomCurve3(
  [
    [0, 2.92],
    [3.9, 2.68],
    [5.36, 2.05],
    [6, 0.45],
    [6, -2.37],
    [5.35, -3.88],
    [3.9, -4.43],
    [0, -4.54],
    [-3.9, -4.43],
    [-5.35, -3.88],
    [-6, -2.37],
    [-6, 0.45],
    [-5.36, 2.05],
    [-3.9, 2.68],
  ].map(([x, z]) => new Vector3(x * 1.065, asphaltY, z * 1.085)),
  true,
);

function lane(u: number) {
  const p = street.getPointAt(u),
    d = street.getTangentAt(u);
  return {
    x: p.x,
    z: p.z,
    yaw: Math.atan2(-d.z, d.x),
    edge: (offset: number): Vec3 => [p.x - offset * d.z, asphaltY, p.z + offset * d.x],
  };
}
function promenade(m: Model) {
  m.slab(stone, [0, -1.45, -0.75], 18.14, 1.45, 10.56, 1.93, PATTERN.paving);
  m.slab('#c5ad8b', [0, -1.46, -4.1], 17.76, 1.42, 9.16, 2.56);
  m.slab('#dbc7a6', [0, -1.45, 6.96], 9.51, 1.47, 5.5, 0.42, PATTERN.stone);
  m.slab(stone, [0, 0.02, 6.96], 9.62, 0.12, 5.56, 0.45, PATTERN.paving);
  for (let i = 0; i < 5; i++) m.block(stone, [0, -0.11 - i * 0.24, 9.87 + i * 0.24], [3.94, 0.25, 0.27]);
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++) m.disc(ochre, [s * (2.32 + j * 0.56), 0.14, 9.54], 0.08, 0.28, false);
  const sections = 112;
  for (let i = 0; i < sections; i++) {
    const a = lane(i / sections),
      b = lane((i + 1) / sections);
    m.with({ color: '#474750', ink: 'road' }, () => m.quad(a.edge(0.76), b.edge(0.76), b.edge(-0.76), a.edge(-0.76)));
    for (const sign of [-1, 1]) {
      const p = a.edge(sign * 0.76),
        q = b.edge(sign * 0.76);
      const lo: Vec3 = [p[0], 0, p[2]],
        hi: Vec3 = [q[0], 0, q[2]];
      m.with({ color: stone, ink: 'kerb' }, () => (sign > 0 ? m.quad(lo, hi, q, p) : m.quad(hi, lo, p, q)));
    }
    if (i % 3 === 0)
      m.at(pose(a.x, asphaltY + 0.003, a.z, a.yaw), () => m.block(ivory, [0, 0, 0.64], [0.38, 0.012, 0.043]));
  }
}
function hoarding(m: Model, side: number) {
  const frame = '#292935';
  for (const x of [-1.05, 1.05]) {
    m.block(windowBlue, [x, 0, 0], [0.14, 1.36, 0.16]);
    m.block(ochre, [x, 0, 0], [0.39, 0.16, 0.4]);
    m.rod(frame, [x, 0.55, 0], [x, 1.43, -0.36], 0.055);
  }
  m.block(frame, [0, 1.12, 0], [4.16, 2.43, 0.22]);
  m.block(ivory, [0, 1.21, 0.12], [3.98, 2.25, 0.045]);
  m.screen(side < 0 ? panel.manthan : panel.tiger, [0, 1.26, 0.16], 3.87, 2.15);
  m.block(frame, [0, 1.03, 0], [4.27, 0.11, 0.47]);
  for (const x of [-1.05, 1.05]) m.block(frame, [x, 1.12, -0.22], [0.11, 2.38, 0.24]);
}
function cab(m: Model, wheels: Model) {
  const black = '#22212a',
    yellow = '#ffc126';
  m.slab(black, [0, 0.13, 0], 1.61, 0.36, 0.72, 0.12);
  m.slab(yellow, [-0.06, 0.49, 0], 1.03, 0.36, 0.67, 0.12);
  m.slab(yellow, [-0.06, 0.85, 0], 0.96, 0.055, 0.68, 0.1);
  m.block(black, [0, 0.9, 0], [0.2, 0.09, 0.23]);
  for (const s of [-1, 1]) {
    m.block('#64828b', [s * 0.515 - 0.06, 0.53, 0], [0.024, 0.25, 0.49]);
    m.block(ivory, [s * 0.81, 0.19, 0], [0.045, 0.06, 0.61]);
    m.block('#ffefad', [0.8, 0.32, s * 0.23], [0.045, 0.1, 0.11]);
    for (const j of [-1, 1]) {
      m.block('#516978', [j * 0.224 - 0.06, 0.54, s * 0.335], [0.37, 0.23, 0.018]);
      wheels.disc('#151520', [j * 0.5, 0.165, s * 0.35 - 0.052], 0.165, 0.104);
      wheels.disc('#c0b6a5', [j * 0.5, 0.165, s * 0.35 - 0.06], 0.079, 0.12);
    }
  }
}

export const mumbai: Builder = (part, move) => {
  // Local +Z faces the harbour. All pivots stay in the chapter's coordinate system.
  function place(
    beat: number,
    x: number,
    y: number,
    z: number,
    draw: (m: Model) => void,
    yaw = 0,
    scale = 1,
    pivot = y,
  ) {
    const m = part(beat, pivot);
    m.at(orientation, () => m.at(pose(x, y, z, yaw, scale), () => draw(m)));
  }
  place(1.85, 0, 0, 0, promenade, 0, 1, -1.45);
  const skyline = [
    [-7.52, -2.67, 1.46, 10],
    [-5.04, -6.4, 2.26, 14],
    [-2.45, -6.56, 1.67, 10],
    [0, -6.83, 1.77, 9],
    [2.26, -6.61, 1.58, 11],
    [4.53, -6.25, 1.98, 9],
    [7.04, -4.64, 1.47, 11],
    [7.61, -1.81, 1.28, 6],
  ];
  skyline.forEach(([x, z, w, n], i) =>
    place(2.1 + i * 0.22, x * 1.105, 0, z * 1.14, (m) => highRise(m, n, w, i % 3 === 0), -x * 0.09, 1, -1.38),
  );
  place(2.75, 0, 0, palaceZ, taj, 0, palaceScale);
  place(4.2, 0, 4.62 * palaceScale, palaceZ, palaceRoof, 0, palaceScale);
  place(4.96, 0, 5.68 * palaceScale, palaceZ + 1.5 * palaceScale, cupola, 0, palaceScale);
  place(5.5, 0, 0.14, 7.38, gateway, 0.1, gateScale);
  for (const s of [-1, 1]) {
    place(6.2 + s * 0.18, 7.38 * s, 0, 3.05, (m) => hoarding(m, s), 0.27 - s * 0.17);
    place(6.7 + s * 0.14, 7.91 * s, 0, -0.12, (m) => m.plant('palm', 0, 0, 0, 2.38), s);
    place(7.1 + s * 0.14, 4.39 * s, 0.14, 4.95, (m) => m.plant('palm', 0, 0, 0, 1.52), s * 1.7);
  }
  for (const [index, phase] of [0.127, 0.49, 0.835].entries()) {
    part(6.48 + index * 0.3, asphaltY);
    const body = new Model(),
      wheels = new Model();
    cab(body, wheels);
    // Keep the axles on the asphalt as the sprung body settles over them.
    function drive(t: number, bob = 0) {
      const { x, z, yaw } = lane((t / lapSeconds + phase) % 1);
      return compose(orientation, pose(x, asphaltY + bob, z, yaw));
    }
    move(wheels, (t) => drive(t));
    move(body, (t) => drive(t, 0.015 * Math.sin(2 * Math.PI * ((t * 34) / lapSeconds + phase))));
  }
};
