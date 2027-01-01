import * as THREE from 'three';
import {
  BEN_THANH,
  CAPE,
  CAPE_POLE,
  COVERED,
  GOLDEN,
  HOI_AN,
  HUE,
  MY_SON,
  SOUTH_AVENUE,
  WATER_Y,
  bridgeHeight,
  landHeight,
} from '../layout';
import { palm, stone } from '../nature';
import { rest } from '../pace';
import { TEXT } from '../signs';
import { tiledRoof } from '../town';
import {
  IMPERIAL,
  archway,
  deckNorth,
  flare,
  keepClear,
  landmark,
  lanternLine,
  lotus,
  nameBoard,
  railing,
  sweptRoof,
  taper,
} from './parts';

// What each place is built of, by colour
const CITADEL = {
  '#a9826b': 'brick',
  '#7d6152': 'brick',
  '#a3a49c': 'block',
  '#c3c4ba': 'block',
  '#8a2b1c': 'wood',
  '#5f2015': 'wood',
  '#d9a02c': 'wood',
  '#9c2f1d': 'wood',
  '#d9cfb8': 'paint',
};
const HANDS = {
  '#c4c1b4': 'rock',
  '#9c9a8d': 'rock',
  '#a9784a': 'wood',
  '#9b6c41': 'wood',
};
const OLD_TOWN = {
  '#f0b22e': 'plaster',
  '#e8a324': 'plaster',
  '#f3bf4c': 'plaster',
  '#e6a02f': 'plaster',
  '#dd8a80': 'plaster',
  '#5b514a': 'plaster',
  '#b9665f': 'plaster',
  '#4f3122': 'wood',
  '#6b4631': 'wood',
  '#5d3b28': 'wood',
  '#5a3527': 'wood',
  '#8f5b38': 'wood',
  '#84522f': 'wood',
  '#8d7a66': 'wood',
  '#a39a88': 'block',
  '#968d7b': 'block',
  '#a88a5a': 'block',
};
const BRICKWORK = {
  '#b56a4b': 'cham',
  '#935842': 'cham',
  '#cdb08c': 'block',
  '#a98a6a': 'block',
};
const MARKET = {
  '#f1d3ae': 'paint',
  '#fff1dc': 'paint',
  '#d9b48c': 'paint',
};
const MONUMENT = {
  '#f4f1ea': 'paint',
  '#e2ddd0': 'paint',
  '#e2c98d': 'paint',
  '#a8604a': 'brick',
  '#7c5a3c': 'wood',
};

/** Ngọ Môn, the south gate of the Imperial City. */
const buildHue = (b, signs, colliders, places, clear) => {
  const { x, z } = HUE;
  const [BRICK, STONE, TRIM] = ['#a9826b', '#a3a49c', '#d9cfb8'];
  const GREEN = ['#4d7a5a', '#40694c'];
  const [WOOD, DEEP, CERAMIC] = ['#8a2b1c', '#5f2015', '#d0a24a'];
  /** An open hall on columns, a second storey above it, a roof over each. */
  const pavilion = (px, pz, w, d, y, tiles, { ry = 0, high = 1.75, upper = 1.1, k = 0.62 } = {}) =>
    b.at(px, y, pz, ry, () => {
      const n = Math.round(w / 1.25);
      for (let i = 0; i <= n; i++) {
        [1, -1].forEach(s =>
          b.cyl(WOOD, 0.11, 0.11, high, (i / n - 0.5) * w, 0, (s * d) / 2, { seg: 8 }),
        );
      }
      b.box(DEEP, w * 0.86, high, d * 0.56, 0, 0, 0, { ao: 0.95 });
      b.box('#ffc65c', w * 0.7, high * 0.55, d * 0.58, 0, 0.12, 0, { glow: true, ao: 1 });
      b.box(CERAMIC, w, 0.16, d + 0.1, 0, high - 0.16, 0, { ao: 1 });
      sweptRoof(b, { w: w + 1.3, d: d + 1.3, h: 0.75, y: high, tiles, ridge: 0.78, lift: 0.4 });
      if (upper) {
        b.box(WOOD, w * k + 0.5, upper, d * 0.5, 0, high + 0.4, 0, { ao: 1 });
        b.box(CERAMIC, w * k + 0.54, 0.12, d * 0.5 + 0.04, 0, high + upper + 0.14, 0, { ao: 1 });
        sweptRoof(b, {
          w: w * k + 1.6,
          d: d * 0.5 + 1.3,
          h: 1.05,
          y: high + upper + 0.36,
          tiles,
          ridge: 0.72,
          gable: 0.55,
          lift: 0.5,
          plaster: '#c9a45e',
        });
      }
    });
  b.at(x, 0, z, 0, () => {
    // A brick terrace shaped like a U, its walls leaning in as they rise
    [1, -1].forEach(s => {
      flare(b, BRICK, [8, 7.6], [7.4, 7], 5, s * 7.7, 0, 0, { ao: 0.8 });
      flare(b, BRICK, [5.2, 7.6], [4.6, 7], 5, s * 8.7, 0, 6.6, { ao: 0.8 });
      b.box('#7d6152', 5.3, 0.4, 7.7, s * 8.7, 0, 6.6, { ao: 1 });
      // The character for long life in a round tile
      b.cyl(TRIM, 0.62, 0.62, 0.1, s * 8.7, 2.9, 10.28, { rx: Math.PI / 2, seg: 22 });
      b.cyl('#4d7a5a', 0.46, 0.46, 0.12, s * 8.7, 2.9, 10.29, { rx: Math.PI / 2, seg: 22 });
      b.torus(TRIM, 0.24, 0.05, s * 8.7, 2.9, 10.36, { seg: 14, rings: 5 });
      // The arched side passages used by soldiers and horses
      b.at(s * 6.12, 0, 6.4, -s * (Math.PI / 2), () =>
        archway(b, 0, 0, 0.1, 1.7, 2.9, '#2c211c', TRIM),
      );
    });
    // The middle is grey stone with three square gates; only the emperor used the tallest
    b.box(STONE, 8.4, 5, 7, 0, 0, 0, { ao: 0.85 });
    [1.25, 2.5, 3.75].forEach(y => b.box('#8d8f88', 8.44, 0.05, 7.04, 0, y, 0, { ao: 1 }));
    const gate = (px, w, h, hex) => {
      b.box('#c3c4ba', w + 0.5, h + 0.3, 0.12, px, 0, 3.5, { ao: 1 });
      b.box('#2c211c', w, h, 0.14, px, 0, 3.52, { ao: 1 });
      b.box(hex, w * 0.92, h * 0.96, 0.08, px, 0, 3.58, { ao: 0.9 });
      b.box('#2c211c', 0.06, h * 0.96, 0.1, px, 0, 3.6, { ao: 1 });
    };
    gate(0, 1.9, 3.7, '#d9a02c');
    [1, -1].forEach(s => gate(s * 2.75, 1.5, 3.1, '#9c2f1d'));
    // Parapet of glazed tiles all round the terrace
    const parapet = (from, to, n) =>
      railing(b, CERAMIC, from, to, 5, 0.66, n, { cap: TRIM, post: 0.3, rail: 0.13 });
    parapet([-6.4, 3.45], [6.4, 3.45], 16);
    [1, -1].forEach(s => {
      parapet([s * 6.4, 3.45], [s * 6.4, 10], 9);
      parapet([s * 6.4, 10], [s * 10.95, 10], 7);
      parapet([s * 10.95, 10], [s * 10.95, -3.4], 18);
    });
    // The Five-Phoenix pavilion: yellow for the emperor in the middle, green for everyone else
    [1, -1].forEach(s => {
      pavilion(s * 6.3, -0.3, 5.4, 3.2, 5, GREEN, { upper: 0.7, high: 1.6 });
      pavilion(s * 8.8, 3.2, 5, 2.6, 5, GREEN, { ry: Math.PI / 2, upper: 0, high: 1.6 });
      pavilion(s * 8.7, 7.5, 3.4, 3.4, 5, GREEN, { upper: 1.35, k: 0.5 });
    });
    pavilion(0, -0.3, 7.6, 3.9, 5, IMPERIAL, { high: 1.9, upper: 1.25, k: 0.72 });
    // Bronze urns
    [-4.6, 4.6].forEach(px => {
      b.cyl('#5f6b52', 0.8, 0.55, 1.1, px, 0.5, 9.5, { ao: 0.8 });
      b.torus('#74815f', 0.8, 0.1, px, 1.6, 9.5, { rx: Math.PI / 2 });
      b.cyl('#c9bda6', 0.85, 1, 0.5, px, 0, 9.5, { seg: 8 });
      colliders.push({ x: x + px, z: z + 9.5, r: 1 });
    });
  });
  colliders.push({ x, z, hx: 11.6, hz: 3.8 });
  [1, -1].forEach(s => colliders.push({ x: x + s * 8.7, z: z + 6.7, hx: 2.6, hz: 3.7 }));
  // Lotus lake to the east
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4;
    const d = Math.sqrt(i / 24) * 0.72;
    const [lx, lz] = [60 + Math.cos(a) * d * 7, 156 + Math.sin(a) * d * 5];
    b.cyl(i % 3 ? '#4f9a57' : '#6bb35f', 0.6, 0.2, 0.09, lx, -0.86, lz, { seg: 9, ao: 1 });
    if (i % 4 === 0) {
      lotus(b, lx, -0.52, lz, 0.34);
    }
  }
  keepClear(clear, x - 14, z - 5, x + 14, z + 20);
  nameBoard(b, signs, colliders, {
    x: x - 16,
    z: z + 18.4,
    text: 'CỐ ĐÔ HUẾ',
    sub: 'Huế Imperial City',
  });
  places.push(landmark('hue', 'Huế Imperial City', x, z + 13.6, [x, z + 13.6], [7, 4.4]));
};

/** The Golden Bridge, held up by two stone hands. */
const buildGolden = (b, signs, colliders, places) => {
  const { x, z, half, width } = GOLDEN;
  deckNorth(b, GOLDEN, 34, ['#a9784a', '#9b6c41']);
  const [GOLD, BRASS] = ['#e0ab33', '#b98a2c'];
  [1, -1].forEach(s => {
    const px = x + s * (width / 2);
    const line = (up, out, r, hex) =>
      b.tube(
        hex,
        Array.from({ length: 13 }, (_, i) => {
          const at = z - half + 0.1 + (i / 12) * (half * 2 - 0.2);
          return [px + s * out, Math.max(0, bridgeHeight(x, at)) + up, at];
        }),
        r,
        { seg: 32 },
      );
    // A round golden belly under the edge, and a rail that leans outwards on slim bars
    line(-0.22, -0.1, 0.34, BRASS);
    line(1.05, 0.34, 0.09, GOLD);
    line(0.1, 0.02, 0.06, GOLD);
    for (let i = 0; i <= 74; i++) {
      const at = z - half + 0.1 + (i / 74) * (half * 2 - 0.2);
      const y = Math.max(0, bridgeHeight(x, at));
      const main = i % 6 === 0;
      b.box(GOLD, main ? 0.1 : 0.045, 1.1, main ? 0.1 : 0.045, px + s * 0.17, y + 0.53, at, {
        rz: -s * 0.31,
        ao: 1,
      });
    }
    colliders.push({ x: px, z, hx: 0.12, hz: half });
    // The rail runs on along the shore, so a wide turn slides onto the bridge and not into the sea
    [-1, 1].forEach(end => {
      const pz = z + end * (half - 0.1);
      b.box('#e0ab33', 4.4, 0.14, 0.14, px + s * 2.2, 0.9, pz, { ao: 1 });
      b.box('#e0ab33', 4.4, 0.08, 0.08, px + s * 2.2, 0.5, pz, { ao: 1 });
      [1.1, 2.2, 3.3, 4.4].forEach(dx =>
        b.cyl('#e0ab33', 0.07, 0.07, 1.1, px + s * dx, -0.1, pz, { seg: 6 }),
      );
      colliders.push({ x: px + s * 2.2, z: pz, hx: 2.2, hz: 0.15 });
    });
  });
  const hand = (hz, s) => {
    const y = bridgeHeight(x, hz) - 0.4;
    const [ROCK, MOSS] = ['#c4c1b4', '#7f8a5a'];
    const side = { sides: 10, ao: 0.92 };
    // The wrist grows out of a boulder, the palm lies under the deck
    b.ball('#9c9a8d', 2.6, x + s * 7.4, WATER_Y - 0.7, hz + 0.5, {
      s: [1.15, 0.7, 1.05],
      seg: 9,
      rings: 6,
      flat: true,
    });
    taper(
      b,
      ROCK,
      [
        [x + s * 7.6, WATER_Y - 1.6, hz + 0.6],
        [x + s * 6.7, y - 2, hz + 0.4],
        [x + s * 4.9, y - 1.75, hz + 0.1],
        [x + s * 2, y - 1.35, hz],
        [x - s * 1.4, y - 1.1, hz],
        [x - s * 3, y - 0.8, hz],
      ],
      [
        [1.5, 1.7],
        [1.25, 1.35],
        [1.25, 1.75],
        [0.95, 2.55],
        [0.72, 2.6],
        [0.5, 2.3],
      ],
      { ...side, sides: 14, seg: 16, ao: 0.8 },
    );
    // Four straight fingers up the far side, thumb on this one, all well above the rail
    const finger = (points, r, tip) => {
      taper(b, ROCK, points, [r * 1.12, r * 1.05, r, r * 1.04, r * 0.92, r * 0.74], {
        ...side,
        seg: 15,
      });
      const [end] = points.slice(-1);
      b.ball(ROCK, r * 0.76, ...end, { seg: 10, rings: 7 });
      b.ball('#d8d5c9', r * 0.62, end[0] + tip * 0.26, end[1] - 0.12, end[2], {
        s: [0.5, 1.15, 0.85],
        seg: 8,
        rings: 6,
      });
    };
    [-2.15, -0.75, 0.68, 2].forEach((dz, i) => {
      const long = [0.35, 1.05, 1.25, 0.6][i] * 0.9;
      finger(
        [
          [x - s * 2.2, y - 0.95, hz + dz * 0.86],
          [x - s * 3.7, y - 0.45, hz + dz * 0.94],
          [x - s * 4.25, y + 0.9, hz + dz],
          [x - s * 4.3, y + 2.2, hz + dz * 1.03],
          [x - s * 4.15, y + 3.1 + long * 0.6, hz + dz * 1.05],
          [x - s * 3.85, y + 3.7 + long, hz + dz * 1.05],
        ],
        [0.52, 0.58, 0.58, 0.5][i],
        -s,
      );
    });
    finger(
      [
        [x + s * 2.6, y - 1.25, hz - 1.3],
        [x + s * 3.8, y - 0.8, hz - 2],
        [x + s * 4.4, y + 0.4, hz - 2.6],
        [x + s * 4.4, y + 1.6, hz - 2.9],
        [x + s * 4.3, y + 2.6, hz - 3],
        [x + s * 4.1, y + 3.4, hz - 2.95],
      ],
      0.72,
      s,
    );
    // Moss where the rain runs down
    [
      [4.6, -1.05, 0.9, 0.7],
      [6.4, -0.9, 0.2, 0.8],
      [4.2, -0.3, -2.4, 0.5],
      [5.6, -0.85, -0.6, 0.5],
    ].forEach(([dx, dy, dz, r]) =>
      b.ball(MOSS, r, x + s * dx, y + dy, hz + dz, { s: [1, 0.45, 1], seg: 7, rings: 5 }),
    );
  };
  hand(z - 5.5, 1);
  hand(z + 5.5, -1);
  nameBoard(b, signs, colliders, {
    x: x + 6.2,
    z: z + half + 2.6,
    text: 'CẦU VÀNG',
    sub: 'Golden Bridge',
  });
  places.push(
    landmark('golden-bridge', 'Golden Bridge', x, z + half + 4, [x, z + half + 5], [4, 4]),
  );
};

const buildHoiAn = (b, signs, colliders, places, clear, lamps, clusters) => {
  const { x, z } = HOI_AN;
  const walls = ['#f0b22e', '#e8a324', '#f3bf4c', '#e6a02f', '#f0b22e'];
  const OLD_TILES = ['#6e5347', '#5c453b'];
  const TIMBER = '#4f3122';
  // Old merchants' houses: no two of a height, some with a timber balcony, some with shutters
  const fronts = [-19, -12.4, 5, 11.6, 18.2].map(dx => x + dx);
  fronts.forEach((hx, i) => {
    const [w, d] = [6.3, 7];
    const h = [5.3, 4.5, 5.1, 5.6, 4.6][i];
    const balcony = i % 2 === 0;
    b.at(hx, 0, z - 4, 0, () => {
      b.box(walls[i], w, h, d, 0, 0, -d / 2, { ao: 0.8 });
      b.box('#a88a5a', w + 0.04, 0.5, d + 0.04, 0, 0, -d / 2, { ao: 1 });
      // A shop front of dark folding boards, lit from inside
      b.box('#ffc65c', w * 0.78, 1.95, 0.08, 0, 0.2, 0.03, { glow: true, ao: 1 });
      for (let k = 0; k < 8; k++) {
        if (k !== 3 && k !== 4) {
          b.box(TIMBER, 0.52, 2.15, 0.12, (k - 3.5) * 0.62, 0.08, 0.09, { ao: 1 });
          b.box('#6b4631', 0.34, 0.8, 0.05, (k - 3.5) * 0.62, 1.2, 0.16, { ao: 1 });
        }
      }
      b.box(TIMBER, w * 0.86, 0.2, 0.3, 0, 2.25, 0.1, { ao: 1 });
      [-0.46, -0.16, 0.16, 0.46].forEach(k =>
        b.cyl(TIMBER, 0.08, 0.09, 2.3, k * w, 0, 1.55, { seg: 7 }),
      );
      b.at(0, 0, 0.85, 0, () => tiledRoof(b, w + 0.1, 1.9, 0.5, 2.5, 0, ...OLD_TILES));
      if (balcony) {
        b.box('#ffc65c', w * 0.62, 1.25, 0.08, 0, 3.25, 0.03, { glow: true, ao: 1 });
        for (let k = 0; k < 6; k++) {
          b.box(TIMBER, 0.4, 1.45, 0.1, (k - 2.5) * 0.78, 3.15, 0.08, { ao: 1 });
        }
        b.box(TIMBER, w * 0.86, 0.14, 0.9, 0, 3.02, 0.45, { ao: 1 });
        railing(b, TIMBER, [-w * 0.42, 0.85], [w * 0.42, 0.85], 3.14, 0.62, 18, { post: 0.045 });
      } else {
        [-1.8, 0, 1.8].forEach(px => {
          b.box('#ffc65c', 0.8, 1.05, 0.08, px, 3.1, 0.03, { glow: true, ao: 1 });
          b.box('#fff0cf', 1, 0.1, 0.12, px, 4.2, 0.05, { ao: 1 });
          [1, -1].forEach(s =>
            b.box('#5d3b28', 0.42, 1.12, 0.09, px + s * 0.62, 3.07, 0.09, { ao: 1 }),
          );
        });
      }
      tiledRoof(b, w + 0.3, d + 1, 1.8, h, -d / 2, ...OLD_TILES);
      // Black gable ends, stained by the monsoon
      [1, -1].forEach(s =>
        b.box('#5b514a', 0.16, 0.5, d * 0.9, s * (w / 2 + 0.02), h - 0.6, -d / 2, { ao: 1 }),
      );
      [-2, -0.7, 0.7, 2].forEach((px, k) =>
        b.ball(['#ff6b4a', '#ffc24a', '#ff8fb0', '#5be2d4'][(k + i) % 4], 0.24, px, 2.05, 1.75, {
          glow: true,
          s: [1, 1.2, 1],
          seg: 9,
          rings: 7,
          ao: 1,
        }),
      );
    });
    colliders.push({ x: hx, z: z - 4 - d / 2, hx: w / 2, hz: d / 2 });
    colliders.push({ x: hx, z: z - 2.45, hx: w * 0.46, hz: 0.12 });
    if (balcony) {
      for (let k = 0; k < 4; k++) {
        clusters.push({
          x: hx - 2.6 + k * 0.7,
          y: h - 0.2 - Math.abs(k - 1) * 0.35,
          z: z - 3.6,
          r: 0.6,
          hex: k % 2 ? '#e2438a' : '#f06fa8',
        });
      }
    }
    lamps.push([hx, z - 1.5, 3.4]);
  });
  // Silk lanterns over the street
  const south = SOUTH_AVENUE + 4.2;
  const posts = [-18, -9, 1, 9, 18].map(dx => x + dx);
  posts.forEach((px, i) => {
    b.cyl('#5a3521', 0.08, 0.1, 5.2, px, 0, south);
    colliders.push({ x: px, z: south, r: 0.16, sway: 1 });
    lanternLine(b, [px, 5.1, south], [i === 2 ? px + 1.4 : px, 4.7, z - 3.6], 5, i);
    if (i) {
      lanternLine(b, [posts[i - 1], 5.1, south], [px, 5.1, south], 5, i + 2);
    }
  });

  // The Japanese covered bridge
  const c = COVERED;
  for (let i = 0; i < 16; i++) {
    const at = c.x - c.half + ((i + 0.5) / 16) * c.half * 2;
    const slope = Math.atan2(bridgeHeight(at + 0.2, c.z) - bridgeHeight(at - 0.2, c.z), 0.4) || 0;
    b.box(
      i % 2 ? '#8f5b38' : '#84522f',
      0.72,
      0.24,
      c.width,
      at,
      bridgeHeight(at, c.z) - 0.12,
      c.z,
      {
        rz: slope + 0.0001,
        ao: 1,
      },
    );
  }
  const [BEAM, PINK, STONE] = ['#5a3527', '#dd8a80', '#a39a88'];
  const roof = at => 4.05 + (Math.abs(at) < 2.4 ? 0.62 : 0);
  [1, -1].forEach(s => {
    const pz = c.z + s * (c.width / 2 - 0.1);
    for (let i = 0; i <= 8; i++) {
      const dx = (i / 8 - 0.5) * (c.half * 2 - 1.2);
      const y = Math.max(0, bridgeHeight(c.x + dx, c.z));
      b.box(BEAM, 0.2, roof(dx) - y, 0.2, c.x + dx, y, pz, { ao: 0.95 });
    }
    // The rail follows the hump of the deck
    for (let i = 0; i < 8; i++) {
      const [m, n] = [i, i + 1].map(k => c.x + (k / 8 - 0.5) * (c.half * 2 - 1.2));
      const [p, q] = [m, n].map(at => Math.max(0, bridgeHeight(at, c.z)));
      [0.92, 0.3].forEach(up =>
        b.tube(
          '#8d7a66',
          [
            [m, p + up, pz],
            [n, q + up, pz],
          ],
          0.055,
          { seg: 1, sides: 4 },
        ),
      );
      for (let k = 1; k < 5; k++) {
        const t = k / 5;
        b.box('#8d7a66', 0.05, 0.66, 0.05, m + (n - m) * t, p + (q - p) * t + 0.28, pz, { ao: 1 });
      }
    }
    b.box(BEAM, 4.8, 0.34, 0.16, c.x, 4.3, pz, { ao: 1 });
    [1, -1].forEach(e => b.box(BEAM, 3, 0.3, 0.16, c.x + e * 3.9, 3.72, pz, { ao: 1 }));
    // White paper lanterns under the eaves
    [-3.6, -1.6, 1.6, 3.6].forEach(dx =>
      b.ball('#fff3dc', 0.23, c.x + dx, roof(dx) - 0.62, pz + s * 0.3, {
        glow: true,
        seg: 10,
        rings: 8,
        ao: 1,
      }),
    );
    // Stone piers with the canal running between them
    [-3.3, -1.75, 1.75, 3.3].forEach((dx, i) =>
      b.box(
        i % 2 ? STONE : '#968d7b',
        i % 3 ? 0.7 : 0.8,
        3,
        1,
        c.x + dx,
        WATER_Y - 1.9,
        pz - s * 0.4,
        {
          ao: 0.7,
        },
      ),
    );
    b.box('#6f6656', c.half * 2 - 3, 0.3, 0.3, c.x, 0.42, pz, { ao: 1 });
    // Pink gatehouses at both ends, their walls running out beside the road
    [1, -1].forEach(e => {
      const ex = c.x + e * (c.half - 0.1);
      const ez = c.z + s * (c.width / 2 + 0.75);
      b.box(PINK, 1.1, 3.1, 1.7, ex, -0.4, ez, { ao: 0.82 });
      b.box('#b9665f', 1.2, 0.35, 1.8, ex, -0.35, ez, { ao: 1 });
      b.box('#c5736a', 0.06, 1.5, 0.9, ex + e * 0.55, 0.7, ez, { ao: 1 });
      b.at(ex, 2.75, ez, 0, () => tiledRoof(b, 1.5, 2, 0.45, 0, 0, ...OLD_TILES));
      colliders.push({ x: ex, z: ez, hx: 0.55, hz: 0.85 });
    });
    colliders.push({ x: c.x, z: c.z + s * (c.width / 2 + 0.05), hx: c.half, hz: 0.16 });
  });
  // The roof steps up over the middle of the span, and both ends curl
  const over = { d: c.width + 1.7, z: c.z, lift: 0.45, tiles: OLD_TILES, crest: '#8f8a80' };
  [1, -1].forEach(e =>
    sweptRoof(b, { ...over, w: 4.4, h: 1.35, x: c.x + e * 4, y: 4.02, ridge: 0.86 }),
  );
  sweptRoof(b, { ...over, w: 5.8, h: 1.55, x: c.x, y: 4.64, ridge: 0.86, gable: 0.5 });
  [-1, 0, 1].forEach(k =>
    taper(
      b,
      '#8f8a80',
      [
        [c.x + k * 1.2 - 0.4, 6.2, c.z],
        [c.x + k * 1.2 - 0.1, 6.75, c.z],
        [c.x + k * 1.2 + 0.2, 6.45, c.z],
        [c.x + k * 1.2 + 0.45, 6.65, c.z],
      ],
      [0.08, 0.13, 0.11, 0.04],
      { sides: 5, seg: 8 },
    ),
  );
  signs.add({
    text: 'CHÙA CẦU',
    w: 2.4,
    h: 0.5,
    bg: '#3f2419',
    fg: '#ffd36b',
    position: [c.x, 4.42, c.z + c.width / 2 + 0.16],
  });
  keepClear(clear, x - 24, z - 12, x + 24, SOUTH_AVENUE + 5);
  keepClear(clear, c.x - 7, c.z - 4, c.x + 7, c.z + 10);
  nameBoard(b, signs, colliders, {
    x: x + 21.6,
    z: SOUTH_AVENUE + 4.4,
    text: 'PHỐ CỔ HỘI AN',
    sub: 'Hội An Ancient Town',
    w: 5.4,
    ry: 0.1,
  });
  places.push(
    landmark('hoi-an', 'Hội An', x - 14, SOUTH_AVENUE - 1, [x - 12, SOUTH_AVENUE], [10, 4.4]),
  );
};

/** Brick towers of the Chăm at Mỹ Sơn. */
const buildMySon = (b, signs, colliders, places, clear, clusters, rng) => {
  const { x, z } = MY_SON;
  const [BRICK, WORN, PALE] = ['#b56a4b', '#935842', '#cdb08c'];
  /** A kalan: grooved walls, false doors under flame arches, a stepped and broken crown. */
  const tower = (dx, dz, w, h, { boat = false, tiers = 2 } = {}) => {
    const y0 = landHeight(x + dx, z + dz) - 0.2;
    b.at(x + dx, y0, z + dz, 0, () => {
      flare(b, WORN, [w + 1.3, w + 1.3], [w + 0.9, w + 0.9], 0.5, 0, 0, 0, { ao: 0.8 });
      flare(b, PALE, [w + 0.9, w + 0.9], [w + 0.4, w + 0.4], 0.35, 0, 0.5, 0, { ao: 0.9 });
      flare(b, BRICK, [w, w], [w * 0.95, w * 0.95], h, 0, 0.8, 0, { ao: 0.76 });
      const faces = fn => [0, 1, 2, 3].forEach(q => b.at(0, 0, 0, (q * Math.PI) / 2, () => fn(q)));
      faces(q => {
        // Pilasters in pairs, with narrow slots of shade between
        [-0.43, -0.3, 0.3, 0.43].forEach(k => {
          b.box(BRICK, w * 0.09, h, 0.24, k * w, 0.8, w / 2, { ao: 0.82 });
          b.box('#5e3022', w * 0.025, h * 0.86, 0.26, (k + (k < 0 ? 0.06 : -0.06)) * w, 1, w / 2, {
            ao: 1,
          });
        });
        // The door to the east faces the visitor here; the other three are false
        const out = q ? 0.35 : 0.95;
        b.box(BRICK, w * 0.42, h * 0.62, out, 0, 0.8, w / 2 + out / 2 - 0.05, { ao: 0.84 });
        [1, -1].forEach(s =>
          b.cyl(PALE, 0.1, 0.12, h * 0.5, s * w * 0.17, 0.8, w / 2 + out, { seg: 8 }),
        );
        const lit = q ? '#8b4a33' : '#1f1613';
        archway(b, 0, 0.8, w / 2 + out - 0.06, w * 0.2, h * 0.48, lit, null, true);
        const flame = new THREE.Shape();
        const f = w * 0.27;
        flame.moveTo(-f, 0);
        flame.quadraticCurveTo(-f * 1.15, f * 0.7, -f * 0.45, f * 0.95);
        flame.quadraticCurveTo(-f * 0.1, f * 1.15, 0, f * 1.7);
        flame.quadraticCurveTo(f * 0.1, f * 1.15, f * 0.45, f * 0.95);
        flame.quadraticCurveTo(f * 1.15, f * 0.7, f, 0);
        b.extrude(WORN, flame, 0.22, 0, 0.8 + h * 0.56, w / 2 + out - 0.05, { ao: 1 });
      });
      // Courses of brick stepping out under the eaves
      let y = 0.8 + h;
      const cornice = (size, at) =>
        [0.12, 0.34, 0.56].forEach((k, i) =>
          b.box(i % 2 ? WORN : BRICK, size + k, 0.13, size + k, 0, at + i * 0.13, 0, { ao: 1 }),
        );
      cornice(w * 0.95, y);
      y += 0.39;
      if (boat) {
        // A long vault like an upturned boat
        const hull = new THREE.Shape();
        const r = w * 0.46;
        hull.moveTo(-r, 0);
        hull.quadraticCurveTo(-r * 0.95, r * 0.8, -r * 0.2, r * 1.15);
        hull.lineTo(r * 0.2, r * 1.15);
        hull.quadraticCurveTo(r * 0.95, r * 0.8, r, 0);
        b.extrude(WORN, hull, w * 0.98, 0, y, 0, { ao: 0.85 });
        [-0.4, 0, 0.4].forEach(k => b.extrude(BRICK, hull, 0.16, 0, y + 0.05, k * w, { ao: 0.9 }));
        return;
      }
      let size = w * 0.95;
      for (let i = 0; i < tiers; i++) {
        size *= i ? 0.66 : 0.7;
        const high = h * (i ? 0.2 : 0.32);
        [1, -1].forEach(s =>
          [1, -1].forEach(t => {
            // The little corner towers, most of them broken short
            const left = 0.35 + rng() * 0.6;
            const at = size * 0.72;
            flare(b, WORN, [0.42, 0.42], [0.2, 0.2], left, s * at, y, t * at, { ao: 0.9 });
          }),
        );
        flare(b, i % 2 ? WORN : BRICK, [size, size], [size * 0.93, size * 0.93], high, 0, y, 0, {
          ao: 0.8,
        });
        faces(() =>
          archway(b, 0, y + 0.08, size / 2, size * 0.24, high * 0.78, '#5e3022', null, true),
        );
        cornice(size * 0.9, y + high);
        y += high + 0.39;
      }
      // Worn to a rounded stump
      taper(
        b,
        WORN,
        [
          [0, y - 0.1, 0],
          [0.04, y + h * 0.1, 0],
          [0.1, y + h * 0.2, 0.03],
        ],
        [size * 0.46, size * 0.4, size * 0.16],
        { sides: 8, seg: 4, rough: 0.3, rng },
      );
    });
    // Grass and small bushes rooted in the joints
    [
      [0.42, 0.95, 0.42, 0.42],
      [-0.4, 0.98, 0.3, 0.36],
      [0.12, 1.32, 0.3, 0.34],
      [-0.55, 0.08, 0.6, 0.4],
    ].forEach(([kx, ky, kz, r], i) =>
      clusters.push({
        x: x + dx + w * kx,
        y: y0 + 0.9 + h * ky,
        z: z + dz + w * kz,
        r,
        hex: i % 2 ? '#79b545' : '#8f9e3d',
      }),
    );
    colliders.push({ x: x + dx, z: z + dz + 0.3, hx: w / 2 + 0.65, hz: w / 2 + 0.95 });
  };
  tower(0, -3.6, 4.4, 5.2);
  tower(-6.6, -1, 3, 3.2, { boat: true });
  tower(6.2, -1.6, 2.9, 3.1, { tiers: 1 });
  // Round pedestals and fallen columns of sandstone
  [
    [-3.2, 3.4, 0.75],
    [3.4, 3.8, 0.6],
  ].forEach(([dx, dz, r]) => {
    const y = landHeight(x + dx, z + dz) - 0.1;
    b.cyl(PALE, r, r * 1.12, 0.3, x + dx, y, z + dz, { seg: 16 });
    b.cyl('#a98a6a', r * 0.7, r * 0.7, 0.24, x + dx, y + 0.3, z + dz, { seg: 16 });
    b.cyl(PALE, r * 0.92, r * 0.92, 0.18, x + dx, y + 0.54, z + dz, { seg: 16 });
    colliders.push({ x: x + dx, z: z + dz, r: r * 1.1, h: y + 1 });
  });
  // What is left of a wall
  [-4.4, -3.2, 3.6, 4.8].forEach((dx, i) => {
    const y = landHeight(x + dx, z + 6.4);
    b.box(i % 2 ? WORN : BRICK, 1.2, [0.7, 1.3, 0.9, 0.5][i], 0.7, x + dx, y - 0.1, z + 6.4, {
      ao: 0.75,
    });
    colliders.push({ x: x + dx, z: z + 6.4, hx: 0.6, hz: 0.35, h: y + 1 });
  });
  stone(b, x + 8, landHeight(x + 8, z + 4) + 0.2, z + 4, 0.8, rng, PALE);
  colliders.push({ x: x + 8, z: z + 4, r: 0.8 });
  keepClear(clear, x - 11, z - 8, x + 11, z + 17);
  nameBoard(b, signs, colliders, {
    x: x - 6,
    z: SOUTH_AVENUE - 4.6,
    text: 'MỸ SƠN',
    sub: 'Mỹ Sơn Sanctuary',
  });
  places.push(
    landmark('my-son', 'Mỹ Sơn', x, SOUTH_AVENUE - 3, [x - 1, SOUTH_AVENUE - 0.6], [5, 5]),
  );
};

const buildBenThanh = (b, signs, colliders, places, clear, props) => {
  const { x, z } = BEN_THANH;
  const [WALL, TRIM, SHADE] = ['#f1d3ae', '#fff1dc', '#d9b48c'];
  const TILES = ['#a8452f', '#8f3a28'];
  b.at(x, 0, z, 0, () => {
    // Low market halls at both sides, arches with rolled shutters under red tiles
    [1, -1].forEach(s => {
      b.box(WALL, 7.4, 3, 8.4, s * 9.6, 0, -0.2, { ao: 0.82 });
      b.at(s * 9.6, 0, -0.2, 0, () => tiledRoof(b, 7.8, 9.4, 1.5, 3.1, 0, ...TILES));
      b.at(s * 9.6, 0, -0.2, 0, () => tiledRoof(b, 5.6, 3.6, 0.9, 4.2, 0, ...TILES));
      [-2.4, 0, 2.4].forEach(dx => {
        archway(b, s * 9.6 + dx, 0, 3.98, 1.8, 2.5, '#8fb0ae', TRIM);
        [0.5, 0.9, 1.3].forEach(y =>
          b.box('#7b9b99', 1.7, 0.05, 0.05, s * 9.6 + dx, y, 4.1, { ao: 1 }),
        );
        b.box('#3a2a24', 1.8, 0.3, 0.1, s * 9.6 + dx, 0, 4.05, { ao: 1 });
      });
    });
    // The south gate: a broad front with square piers and a tall arch in the middle
    b.box(WALL, 12, 4.4, 8, 0, 0, 0.4, { ao: 0.84 });
    b.box(TRIM, 12.3, 0.28, 8.3, 0, 4.3, 0.4, { ao: 1 });
    b.box(WALL, 5.8, 5.7, 1.4, 0, 0, 4.1, { ao: 0.86 });
    b.box(TRIM, 6.1, 0.28, 1.7, 0, 5.6, 4.1, { ao: 1 });
    [2.95, 6].forEach((px, i) =>
      [1, -1].forEach(s => {
        const h = i ? 5 : 6.4;
        b.box(TRIM, 0.6, h, 0.7, s * px, 0, i ? 4.3 : 4.75, { ao: 0.92 });
        b.box(SHADE, 0.72, 0.18, 0.82, s * px, h, i ? 4.3 : 4.75, { ao: 1 });
      }),
    );
    archway(b, 0, 0, 4.82, 3, 4.1, '#2b1f1a', TRIM);
    [1, -1].forEach(s => {
      b.box('#ffc65c', 1.6, 2, 0.1, s * 4.5, 0.05, 4.4, { glow: true, ao: 1 });
      b.box('#8fb0ae', 2, 0.55, 0.12, s * 4.5, 2.1, 4.42, { ao: 1 });
      for (let k = 0; k < 5; k++) {
        b.box(TRIM, 0.12, 0.34, 0.14, s * 4.5 + (k - 2) * 0.4, 2.85, 4.42, { ao: 1 });
      }
      b.box('#c98a4a', 0.42, 0.42, 0.08, s * 4.5, 3.6, 4.42, { ao: 1 });
    });
    b.box('#c98a4a', 0.5, 0.75, 0.08, 0, 4.55, 4.84, { ao: 1 });
    // The clock tower, tapering a little to a wide flat eave
    b.box(TRIM, 5, 0.3, 4.6, 0, 5.75, 2.4, { ao: 1 });
    flare(b, WALL, [4.5, 4.1], [4.1, 3.7], 5.6, 0, 5.8, 2.4, { ao: 0.9 });
    [1, -1].forEach(s =>
      [1, -1].forEach(t =>
        flare(b, TRIM, [0.55, 0.55], [0.5, 0.5], 5.5, s * 2.08, 5.8, 2.4 + t * 1.88, { ao: 0.95 }),
      ),
    );
    b.box(SHADE, 4.7, 0.2, 4.3, 0, 10.3, 2.4, { ao: 1 });
    [0, 1, 2, 3].forEach(q =>
      b.at(0, 0, 2.4, (q * Math.PI) / 2, () => {
        const face = q % 2 ? 2.2 : 2;
        for (let k = 0; k < 5; k++) {
          b.box('#6b5140', 0.42, 0.42, 0.06, (k - 2) * 0.6, 10.62, face - 0.08, { ao: 1 });
        }
        b.cyl('#3f86ad', 1.12, 1.12, 0.1, 0, 8.55, face, { rx: Math.PI / 2, seg: 30 });
        b.cyl('#fff7e6', 0.72, 0.72, 0.12, 0, 8.55, face + 0.02, {
          rx: Math.PI / 2,
          seg: 26,
          glow: true,
          ao: 1,
        });
        b.torus(TRIM, 1.16, 0.09, 0, 8.55, face + 0.04, { seg: 30 });
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          b.box(
            '#ffffff',
            0.09,
            0.26,
            0.04,
            Math.sin(a) * 0.92,
            8.55 + Math.cos(a) * 0.92,
            face + 0.06,
            {
              rz: -a + 0.0001,
              ao: 1,
            },
          );
        }
        b.box('#23303b', 0.08, 0.62, 0.04, 0.16, 8.8, face + 0.1, { rz: -0.5, ao: 1 });
        b.box('#23303b', 0.1, 0.42, 0.04, -0.17, 8.62, face + 0.1, { rz: 1.2, ao: 1 });
      }),
    );
    b.box(TRIM, 5.5, 0.16, 5.1, 0, 11.35, 2.4, { ao: 1 });
    sweptRoof(b, {
      w: 6,
      d: 5.6,
      h: 1.05,
      y: 11.55,
      z: 2.4,
      lift: 0,
      ridge: 0.08,
      tiles: TILES,
      crest: '#8f3a28',
    });
    b.cyl('#5b5f66', 0.03, 0.06, 1.9, 0, 12.5, 2.4, { seg: 6 });
    // Clipped trees in pots along the front
    [-10.8, -8.4, -6.9, 6.9, 8.4, 10.8].forEach((px, i) => {
      b.cyl('#a5573a', 0.42, 0.3, 0.45, px, 0, 5.4, { seg: 10 });
      for (let k = 0; k < 4; k++) {
        b.ball(i % 2 ? '#3f7f3c' : '#4b8f45', 0.62 - k * 0.12, px, 0.85 + k * 0.52, 5.4, {
          s: [1, 0.5, 1],
          seg: 10,
          rings: 6,
          ao: 0.7,
        });
      }
      colliders.push({ x: x + px, z: z + 5.4, r: 0.5 });
    });
  });
  colliders.push({ x, z, hx: 13.4, hz: 4.5 }, { x, z: z + 4.6, hx: 3.3, hz: 0.7 });
  signs.add({
    text: 'CHỢ BẾN THÀNH',
    w: 5.6,
    h: 0.8,
    fg: '#5b3320',
    draw: (ctx, w, h, fit) => {
      fit(ctx, 'CHỢ BẾN THÀNH', TEXT, 700, h * 0.62, w * 0.96);
      ctx.fillText('CHỢ BẾN THÀNH', w / 2, h * 0.8);
    },
    position: [x, 6.42, z + 4.96],
  });
  b.box('#5b3320', 5.4, 0.06, 0.06, x, 6.04, z + 4.94, { ao: 1 });
  // Fruit laid out in front
  [-10, -6.6, 6.6, 10].forEach((dx, i) => {
    for (let k = 0; k < 6; k++) {
      props.push({
        kind: 'melon',
        x: x + dx + ((k % 3) - 1) * 0.72,
        z: z + 7.4 + Math.floor(k / 3) * 0.72,
        color: i % 2 ? '#ffe9b0' : '#ffffff',
      });
    }
  });
  [
    [-4.4, 8],
    [4.4, 8.4],
  ].forEach(([dx, dz], i) =>
    props.push({ kind: 'stool', x: x + dx, z: z + dz, ry: i, color: i ? '#2f73d0' : '#e2452f' }),
  );
  keepClear(clear, x - 15, z - 6, x + 15, SOUTH_AVENUE + 6);
  nameBoard(b, signs, colliders, {
    x: x + 11,
    z: SOUTH_AVENUE + 4.6,
    text: 'BẾN THÀNH',
    sub: 'Bến Thành Market',
  });
  places.push(
    landmark('ben-thanh', 'Bến Thành Market', x, SOUTH_AVENUE - 2, [x, SOUTH_AVENUE], [8, 4.6]),
  );
};

const buildCape = (b, signs, colliders, places, clear, rng) => {
  const { x, z } = CAPE;
  // The monument: one tall white sail on a boat, over a clipped hedge
  b.at(x, 0, z - 3.2, 0, () => {
    b.box('#a8604a', 8.6, 0.34, 3.6, 0.6, 0, 0, { ao: 0.9 });
    [1, -1].forEach(s => b.box('#3f7f3c', 8.8, 0.62, 0.5, 0.6, 0.1, s * 1.75, { ao: 0.8 }));
    [1, -1].forEach(s => b.box('#4b8f45', 0.5, 0.62, 3.4, 0.6 + s * 4.2, 0.1, 0, { ao: 0.8 }));
    const hull = new THREE.Shape();
    hull.moveTo(-1.6, 0.3);
    hull.lineTo(2.6, 0.3);
    hull.quadraticCurveTo(4.2, 0.9, 4.9, 2.3);
    hull.quadraticCurveTo(2.6, 1.3, -0.2, 1.1);
    b.extrude('#e2c98d', hull, 1.5, 0, 0.1, 0, { bevel: 0.12, ao: 0.85 });
    const sail = new THREE.Shape();
    sail.moveTo(0.1, 0.5);
    sail.quadraticCurveTo(-1.2, 2.1, -3.4, 2.7);
    sail.quadraticCurveTo(-1.9, 5.6, -1.3, 10.3);
    sail.lineTo(-0.85, 10.3);
    sail.lineTo(-0.75, 7.6);
    sail.quadraticCurveTo(0.7, 5, 2.5, 0.9);
    sail.lineTo(2.4, 0.5);
    b.extrude('#f4f1ea', sail, 0.34, 0, 0, 0, { bevel: 0.05, ao: 0.95 });
    [
      [0.35, 6.3],
      [0.1, 5.1],
      [0.5, 3.8],
      [0.9, 2.5],
    ].forEach(([px, y]) => b.box('#e2ddd0', 1.15, 0.2, 0.62, px - 0.3, y, 0, { ao: 1 }));
  });
  b.cyl('#dfe3e8', 0.05, 0.05, CAPE_POLE.h - 9.8, CAPE_POLE.x, 9.8, CAPE_POLE.z, { seg: 6 });
  signs.add({
    text: 'MŨI CÀ MAU',
    w: 2.2,
    h: 1.9,
    fg: '#c0241c',
    // As lettered on the monument itself
    draw: (ctx, w, h, fit) => {
      [
        ['MŨI', 0.27, 0.24],
        ['CÀ MAU', 0.27, 0.52],
        ['8°37′30″ VĨ ĐỘ BẮC', 0.115, 0.7],
        ['104°43′ KINH ĐỘ ĐÔNG', 0.115, 0.85],
      ].forEach(([line, size, y]) => {
        fit(ctx, line, TEXT, 700, h * size, w * 0.98);
        ctx.fillText(line, w / 2, h * y);
      });
    },
    position: [x - 1.05, 4.1, z - 2.95],
  });
  colliders.push({ x: x + 0.6, z: z - 3.2, hx: 4.5, hz: 2 });
  // Mangroves standing on their roots
  [
    [-12, -3],
    [-10, 4.6],
    [-4, 9.6],
    [4, 10],
    [-3, -10.4],
    [6, -10],
  ].forEach(([dx, dz]) => {
    const [px, pz] = [x + dx, z + dz];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283;
      b.tube(
        '#7c5a3c',
        [
          [px + Math.cos(a) * 1.1, WATER_Y - 0.6, pz + Math.sin(a) * 1.1],
          [px + Math.cos(a) * 0.6, 0.5, pz + Math.sin(a) * 0.6],
          [px, 1.1, pz],
        ],
        0.07,
        { seg: 4, sides: 5 },
      );
    }
    b.cyl('#7c5a3c', 0.13, 0.16, 1.4, px, 1, pz, { seg: 7 });
    b.ball('#4b8f45', 1.25, px, 2.8, pz, { s: [1, 0.75, 1], seg: 9, rings: 7, ao: 0.6 });
    b.ball('#5fa23e', 0.9, px + 0.8, 2.5, pz + 0.4, { s: [1, 0.75, 1], seg: 8, rings: 6, ao: 0.6 });
  });
  [
    [12, -7],
    [15, 6],
    [21, -6],
  ].forEach(([dx, dz]) => {
    palm(b, x + dx, z + dz, rng);
    colliders.push({ x: x + dx, z: z + dz, r: 0.34, sway: 3 });
  });
  keepClear(clear, x - 9, z - 9, x + 9, z + 9);
  nameBoard(b, signs, colliders, {
    x: x + 9.4,
    z: z - 4.6,
    text: 'MŨI CÀ MAU',
    sub: 'Cape Cà Mau',
  });
  places.push(landmark('ca-mau', 'Cape Cà Mau', x + 1, z + 1.4, [x + 4, z + 1], [6, 5]));
};

export const buildSouth = async (b, ctx) => {
  const { signs, colliders, places, clear, clusters, props, lamps, rng } = ctx;
  await rest();
  b.wear(CITADEL, () => buildHue(b, signs, colliders, places, clear));
  await rest();
  b.wear(HANDS, () => buildGolden(b, signs, colliders, places));
  await rest();
  b.wear(OLD_TOWN, () => buildHoiAn(b, signs, colliders, places, clear, lamps, clusters));
  await rest();
  b.wear(BRICKWORK, () => buildMySon(b, signs, colliders, places, clear, clusters, rng));
  await rest();
  b.wear(MARKET, () => buildBenThanh(b, signs, colliders, places, clear, props));
  await rest();
  b.wear(MONUMENT, () => buildCape(b, signs, colliders, places, clear, rng));
};
