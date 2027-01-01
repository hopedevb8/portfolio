import * as THREE from 'three';
import { Builder } from './builder';
import {
  BRIDGE,
  CAFE,
  DECK,
  DOCK,
  FILLERS,
  LOTS,
  MILESTONES,
  PITCH,
  POST,
  RAIL_Z,
  RAMPS,
  SOUTH_ROAD,
  STREET_A,
  STREET_B,
  WATER_Y,
  bridgeHeight,
  landHeight,
  riverZ,
} from './layout';
import { STONES, table } from './loose';
import { createFlowers, createFoliage, palm, rocks, tree } from './nature';
import { due, rest } from './pace';
import { RACE_START } from './games';
import { createRegions } from './regions';
import { createGuards, createJunks, createVietnam } from './vietnam';
import { REVEAL_CUT, REVEAL_FRAG, REVEAL_VERT, reveal } from './reveal';
import { clamp, makeRng } from './util';

const WALLS = ['#f4b93f', '#7fcdb8', '#ee8263', '#86bfe0', '#f7ead0', '#f0a9a4', '#b9d777'];
const SHUTTERS = ['#1f7a68', '#2c5f8a', '#a8442c', '#1f7a68', '#7a5230'];
const SIGN_COLORS = [
  { bg: '#cf3a24', fg: '#fff6df' },
  { bg: '#146052', fg: '#ffe08a' },
  { bg: '#16203a', fg: '#fbbc2a' },
  { bg: '#fbbc2a', fg: '#16203a' },
  { bg: '#17509e', fg: '#ffffff' },
  { bg: '#ffffff', fg: '#cf3a24' },
];
const TILE = '#c9563a';
const TILE_DARK = '#a8432c';
const WOOD = '#9a6a3c';
const WARM = '#ffd27a';

/** What the town is built of, by the colour it is painted. */
const SKIN = {
  ...Object.fromEntries([...WALLS, '#fff3dc', '#fff7e6', '#f1dfc0'].map(hex => [hex, 'paint'])),
  ...Object.fromEntries([WOOD, '#7a5230', '#b48a5c', '#7c5a3c'].map(hex => [hex, 'wood'])),
  '#a99b86': 'block',
};

/** Stepped clay-tile roof, ridge running left to right. `y` is the eave. */
export const tiledRoof = (b, w, d, h, y, z, hex = TILE, dark = TILE_DARK) => {
  const rows = 6;
  const run = d / 2 / rows;
  const pitch = Math.atan2(h, d / 2);
  for (let i = 0; i < rows; i++) {
    [1, -1].forEach(side => {
      b.box(
        i % 2 ? hex : dark,
        w,
        0.13,
        run * 1.45,
        0,
        y + (h * (i + 0.5)) / rows,
        z + side * (d / 2 - run * (i + 0.5)),
        { rx: side * pitch, ao: 1, surf: 'tile' },
      );
    });
  }
  b.box(dark, w + 0.16, 0.22, 0.34, 0, y + h - 0.02, z, { ao: 1 });
  const gable = [
    [-d / 2 + 0.25, 0],
    [d / 2 - 0.25, 0],
    [0, h - 0.1],
  ];
  [1, -1].forEach(side =>
    b.extrude('#f1dfc0', gable, 0.12, side * (w / 2 - 0.22), y, z, {
      ry: Math.PI / 2,
      ao: 1,
      surf: 'plaster',
    }),
  );
};

export const awning = (b, w, y, colors) => {
  const n = Math.round(w / 0.62);
  for (let i = 0; i < n; i++) {
    b.box(colors[i % 2], w / n + 0.01, 0.07, 1.75, (i + 0.5) * (w / n) - w / 2, y, 0.86, {
      rx: 0.3,
      ao: 1,
    });
    b.box(colors[i % 2], w / n + 0.01, 0.24, 0.05, (i + 0.5) * (w / n) - w / 2, y - 0.48, 1.7, {
      ao: 1,
    });
  }
};

export const windowUnit = (b, x, y, w, h, shutter) => {
  b.box('#fff7e6', w + 0.2, h + 0.2, 0.1, x, y - 0.1, 0.02, { ao: 1 });
  b.box(WARM, w, h, 0.1, x, y, 0.05, { glow: true, ao: 1 });
  b.box('#fff7e6', 0.07, h, 0.05, x, y, 0.1, { ao: 1 });
  b.box('#fff7e6', w, 0.07, 0.05, x, y + h * 0.55, 0.1, { ao: 1 });
  [1, -1].forEach(s => {
    b.box(shutter, w * 0.5, h, 0.08, x + s * (w * 0.78), y, 0.14, { ao: 1 });
    for (let k = 1; k < 5; k++) {
      b.box('#ffffff', w * 0.4, 0.025, 0.02, x + s * (w * 0.78), y + (h * k) / 5, 0.19, { ao: 1 });
    }
  });
};

export const pot = (b, x, y, z, hex = '#4f9a3c') => {
  b.cyl('#c0603c', 0.2, 0.14, 0.3, x, y, z, { seg: 10 });
  b.ball(hex, 0.3, x, y + 0.48, z, { seg: 8, rings: 6 });
};

const bougainvillea = (b, x, y, z, rng) => {
  for (let i = 0; i < 9; i++) {
    b.ball(
      i % 3 ? '#e2438a' : '#f06fa8',
      0.2 + rng() * 0.16,
      x + (rng() - 0.5) * 1.7,
      y - rng() * 0.75,
      z + (rng() - 0.5) * 0.4,
      { seg: 7, rings: 5, ao: 1 },
    );
  }
};

/** What sits on the roof tells you what the project was about. */
const ICONS = [
  [/bean|coffee|cup/i, 'cup'],
  [/evisu|jean|denim/i, 'jeans'],
  [/bee/i, 'bee'],
  [/proxy/i, 'globe'],
  [/trust|safety/i, 'shield'],
  [/content|blog|hub/i, 'paper'],
  [/campus|school/i, 'cap'],
  [/bear/i, 'bear'],
  [/mother|baby/i, 'bottle'],
  [/home|app/i, 'phone'],
  [/moca|verse/i, 'gem'],
];
const roofIcon = (b, title) => {
  const kind = (ICONS.find(([test]) => test.test(title)) || [])[1];
  const front = { rx: Math.PI / 2, ao: 1 };
  switch (kind) {
    case 'cup':
      b.cyl('#ffffff', 0.95, 0.68, 1.5, 0, 0.2, 0, { ao: 0.9 });
      b.cyl('#5a3320', 0.86, 0.86, 0.06, 0, 1.66, 0, { ao: 1 });
      b.torus('#ffffff', 0.42, 0.12, 1.05, 0.95, 0);
      b.cyl('#ffffff', 1.25, 1.05, 0.14, 0, 0.04, 0);
      break;
    case 'jeans':
      b.box('#2f5597', 1.35, 0.55, 0.62, 0, 1.75, 0, { round: 0.1, ao: 1 });
      [1, -1].forEach(s => b.box('#3763ab', 0.6, 1.75, 0.6, s * 0.37, 0.06, 0, { round: 0.1 }));
      b.box('#c98a3a', 1.4, 0.13, 0.66, 0, 2.14, 0, { ao: 1 });
      b.box('#2a4b86', 0.4, 0.4, 0.05, 0.36, 1.62, 0.31, { ao: 1 });
      break;
    case 'bee':
      b.ball('#fbbc2a', 0.82, 0, 1.1, 0, { s: [1.3, 1, 1] });
      [-0.35, 0.15, 0.6].forEach(x =>
        b.torus('#16203a', 0.74 - Math.abs(x) * 0.2, 0.1, x, 1.1, 0, { ry: Math.PI / 2 }),
      );
      b.ball('#16203a', 0.42, -1.05, 1.2, 0);
      [1, -1].forEach(s => {
        b.ball('#eefbff', 0.55, 0.1, 1.98, s * 0.45, { s: [0.6, 1, 0.25], rx: s * 0.5 });
        b.ball('#ffffff', 0.11, -1.36, 1.28, s * 0.2);
      });
      break;
    case 'globe':
      b.ball('#2f8fe0', 0.95, 0, 1.2, 0, { seg: 20, rings: 14 });
      b.torus('#ffffff', 0.97, 0.05, 0, 1.2, 0);
      b.torus('#ffffff', 0.97, 0.05, 0, 1.2, 0, { ry: Math.PI / 2 });
      b.torus('#ffffff', 0.97, 0.05, 0, 1.2, 0, { rx: Math.PI / 2 });
      b.torus('#fbbc2a', 1.35, 0.06, 0, 1.2, 0, { rx: 1.2, ry: 0.3 });
      b.cyl('#16203a', 0.3, 0.5, 0.3);
      break;
    case 'shield': {
      const s = new THREE.Shape();
      s.moveTo(0, 2.3);
      s.bezierCurveTo(0.4, 2, 0.75, 1.9, 1, 1.9);
      s.bezierCurveTo(1.05, 0.9, 0.7, 0.4, 0, 0);
      s.bezierCurveTo(-0.7, 0.4, -1.05, 0.9, -1, 1.9);
      s.bezierCurveTo(-0.75, 1.9, -0.4, 2, 0, 2.3);
      b.extrude('#e0457b', s, 0.4, 0, 0.1, 0, { bevel: 0.06, ao: 1 });
      b.tube(
        '#ffffff',
        [
          [-0.45, 1.2, 0.32],
          [-0.1, 0.85, 0.32],
          [0.5, 1.65, 0.32],
        ],
        0.1,
      );
      break;
    }
    case 'paper':
      b.box('#ffffff', 1.7, 2.1, 0.2, 0, 0.1, 0, { round: 0.05, ao: 1 });
      b.box('#e0457b', 1.35, 0.7, 0.06, 0, 1.3, 0.1, { ao: 1 });
      [1.0, 0.75, 0.5].forEach((y, i) =>
        b.box('#8a93a6', i === 2 ? 0.9 : 1.35, 0.1, 0.05, i === 2 ? -0.22 : 0, y, 0.1, { ao: 1 }),
      );
      break;
    case 'cap':
      b.cyl('#16203a', 0.72, 0.72, 0.6, 0, 0.6, 0, { ao: 1 });
      b.box('#1f2d52', 2, 0.14, 2, 0, 1.2, 0, { ry: Math.PI / 4, ao: 1 });
      b.tube(
        '#fbbc2a',
        [
          [0, 1.38, 0],
          [0.9, 1.36, 0.5],
          [1.05, 0.7, 0.62],
        ],
        0.05,
      );
      b.cyl('#fbbc2a', 0.05, 0.14, 0.4, 1.05, 0.35, 0.62);
      break;
    case 'bear':
      b.ball('#a5703f', 0.95, 0, 1.05, 0, { seg: 18 });
      [1, -1].forEach(s => {
        b.ball('#a5703f', 0.34, s * 0.7, 1.8, 0);
        b.ball('#e0b183', 0.2, s * 0.7, 1.8, 0.2);
        b.ball('#16203a', 0.1, s * 0.33, 1.25, 0.86);
      });
      b.ball('#e0b183', 0.4, 0, 0.85, 0.72, { s: [1, 0.8, 0.8] });
      b.ball('#16203a', 0.13, 0, 0.98, 1.03);
      break;
    case 'bottle':
      b.cyl('#eaf7ff', 0.62, 0.62, 1.35, 0, 0.05, 0, { ao: 1 });
      b.cyl('#ffffff', 0.64, 0.64, 0.7, 0, 0.05, 0, { ao: 1 });
      b.cyl('#ff8fa8', 0.68, 0.68, 0.3, 0, 1.4, 0, { ao: 1 });
      b.cyl('#ffd9b8', 0.12, 0.36, 0.42, 0, 1.7, 0, { ao: 1 });
      b.ball('#ffd9b8', 0.15, 0, 2.14, 0);
      break;
    case 'phone':
      b.box('#16203a', 1.2, 2.2, 0.24, 0, 0.05, 0, { round: 0.1, ao: 1 });
      b.box('#7fe3d8', 1.02, 1.86, 0.05, 0, 0.22, 0.11, { glow: true, ao: 1 });
      [
        [-0.28, 1.5],
        [0.28, 1.5],
        [-0.28, 0.95],
        [0.28, 0.95],
      ].forEach(([x, y], i) =>
        b.box(['#cf3a24', '#fbbc2a', '#ffffff', '#146052'][i], 0.36, 0.36, 0.04, x, y, 0.15, {
          ao: 1,
        }),
      );
      break;
    case 'gem':
      b.add(new THREE.OctahedronGeometry(1.05, 0), '#b06be8', 0, 1.2, 0, {
        flat: true,
        s: [1, 1.1, 1],
        ao: 0.75,
      });
      b.torus('#fbbc2a', 1.3, 0.06, 0, 1.2, 0, { ...front, rx: 1.35 });
      break;
    default:
      b.box('#dba968', 1.7, 1.3, 1.3, 0, 0.05, 0, { round: 0.05, ao: 1 });
      b.box('#f1dcae', 0.3, 1.32, 1.32, 0, 0.045, 0, { ao: 1 });
  }
};

/** A Vietnamese tube house. Local origin is the middle of the shopfront, facing +z. */
const tubeHouse = (b, { w, d, floors, wall, shutter, rng, shop, title }) => {
  const G = 3.2;
  const F = 2.9;
  const top = G + (floors - 1) * F;
  b.box(wall, w, top, d, 0, 0, -d / 2, { ao: 0.84 });
  b.box('#fff3dc', w + 0.16, 0.16, d + 0.16, 0, G - 0.08, -d / 2, { ao: 1 });
  b.box('#a99b86', w + 0.06, 0.34, d + 0.06, 0, 0, -d / 2, { ao: 1 });

  if (shop) {
    b.box(WARM, w * 0.8, 2.35, 0.1, 0, 0.2, 0.03, { glow: true, ao: 1 });
    [1, -1].forEach(s => b.box('#fff3dc', 0.28, 2.6, 0.24, s * w * 0.43, 0, 0.08));
    for (let i = 0; i < 4; i++) {
      b.box('#9fb2bd', w * 0.8, 0.13, 0.1, 0, 2.1 + i * 0.16, 0.1, { ao: 1 });
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * w * 0.19;
      b.box(
        ['#e6bb80', '#cf9852', '#7fcdb8', '#ee8263'][Math.floor(rng() * 4)],
        w * 0.15,
        0.4 + rng() * 0.5,
        0.5,
        x,
        0.1,
        0.42,
        { ao: 0.9 },
      );
    }
    awning(b, w * 0.94, 2.92, [shutter, '#fff7e6']);
  } else {
    b.box('#7a5230', 1.15, 2.2, 0.1, -w * 0.18, 0.1, 0.05);
    b.box('#ffffff', 0.05, 2.1, 0.04, -w * 0.18, 0.15, 0.12);
    windowUnit(b, w * 0.24, 1.1, 0.7, 1, shutter);
    b.box(TILE, w * 0.96, 0.12, 1, 0, 2.7, 0.45, { rx: 0.28, ao: 1 });
  }

  for (let f = 1; f < floors; f++) {
    const y = G + (f - 1) * F;
    const lift = shop && f === 1 ? 1.28 : 0.75;
    const n = w > 6 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      windowUnit(b, n === 1 ? 0 : (i - 0.5) * w * 0.5, y + lift, 0.95, 1.25, shutter);
    }
    if (!(shop && f === 1)) {
      b.box('#fff3dc', w * 0.9, 0.14, 1, 0, y, 0.5, { ao: 1 });
      const bars = Math.round(w * 2);
      for (let i = 0; i <= bars; i++) {
        b.box('#3c4a5c', 0.045, 0.72, 0.045, (i / bars - 0.5) * w * 0.88, y + 0.12, 0.95, {
          ao: 1,
        });
      }
      b.box('#3c4a5c', w * 0.9, 0.07, 0.07, 0, y + 0.82, 0.95, { ao: 1 });
      if (rng() > 0.45) {
        bougainvillea(b, (rng() - 0.5) * w * 0.4, y + 0.95, 1, rng);
      } else {
        pot(b, w * 0.34, y + 0.14, 0.62);
        pot(b, -w * 0.3, y + 0.14, 0.62, '#78b843');
      }
    }
  }

  if (shop) {
    // Flat roof with a parapet, a steel water tank and the project's landmark
    [
      [0, 0, w, 0.18],
      [0, -d, w, 0.18],
    ].forEach(([x, z, lw, ld]) =>
      b.box('#fff3dc', lw, 0.5, ld, x, top, z ? z + 0.09 : -0.09, { ao: 1 }),
    );
    [1, -1].forEach(s =>
      b.box('#fff3dc', 0.18, 0.5, d, s * (w / 2 - 0.09), top, -d / 2, { ao: 1 }),
    );
    const tx = w * 0.27;
    [
      [-0.5, 0],
      [0.5, 0],
    ].forEach(([x]) => b.box('#5f6b7d', 0.12, 0.75, 1, tx + x, top, -d * 0.62));
    b.cyl('#d4dce2', 0.62, 0.62, 1.7, tx, top + 1.3, -d * 0.62, { rz: Math.PI / 2, ao: 1 });
    b.cyl('#eef3f6', 0.64, 0.64, 0.1, tx, top + 1.3, -d * 0.62, { rz: Math.PI / 2, ao: 1 });
    b.box('#e6d8bd', 2.6, 0.5, 2.2, -w * 0.16, top, -1.9, { ao: 1 });
    b.at(-w * 0.16, top + 0.5, -1.9, 0.18, () => roofIcon(b, title), 1.12);
  } else {
    tiledRoof(b, w + 0.5, d + 0.7, 1.7, top, -d / 2);
  }
  b.box('#eef1f3', 0.8, 0.5, 0.36, w * 0.3, G + 0.45, 0.2, { round: 0.04, ao: 1 });
  return top;
};

export const lampPost = (props, lamps, x, z, dir = 1) => {
  const light = [x, z + dir * 0.95, 3.6];
  lamps.push(light);
  props.push({ kind: 'lamp', x, z, ry: dir > 0 ? 0 : Math.PI, light, bulb: [0, 3.68, 0.95] });
};

const buildGate = (b, signs, colliders, name, role) => {
  const z = 26.5;
  [1, -1].forEach(s => {
    b.box('#e9c46a', 1.3, 5, 1.3, s * 3.9, 0, z);
    b.box('#cf3a24', 1.5, 0.3, 1.5, s * 3.9, 0, z, { ao: 1 });
    b.box('#cf3a24', 1.5, 0.22, 1.5, s * 3.9, 4.9, z, { ao: 1 });
    b.box('#fff3dc', 0.7, 3.4, 0.06, s * 3.9, 0.9, z + 0.66, { ao: 1 });
    colliders.push({ x: s * 3.9, z, hx: 0.7, hz: 0.7 });
    b.ball('#ff7043', 0.36, s * 2.75, 4.25, z + 0.2, { glow: true, s: [1, 1.15, 1] });
    b.cyl('#fbbc2a', 0.03, 0.03, 0.4, s * 2.75, 4.55, z + 0.2);
  });
  b.box('#e9c46a', 9.4, 2.3, 0.9, 0, 5.1, z, { ao: 1 });
  b.at(0, 0, z, 0, () => {
    tiledRoof(b, 10.8, 2, 0.9, 7.4, 0);
    tiledRoof(b, 5.4, 1.6, 0.8, 8.7, 0);
    b.box('#e9c46a', 4.4, 0.7, 0.9, 0, 8.3, 0, { ao: 1 });
    [1, -1].forEach(s =>
      b.tube(
        '#fbbc2a',
        [
          [s * 5.2, 8.35, 0],
          [s * 5.9, 8.5, 0],
          [s * 6.2, 9.1, 0],
        ],
        0.1,
      ),
    );
  });
  b.box('#8f2415', 8.9, 2.2, 0.14, 0, 5.12, z + 1.0, { rx: -0.34, ao: 1 });
  signs.add({
    text: name,
    sub: role,
    w: 8.6,
    h: 1.95,
    bg: '#cf3a24',
    fg: '#ffe08a',
    border: '#ffe08a',
    position: [0, 6.2, z + 1.12],
    rx: -0.34,
  });
};

const buildBridge = (b, colliders) => {
  const { half, width, z } = BRIDGE;
  const n = 26;
  for (let i = 0; i < n; i++) {
    const at = z - half + ((i + 0.5) / n) * half * 2;
    const slope = Math.atan2(bridgeHeight(0, at + 0.2) - bridgeHeight(0, at - 0.2), 0.4) || 0;
    b.box(
      i % 2 ? '#c58f58' : '#b47e49',
      width,
      0.18,
      (half * 2) / n - 0.05,
      0,
      bridgeHeight(0, at) - 0.09,
      at,
      { rx: -slope + 0.0001, ao: 1 },
    );
  }
  [1, -1].forEach(s => {
    const x = s * (width / 2 - 0.05);
    const rail = Array.from({ length: 9 }, (_, i) => {
      const at = z - half + 0.05 + (i / 8) * (half * 2 - 0.1);
      const y = Math.max(0, bridgeHeight(0, at));
      b.box('#cf3a24', 0.2, 1.15, 0.2, x, y, at, { ao: 1 });
      b.ball('#fbbc2a', 0.13, x, y + 1.2, at, { seg: 8, rings: 6 });
      return [x, y + 0.9, at];
    });
    b.tube('#cf3a24', rail, 0.07, { seg: 30 });
    b.tube(
      '#cf3a24',
      rail.map(([px, y, pz]) => [px, y - 0.45, pz]),
      0.05,
      { seg: 30 },
    );
    colliders.push({ x: x + s * 0.15, z, hx: 0.12, hz: half });
    [z - 4, z + 4].forEach(at => b.cyl('#8f6236', 0.22, 0.26, 4, x * 0.8, -2.6, at));
  });
};

const buildRamps = b =>
  RAMPS.forEach(r => {
    const n = 9;
    const base = landHeight(r.x, r.z);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const y = r.rise * Math.pow(u, 1.4);
      const slope = Math.atan((r.rise * 1.4 * Math.pow(u, 0.4)) / r.len);
      const at = r.z + (u - 0.5) * r.len * r.dir;
      b.box(
        i % 2 ? '#fbbc2a' : '#16203a',
        r.width,
        0.12,
        r.len / n + 0.03,
        r.x,
        base + y - 0.06,
        at,
        {
          rx: -r.dir * slope,
          ao: 1,
        },
      );
      [1, -1].forEach(s =>
        b.box(WOOD, 0.14, Math.max(0.05, y), 0.14, r.x + s * (r.width / 2 - 0.12), base, at),
      );
    }
  });

const buildMilestones = (signs, colliders, props, jobs) =>
  jobs.slice(0, MILESTONES.length).forEach(({ start, company }, i) => {
    const { x, z } = MILESTONES[i];
    const group = new THREE.Group();
    props.push({
      kind: `milestone${i}`,
      x,
      z,
      group,
      def: {
        mass: 9,
        y: 1.3,
        parts: [
          [1.65, 0.12, 0.7, 0, 0.12, 0],
          [1.35, 1.05, 0.45, 0, 1.25, 0],
          [0.95, 0.5, 0.45, 0, 2.8, 0],
        ],
        build: b => {
          const s = new THREE.Shape();
          s.moveTo(-1.35, 0);
          s.lineTo(1.35, 0);
          s.lineTo(1.35, 2.1);
          s.absarc(0, 2.1, 1.35, 0, Math.PI, false);
          s.lineTo(-1.35, 0);
          b.extrude('#ffffff', s, 0.9, 0, 0, 0, { ao: 0.84 });
          const cap = new THREE.Shape();
          cap.moveTo(-1.4, 2.05);
          cap.lineTo(1.4, 2.05);
          cap.absarc(0, 2.1, 1.4, 0, Math.PI, false);
          b.extrude('#cf3a24', cap, 0.96, 0, 0, 0, { ao: 1 });
          b.box('#c9bda6', 3.3, 0.24, 1.5, 0, 0, 0, { ao: 1 });
        },
      },
    });
    signs.add({
      text: 'KM',
      res: 2,
      w: 1.5,
      h: 0.8,
      fg: '#ffffff',
      position: [0, 2.62, 0.5],
      parent: group,
    });
    signs.add({
      text: start,
      sub: company,
      res: 2,
      w: 2.4,
      h: 1.7,
      fg: '#16203a',
      position: [0, 1.17, 0.47],
      parent: group,
    });
    colliders.push({ x, z, hx: 1.6, hz: 0.7, loose: true });
  });

const buildCafe = (b, signs, colliders, clusters, props, lamps) => {
  const { x, z } = CAFE;
  // Banyan
  b.cyl('#8a6a4c', 0.55, 1, 4.2, x - 2.5, 0, z - 3.4);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    b.tube(
      '#7c5d42',
      [
        [x - 2.5 + Math.cos(a) * 1.5, -0.1, z - 3.4 + Math.sin(a) * 1.5],
        [x - 2.5 + Math.cos(a) * 0.8, 1, z - 3.4 + Math.sin(a) * 0.8],
        [x - 2.5 + Math.cos(a) * 0.4, 3.4, z - 3.4 + Math.sin(a) * 0.4],
      ],
      0.16,
    );
    b.tube(
      '#8a6a4c',
      [
        [x - 2.5, 3.6, z - 3.4],
        [x - 2.5 + Math.cos(a) * 1.8, 5, z - 3.4 + Math.sin(a) * 1.8],
      ],
      0.2,
    );
    clusters.push({
      x: x - 2.5 + Math.cos(a) * 2.4,
      y: 5.4 + (i % 3) * 0.5,
      z: z - 3.4 + Math.sin(a) * 2.2,
      r: 1.75,
      hex: '#4f9440',
    });
  }
  clusters.push({ x: x - 2.5, y: 6.9, z: z - 3.4, r: 2.3, hex: '#69ab49' });
  colliders.push({ x: x - 2.5, z: z - 3.4, r: 1.2, sway: 5 });

  const cart = new THREE.Group();
  props.push({
    kind: 'cart',
    x: x + 2.6,
    z: z - 2.4,
    group: cart,
    def: {
      mass: 7,
      y: 0.8,
      parts: [
        [1.6, 0.75, 0.68, 0, 0.8, 0],
        [1.55, 0.8, 0.08, 0, 2.3, -0.5],
        [1.75, 0.15, 0.85, 0, 3.1, 0.1],
      ],
      build: b2 => {
        b2.box('#146052', 3.2, 1.15, 1.3, 0, 0.3, 0, { round: 0.05 });
        b2.box('#f1dfc0', 3.4, 0.12, 1.5, 0, 1.45, 0, { ao: 1 });
        [1, -1].forEach(s => {
          b2.box(WOOD, 0.1, 1.6, 0.1, s * 1.5, 1.5, -0.5);
          b2.box(WOOD, 0.1, 1.6, 0.1, s * 1.5, 1.5, 0.5);
          b2.torus('#16203a', 0.3, 0.07, s * 1.05, 0.34, 0.72);
        });
        b2.at(0, 0, -0.75, 0, () => awning(b2, 3.6, 3.3, ['#cf3a24', '#fff7e6']));
        ['#5a3320', '#ffffff', '#cf3a24', '#9fd3e0'].forEach((hex, i) =>
          b2.cyl(hex, 0.13, 0.11, 0.34, -1.1 + i * 0.42, 1.57, 0.2),
        );
        b2.cyl('#c3ccd5', 0.24, 0.28, 0.5, 0.95, 1.57, 0);
      },
    },
  });
  signs.add({
    text: 'CÀ PHÊ',
    res: 2,
    w: 3,
    h: 0.72,
    bg: '#fbbc2a',
    fg: '#16203a',
    position: [0, 0.92, 0.68],
    parent: cart,
  });
  colliders.push({ x: x + 2.6, z: z - 2.4, hx: 1.75, hz: 0.8, loose: true });

  [
    [-0.6, 0.6],
    [3.4, 1.9],
  ].forEach(([dx, dz], t) => {
    props.push({ kind: 'cafe-table', def: table('#2b5fa8', true), x: x + dx, z: z + dz });
    colliders.push({ x: x + dx, z: z + dz, r: 0.4, loose: true });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.5 + t;
      props.push({
        kind: 'stool',
        x: x + dx + Math.cos(a) * 1.25,
        z: z + dz + Math.sin(a) * 1.25,
        ry: a,
        color: ['#e2452f', '#2f73d0', '#e2452f', '#2aa07f'][i],
      });
    }
  });
  lampPost(props, lamps, x - 5.2, z + 3.2, 1);
};

const buildPost = (b, signs, colliders, props) => {
  const { x, z } = POST;
  b.at(x, 0, z - 0.6, 0, () => {
    b.box('#f2c14e', 14, 4.4, 5.6, 0, 0, -2.8, { ao: 0.86 });
    b.box('#fff3dc', 14.3, 0.3, 5.9, 0, 4.3, -2.8, { ao: 1 });
    b.box('#f2c14e', 5, 6.2, 5.9, 0, 0, -2.75, { ao: 0.86 });
    b.box('#fff3dc', 5.4, 0.28, 6.2, 0, 6.1, -2.75, { ao: 1 });
    b.at(0, 0, -2.8, 0, () => {
      tiledRoof(b, 5.8, 6.4, 1.5, 6.3, 0, '#2f8f7c', '#277a69');
      [1, -1].forEach(s => b.at(s * 4.75, 0, 0, 0, () => tiledRoof(b, 4.9, 6.2, 1.4, 4.5, 0)));
    });
    const arch = new THREE.Shape();
    arch.moveTo(-1.1, 0);
    arch.lineTo(1.1, 0);
    arch.lineTo(1.1, 1.8);
    arch.absarc(0, 1.8, 1.1, 0, Math.PI, false);
    b.extrude('#fff3dc', arch, 0.2, 0, 0, 0.25, { s: [1.18, 1.1, 1], ao: 1 });
    b.extrude(WARM, arch, 0.2, 0, 0, 0.3, { glow: true, ao: 1 });
    b.cyl('#ffffff', 0.55, 0.55, 0.14, 0, 5.55, 0.26, { rx: Math.PI / 2, ao: 1 });
    b.torus('#146052', 0.55, 0.07, 0, 5.55, 0.32);
    b.box('#16203a', 0.05, 0.36, 0.05, 0, 5.55, 0.36, { ao: 1 });
    b.box('#16203a', 0.28, 0.05, 0.05, 0.12, 5.53, 0.36, { ao: 1 });
    [-5.6, -3.7, 3.7, 5.6].forEach(wx =>
      b.at(wx, 0, 0, 0, () => windowUnit(b, 0, 1.3, 0.8, 1.8, '#146052')),
    );
    b.box('#d9c9a8', 4.2, 0.2, 1.4, 0, 0, 0.7, { ao: 1 });
  });
  signs.add({
    text: 'BƯU ĐIỆN',
    sub: 'Post office',
    w: 4.6,
    h: 1.25,
    bg: '#17509e',
    fg: '#ffffff',
    border: '#ffffff',
    position: [x, 4.2, z - 0.2],
  });
  colliders.push({ x, z: z - 3.4, hx: 7.1, hz: 3 });
  props.push({ kind: 'mailbox', x: x + 3.6, z: z + 1.3 });
  colliders.push({ x: x + 3.6, z: z + 1.3, r: 0.45, loose: true });
};

const buildDock = (b, signs, colliders, props, lamps) => {
  const { x, w, from, to, y } = DECK;
  const n = 18;
  for (let i = 0; i < n; i++) {
    b.box(
      i % 2 ? '#b98650' : '#a97643',
      w,
      0.14,
      (to - from) / n - 0.05,
      x,
      y - 0.14,
      from + ((i + 0.5) / n) * (to - from),
      { ao: 1 },
    );
  }
  [1, -1].forEach(s =>
    [from + 0.3, from + 3.2, from + 6.1].forEach(z => {
      b.cyl('#7c5632', 0.16, 0.18, 4, x + s * (w / 2), -2.7, z);
      b.torus('#e8d9b5', 0.19, 0.05, x + s * (w / 2), 0.95, z, { rx: Math.PI / 2 });
    }),
  );
  // Sign board over the entrance to the dock
  [1, -1].forEach(s => b.box(WOOD, 0.2, 3.7, 0.2, x + s * 2.75, 0, DOCK.z + 4.8));
  signs.add({
    text: 'CHỢ NỔI',
    sub: 'Floating market',
    w: 5.3,
    h: 1.25,
    bg: '#17509e',
    fg: '#ffffff',
    border: '#ffffff',
    position: [x, 3.2, DOCK.z + 4.95],
  });
  b.box('#0f3b78', 5.5, 1.4, 0.12, x, 2.5, DOCK.z + 4.85, { ao: 1 });
  [1, -1].forEach(s => colliders.push({ x: x + s * 2.75, z: DOCK.z + 4.8, r: 0.18 }));
  lampPost(props, lamps, x - 4.4, DOCK.z + 5.6, 1);
};

const createBoats = async (scene, materials, signs, skills) => {
  const hulls = ['#2b6f8f', '#8f4a2c', '#2f7d5a', '#7a4d8c', '#a5662e'];
  const fruit = [
    ['#3f8f3a', 0.24],
    ['#fbbc2a', 0.17],
    ['#e2452f', 0.15],
    ['#ff9a3c', 0.17],
    ['#b9d777', 0.2],
  ];
  const boats = [];
  for (let i = 0; i < Math.min(10, skills.length); i++) {
    const skill = skills[i];
    await rest();
    const b = new Builder();
    const hull = new THREE.Shape();
    hull.moveTo(-2.7, 0.75);
    hull.quadraticCurveTo(-1.8, -0.15, 0, -0.18);
    hull.quadraticCurveTo(1.8, -0.15, 2.7, 0.75);
    hull.lineTo(2.2, 0.55);
    hull.quadraticCurveTo(0, 0.3, -2.2, 0.55);
    b.extrude(hulls[i % 5], hull, 1.25, 0, 0, 0, { bevel: 0.06, ao: 0.8 });
    b.box('#d8b27a', 3.4, 0.06, 1.1, 0, 0.33, 0, { ao: 1 });
    [1, -1].forEach(s => {
      b.ball('#ffffff', 0.13, -2.25, 0.48, s * 0.6, { s: [1, 1, 0.4] });
      b.ball('#16203a', 0.07, -2.28, 0.48, s * 0.65, { s: [1, 1, 0.4] });
    });
    const [hex, r] = fruit[i % 5];
    for (let k = 0; k < 16; k++) {
      b.ball(
        hex,
        r,
        -1.3 + (k % 5) * r * 1.95,
        0.4 + r + Math.floor(k / 10) * r * 1.3,
        ((Math.floor(k / 5) % 2) - 0.5) * r * 2.1,
        { seg: 8, rings: 6 },
      );
    }
    // Seller in a conical hat
    b.add(
      new THREE.CapsuleGeometry(0.2, 0.38, 3, 10),
      ['#cf3a24', '#7a4d8c', '#2b5fa8'][i % 3],
      1.5,
      0.82,
      0,
    );
    b.ball('#efbd97', 0.15, 1.5, 1.28, 0);
    b.cyl('#ecd9a4', 0.02, 0.42, 0.28, 1.5, 1.33, 0, { ao: 1 });
    // The pole that says what's for sale
    b.cyl(WOOD, 0.045, 0.06, 3.5, 0.5, 0.3, -0.2);
    const group = b.build(materials);
    const x = 17.5 + i * 4.7;
    const z = riverZ(x) + (i % 2 ? -5.2 : 0.4);
    group.position.set(x, WATER_Y + 0.1, z);
    group.rotation.y = 0.12 * (i % 3) - 0.12;
    scene.add(group);
    signs.add({
      text: skill,
      w: 3.3,
      h: 0.86,
      ...SIGN_COLORS[i % 6],
      position: [0.5, 3.35, -0.1],
      parent: group,
      ry: -group.rotation.y,
    });
    boats.push({ group, phase: i * 1.7, y: group.position.y, ry: group.rotation.y });
  }
  return boats;
};

const buildPitch = (b, colliders) => {
  const z = PITCH.z - PITCH.d / 2 + 0.7;
  [1, -1].forEach(s => {
    b.cyl('#ffffff', 0.11, 0.11, 2.9, PITCH.x + s * 2.7, 0, z);
    b.tube(
      '#e8eef0',
      [
        [PITCH.x + s * 2.7, 2.85, z],
        [PITCH.x + s * 2.7, 1.6, z - 1.6],
        [PITCH.x + s * 2.7, 0, z - 1.9],
      ],
      0.05,
    );
    colliders.push({ x: PITCH.x + s * 2.7, z, r: 0.16, h: 3 });
    colliders.push({ x: PITCH.x + s * 2.75, z: z - 1, hx: 0.06, hz: 0.9, h: 2 });
  });
  b.cyl('#ffffff', 0.11, 0.11, 5.5, PITCH.x, 2.9, z, { rz: Math.PI / 2, ao: 1 });
  for (let i = 0; i <= 12; i++) {
    const x = PITCH.x - 2.7 + i * 0.45;
    b.tube(
      '#ffffff',
      [
        [x, 2.85, z],
        [x, 1.6, z - 1.6],
        [x, 0, z - 1.9],
      ],
      0.016,
      { sides: 3, seg: 6 },
    );
  }
  [
    [2.3, -0.7],
    [1.6, -1.6],
    [1, -1.75],
    [0.45, -1.85],
  ].forEach(([y, dz]) =>
    b.tube(
      '#ffffff',
      [
        [PITCH.x - 2.7, y, z + dz],
        [PITCH.x + 2.7, y, z + dz],
      ],
      0.016,
      { sides: 3, seg: 2 },
    ),
  );
  colliders.push({ x: PITCH.x, z: z - 2.1, hx: 2.8, hz: 0.1, h: 2 });
};

const buildPower = (b, colliders, clear) => {
  const spots = [-44, -31.5, -18.5, -5, 5, 18.5, 31.5, 43];
  const tops = spots.map((x, i) => {
    const z = STREET_A + 3.7;
    b.cyl('#a59c8d', 0.13, 0.19, 6.6, x, 0, z);
    b.box('#8c8375', 1.3, 0.13, 0.13, x, 6, z, { ao: 1 });
    b.box('#5f6b7d', 0.42, 0.55, 0.3, x + 0.02, 3.1, z + 0.22, { ao: 1 });
    if (i % 3 === 1) {
      b.cyl('#4a5568', 0.32, 0.32, 0.75, x + 0.34, 4.6, z + 0.2);
    }
    // The famous knot of spare cable
    for (let k = 0; k < 3; k++) {
      b.torus('#1a1f2b', 0.3 + k * 0.07, 0.022, x + 0.12, 5.05, z + 0.12 + k * 0.05, {
        rz: k,
        rings: 4,
        seg: 14,
      });
    }
    colliders.push({ x, z, r: 0.2, sway: 1 });
    clear.push([x, z]);
    return [x, z];
  });
  for (let i = 1; i < tops.length; i++) {
    const [x0, z0] = tops[i - 1];
    const [x1] = tops[i];
    [-0.5, -0.2, 0.15, 0.5, 0].forEach((dz, k) => {
      const sag = 0.55 + k * 0.17;
      const y = k === 4 ? 5.2 : 6.15;
      b.tube(
        '#1a1f2b',
        [
          [x0 + dz, y, z0],
          [(x0 + x1) / 2, y - sag, z0 + dz * 0.4],
          [x1 + dz, y, z0],
        ],
        0.024,
        { sides: 4, seg: 10 },
      );
    });
  }
};

const buildLanterns = b => {
  const hues = ['#ff6b4a', '#ffc24a', '#5be2d4', '#ff8fb0', '#b8e35c'];
  [-32.5, -19.5, -6.5, 6.5, 19.5, 32.5].forEach((x, i) => {
    const y = 4.7;
    const z0 = STREET_B - 3.6;
    const z1 = STREET_B + 4;
    const px = x + 6.4;
    b.cyl(WOOD, 0.08, 0.1, 5, px, 0, z1);
    b.tube(
      '#3a2a1c',
      [
        [px, y, z0],
        [px, y - 0.7, (z0 + z1) / 2],
        [px, y, z1],
      ],
      0.02,
      { sides: 4, seg: 12 },
    );
    [0.18, 0.4, 0.62, 0.84].forEach((t, k) => {
      const ly = y - 0.7 * (1 - Math.pow(2 * t - 1, 2)) - 0.38;
      const lz = z0 + (z1 - z0) * t;
      b.ball(hues[(i + k) % 5], 0.33, px, ly, lz, { glow: true, s: [1, 0.86, 1], ao: 1 });
      b.cyl('#3a2a1c', 0.09, 0.09, 0.06, px, ly + 0.27, lz, { seg: 8 });
      b.cyl('#fbbc2a', 0.02, 0.07, 0.24, px, ly - 0.55, lz, { seg: 6 });
    });
  });
};

const createLampPools = (scene, shared, lamps) => {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uNight: shared.night, uReveal: { value: reveal } },
    vertexShader: `varying vec2 vUv; ${REVEAL_VERT} void main(){ vUv = uv; vSeen = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform float uNight; ${REVEAL_FRAG} void main(){ float d = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.0) * uNight; gl_FragColor = vec4(vec3(1.0, 0.62, 0.22) * a * 0.55, 1.0);
${REVEAL_CUT.replace(/gl_FragColor.*/, '')} }`,
  });
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    material,
    lamps.length,
  );
  const o = new THREE.Object3D();
  lamps.forEach(([x, z, r, y = 0], i) => {
    o.position.set(x, y + 0.07, z);
    o.scale.setScalar(r * 2.4);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.frustumCulled = false;
  scene.add(mesh);
  // The pool of light follows a lamp that was knocked over, and shrinks as the bulb nears the ground
  return (light, x, y, z, ground) => {
    o.position.set(x, ground + 0.07, z);
    o.scale.setScalar(light[2] * 2.4 * clamp((y - ground) / 3.2, 0.4, 1));
    o.updateMatrix();
    mesh.setMatrixAt(lamps.indexOf(light), o.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
};

export const buildBuffalo = (b, x, z, ry, colliders) => {
  b.at(x, 0, z, ry, () => {
    b.add(new THREE.CapsuleGeometry(0.55, 1.1, 4, 12), '#5b5560', 0, 1.1, 0, {
      rx: Math.PI / 2,
      s: [1, 1, 0.95],
    });
    b.ball('#5b5560', 0.4, 0, 1.25, 1.25, { s: [0.8, 0.85, 1.1] });
    b.ball('#8d838e', 0.2, 0, 1.12, 1.62);
    [1, -1].forEach(s => {
      b.tube(
        '#d9d2c0',
        [
          [s * 0.2, 1.5, 1.15],
          [s * 0.7, 1.62, 1],
          [s * 0.85, 1.85, 0.65],
        ],
        0.065,
      );
      [0.55, -0.55].forEach(dz => b.cyl('#4c4751', 0.12, 0.11, 0.9, s * 0.3, 0, dz));
    });
    b.add(new THREE.CapsuleGeometry(0.17, 0.3, 3, 10), '#f4f6fb', 0, 1.95, -0.1);
    b.ball('#efbd97', 0.14, 0, 2.33, -0.1);
    b.cyl('#ecd9a4', 0.02, 0.4, 0.26, 0, 2.37, -0.1, { ao: 1 });
  });
  colliders.push({ x, z, r: 1.1, h: 2 });
};

/** Builds everything that doesn't move and returns what the rest of the world needs to know about it. */
export const createTown = async (scene, materials, signs, shared, terrain, data, small) => {
  const rng = makeRng(2026);
  const b = new Builder();
  b.skin = SKIN;
  const colliders = [];
  const clusters = [];
  const props = [{ kind: 'ball', x: PITCH.x, z: PITCH.z }];
  const lamps = [];
  const clear = [];
  const places = [];

  data.projects.slice(0, LOTS.length).forEach((project, i) => {
    const lot = LOTS[i];
    const floors = i % 3 === 1 ? 3 : 2;
    const color = SIGN_COLORS[i % SIGN_COLORS.length];
    b.at(lot.x, 0, lot.front, 0, () => {
      tubeHouse(b, {
        w: 8,
        d: 7.6,
        floors,
        wall: WALLS[(i * 3) % 7],
        shutter: SHUTTERS[i % 5],
        rng,
        shop: true,
        title: project.title,
      });
      b.box(color.fg, 7.5, 1.42, 0.16, 0, 3.02, 0.32, { ao: 1 });
    });
    signs.add({
      text: project.title,
      number: String(i + 1),
      w: 7.3,
      h: 1.24,
      ...color,
      position: [lot.x, 3.73, lot.front + 0.42],
    });
    colliders.push({ x: lot.x, z: lot.front - 3.7, hx: 4.05, hz: 4.1 });
    places.push({
      id: project.key,
      type: 'project',
      index: i,
      title: project.title,
      x: lot.x,
      z: lot.street + 0.3,
      hw: 4.6,
      hd: 3.9,
      door: { x: lot.x, z: lot.front + 1.5 },
      h: Math.PI / 2,
    });
  });
  FILLERS.forEach(({ x, front }, i) => {
    const project = LOTS.some(
      (lot, k) => k < data.projects.length && lot.front === front && Math.abs(lot.x - x) < 8,
    );
    if (!project) {
      return;
    }
    b.at(x, 0, front - 0.5, 0, () =>
      tubeHouse(b, {
        w: 4.3,
        d: 6.6,
        floors: i % 2 ? 2 : 3,
        wall: WALLS[(i * 2 + 4) % 7],
        shutter: SHUTTERS[(i + 2) % 5],
        rng,
      }),
    );
    colliders.push({ x, z: front - 3.8, hx: 2.2, hz: 3.5 });
  });

  buildGate(b, signs, colliders, data.name, data.role);
  buildBridge(b, colliders);
  buildRamps(b);
  buildMilestones(signs, colliders, props, data.jobs);
  data.jobs.slice(0, MILESTONES.length).forEach((job, i) =>
    places.push({
      id: `job-${i}`,
      type: 'job',
      index: i,
      title: `${job.company}, ${job.start}`,
      x: MILESTONES[i].x,
      z: SOUTH_ROAD,
      hw: 4.4,
      hd: 4,
      h: -Math.PI / 2,
    }),
  );
  buildCafe(b, signs, colliders, clusters, props, lamps);
  places.push({
    id: 'about',
    type: 'about',
    title: 'Coffee with me',
    x: CAFE.x,
    z: CAFE.z + 3.6,
    hw: 5.4,
    hd: 5,
    h: Math.PI / 2,
    spawn: { x: CAFE.x - 1, z: SOUTH_ROAD },
  });
  buildDock(b, signs, colliders, props, lamps);
  places.push({
    id: 'skills',
    type: 'skills',
    title: 'What I work with',
    x: DOCK.x,
    z: 26.5,
    hw: 3.4,
    hd: 6.5,
    h: Math.PI,
    spawn: { x: DOCK.x, z: 32.4 },
  });
  buildPost(b, signs, colliders, props);
  places.push({
    id: 'contact',
    type: 'contact',
    title: 'Write to me',
    x: POST.x,
    z: SOUTH_ROAD - 1,
    hw: 8,
    hd: 4.2,
    h: Math.PI / 2,
  });
  buildPitch(b, colliders);
  places.push({
    id: 'pitch',
    type: 'pitch',
    title: 'Football pitch',
    x: PITCH.x,
    z: PITCH.z,
    hw: 0,
    hd: 0,
    h: Math.PI,
    spawn: { x: PITCH.x, z: PITCH.z + 8 },
  });
  buildPower(b, colliders, clear);
  buildLanterns(b);
  buildBuffalo(b, -34, 28.6, 1.9, colliders);

  [-38, -25, -12, 12, 25, 38].forEach(x => lampPost(props, lamps, x + 5.6, STREET_A - 3.4, 1));
  [-32, -13, 13, 32].forEach(x => lampPost(props, lamps, x, STREET_B + 3.7, -1));
  [-14.7, -24.3, -45.5, 43, 63].forEach(x => lampPost(props, lamps, x, SOUTH_ROAD - 3.5, 1));
  [
    [-4.2, 34],
    [4.2, 34],
  ].forEach(([x, z]) => lampPost(props, lamps, x, z, 1));
  lamps.push([0, 27, 5]);

  // Knockable things along the way
  [
    [-3.4, 23],
    [3.4, 23],
    [-3.4, 1.4],
    [3.4, 1.4],
  ].forEach(([x, z]) => props.push({ kind: 'cone', x, z }));
  [
    [-37, 20.6],
    [-43, 20.6],
    [-37, -3.8],
    [-43, -3.8],
  ].forEach(([x, z]) => props.push({ kind: 'cone', x, z }));
  [0, 1, 2, 3].forEach(row => {
    for (let k = 0; k < 4 - row; k++) {
      props.push({
        kind: 'crate',
        x: 52.4,
        y: row * 1.01,
        z: STREET_A - 1.6 + (k + row / 2) * 1.06,
      });
    }
  });
  for (let i = 0; i < 9; i++) {
    props.push({
      kind: 'melon',
      x: 6.2 + (i % 3) * 0.72,
      z: 33.2 + Math.floor(i / 3) * 0.72,
      color: i % 4 ? '#ffffff' : '#ffe9b0',
    });
  }
  [
    [-7, -4.4],
    [7.4, -4.2],
    [-16, STREET_B + 3.2],
    [22, STREET_B + 3.4],
    [47, 41.5],
    [-58, 41.4],
  ].forEach(([x, z], i) =>
    props.push({ kind: 'stool', x, z, ry: i, color: i % 2 ? '#2f73d0' : '#e2452f' }),
  );

  await rest();
  const { mouth } = createRegions(b, {
    signs,
    colliders,
    places,
    props,
    lamps,
    clusters,
    rng,
    clear,
  });
  await rest();
  await createVietnam(b, { signs, colliders, places, props, lamps, clusters, clear });
  places.push({
    id: 'race',
    type: 'race',
    title: 'Mountain race',
    x: RACE_START.x,
    z: STREET_A + 1,
    hw: 3.2,
    hd: 3.6,
    h: RACE_START.h,
    spawn: RACE_START,
  });

  await rest();
  // Trees wherever there is open grass
  const free = (x, z, gap, tall = 0) => {
    if (landHeight(x, z) < -0.03) {
      return false;
    }
    for (const [dx, dz] of [
      [0, 0],
      [gap, 0],
      [-gap, 0],
      [0, gap],
      [0, -gap],
      [0, -gap * 2.2],
      // The camera looks north, so anything tall just south of a road hides it
      [0, -tall * 0.6],
      [0, -tall],
    ]) {
      const [r, g, p] = terrain.sampleMask(x + dx, z + dz);
      if (r + g + p > 0.08) {
        return false;
      }
    }
    return (
      clear.every(([cx, cz]) => Math.hypot(cx - x, cz - z) > gap + 1.4) &&
      colliders.every(
        c => Math.abs(c.x - x) > (c.r || c.hx) + gap || Math.abs(c.z - z) > (c.r || c.hz) + gap,
      )
    );
  };
  const flowers = [];
  const petals = ['#ffffff', '#ffd34d', '#ff8fb4', '#c79bff', '#ff7a4a'];
  const plant = async (spot, wild, share) => {
    for (let tries = 0, planted = 0; tries < 9000 && planted < wild; tries++) {
      if (due()) {
        await rest();
      }
      const [x, z] = spot();
      if (Math.abs(z - RAIL_Z) < 5 || !free(x, z, 1.7, 6)) {
        continue;
      }
      clear.push([x, z]);
      planted += 1;
      const shore = [
        [5, 0],
        [-5, 0],
        [0, 5],
        [0, -5],
      ].some(([dx, dz]) => landHeight(x + dx, z + dz) < -0.3);
      const north = z < -58;
      const dice = rng();
      if (x > 108 && rng() < 0.55) {
        continue;
      }
      let kind = 'round';
      if (z > 176) {
        kind = dice < 0.62 ? 'palm' : dice < 0.8 ? 'banana' : 'round';
      } else if (x > 108 || (shore && !north)) {
        kind = dice < 0.8 ? 'palm' : 'banana';
      } else if (north) {
        kind = dice < 0.42 ? 'pine' : dice < 0.62 ? 'blossom' : dice < 0.78 ? 'bamboo' : 'round';
      } else if (x < -100) {
        kind = dice < 0.35 ? 'blossom' : dice < 0.6 ? 'flame' : 'round';
      } else {
        kind =
          dice < 0.14
            ? 'palm'
            : dice < 0.3
            ? 'flame'
            : dice < 0.42
            ? 'banana'
            : dice < 0.52
            ? 'bamboo'
            : 'round';
      }
      if (kind === 'palm') {
        palm(b, x, z, rng);
      } else {
        tree(b, clusters, x, z, rng, kind);
      }
      colliders.push({ x, z, r: kind === 'bamboo' ? 0.8 : 0.34, sway: 3 });
    }
    for (let i = 0, tries = 0; i < (small ? 70 : 150) * share && tries < 2500; tries++) {
      if (due()) {
        await rest();
      }
      const [x, z] = spot();
      if (Math.abs(z - RAIL_Z) > 3 && free(x, z, 0.9)) {
        i += 1;
        const r = 0.55 + rng() * 0.5;
        const y = landHeight(x, z);
        const hex = ['#e2578f', '#6fae45', '#558f3c', '#8dba3f', '#f0a03c'][Math.floor(rng() * 5)];
        clusters.push({ x, y: y + r * 0.45, z, r, hex });
        clusters.push({ x: x + r * 0.9, y: y + r * 0.25, z: z + r * 0.4, r: r * 0.62, hex });
      }
    }
    for (let i = 0, tries = 0; i < (small ? 40 : 95) * share && tries < 2500; tries++) {
      if (due()) {
        await rest();
      }
      const [x, z] = spot();
      if (Math.abs(z - RAIL_Z) > 4 && free(x, z, 1.3)) {
        i += 1;
        const size = 0.45 + rng() * rng() * 1.1;
        rocks(props, x, z, size, rng, STONES);
        colliders.push({ x, z, r: size, loose: true });
      }
    }
    const enough = flowers.length + (small ? 500 : 1700) * share;
    for (let tries = 0; tries < 2600 && flowers.length < enough; tries++) {
      if (due()) {
        await rest();
      }
      const [x, z] = spot();
      if (!free(x, z, 0.8)) {
        continue;
      }
      const hex = petals[Math.floor(rng() * petals.length)];
      for (let k = 0; k < 13; k++) {
        const [fx, fz] = [x + (rng() - 0.5) * 3.4, z + (rng() - 0.5) * 2.6];
        const [r, g, p] = terrain.sampleMask(fx, fz);
        if (r + g + p < 0.1 && landHeight(fx, fz) > -0.05) {
          flowers.push({ x: fx, z: fz, s: 0.85 + rng() * 0.7, hex });
        }
      }
    }
  };
  await plant(() => [-190 + rng() * 385, -160 + rng() * 212], small ? 170 : 360, 1);
  await plant(() => [-118 + rng() * 246, 74 + rng() * 164], small ? 70 : 150, 0.4);
  await rest();
  createFlowers(scene, materials.leaf, flowers);

  // A phone held upright sees a narrow strip, which smaller pieces fit more closely
  scene.add(await b.raise(materials, small ? 24 : 44));
  await createFoliage(scene, shared, clusters, rng, small);
  await rest();
  const moveLight = createLampPools(scene, shared, lamps);
  const boats = await createBoats(scene, materials, signs, data.skills);
  await rest();
  const sail = createJunks(scene, materials);
  await rest();
  const guards = createGuards(scene, shared);

  return {
    mouth,
    // Loose things only kept the trees off their spot; what's left stands firm
    colliders: colliders.filter(c => !c.loose),
    moveLight,
    places,
    props,
    ward: guards.touch,
    update(time, dt) {
      sail(time);
      guards.update(time, dt);
      boats.forEach(({ group, phase, y, ry }) => {
        group.position.y = y + Math.sin(time * 1.1 + phase) * 0.07;
        group.rotation.set(
          Math.sin(time * 0.8 + phase) * 0.03,
          ry,
          Math.sin(time + phase * 2) * 0.035,
        );
      });
    },
  };
};
