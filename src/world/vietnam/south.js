import * as THREE from 'three';
import {
  BEN_THANH,
  CAPE,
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
import { TEXT } from '../signs';
import { tiledRoof } from '../town';
import {
  IMPERIAL,
  RED_WOOD,
  YIN_YANG,
  archway,
  deckNorth,
  keepClear,
  landmark,
  lanternLine,
  nameBoard,
  sweptRoof,
} from './parts';

/** Ngọ Môn, the south gate of the Imperial City. */
const buildHue = (b, signs, colliders, places, clear) => {
  const { x, z } = HUE;
  const [STONE, DARK] = ['#b7a084', '#8f7a62'];
  const GREEN = ['#4f8f5e', '#3f7a4e'];
  const hall = (px, pz, w, d, y, tiles, high) => {
    const n = Math.round(w / 1.5);
    for (let i = 0; i <= n; i++) {
      [1, -1].forEach(s =>
        b.cyl(RED_WOOD, 0.14, 0.14, high, px + (i / n - 0.5) * w, y, pz + (s * d) / 2, { seg: 8 }),
      );
    }
    b.box('#7a2c1b', w * 0.8, high, d * 0.6, px, y, pz, { ao: 0.95 });
    b.box('#ffd27a', w * 0.62, high * 0.62, d * 0.62, px, y + 0.1, pz, { glow: true, ao: 1 });
    sweptRoof(b, { w: w + 1.7, d: d + 1.7, h: 1.3, x: px, y: y + high, z: pz, tiles, ridge: 0.68 });
  };
  b.at(x, 0, z, 0, () => {
    b.box(STONE, 22, 5, 7, 0, 0, 0, { ao: 0.78 });
    b.box(DARK, 22.3, 0.3, 7.3, 0, 4.7, 0, { ao: 1 });
    [1, -1].forEach(s => {
      b.box(STONE, 4.6, 5, 7, s * 8.7, 0, 6.6, { ao: 0.78 });
      b.box(DARK, 4.9, 0.3, 7.2, s * 8.7, 4.7, 6.7, { ao: 1 });
    });
    // Three gates in the middle; only the emperor used the tallest
    archway(b, 0, 0, 3.5, 2.5, 3.9, '#8f2415', '#d8c4a0');
    [1, -1].forEach(s => archway(b, s * 3.8, 0, 3.5, 1.9, 3.1, '#8f2415', '#d8c4a0'));
    // Parapet
    for (let i = -7; i <= 7; i++) {
      b.box('#e3cda6', 1.1, 0.55, 0.16, i * 0.86, 5, 3.4, { ao: 1 });
    }
    // The Five-Phoenix pavilion
    hall(0, -0.4, 7.6, 3.6, 5, IMPERIAL, 2);
    b.box('#7a2c1b', 5.4, 1.2, 2.2, 0, 7.5, -0.4, { ao: 1 });
    sweptRoof(b, { w: 7.2, d: 3.8, h: 1.6, y: 8.7, z: -0.4, tiles: IMPERIAL, ridge: 0.62 });
    [1, -1].forEach(s => {
      hall(s * 7.6, -0.4, 4.2, 3, 5, GREEN, 1.8);
      hall(s * 8.7, 7.4, 3, 3.4, 5, GREEN, 1.8);
    });
    // Bronze urns
    [-4.6, 4.6].forEach(px => {
      b.cyl('#5f6b52', 0.8, 0.55, 1.1, px, 0.5, 9.5, { ao: 0.8 });
      b.torus('#74815f', 0.8, 0.1, px, 1.6, 9.5, { rx: Math.PI / 2 });
      b.cyl('#c9bda6', 0.85, 1, 0.5, px, 0, 9.5, { seg: 8 });
      colliders.push({ x: x + px, z: z + 9.5, r: 1 });
    });
  });
  colliders.push({ x, z, hx: 11.1, hz: 3.6 });
  [1, -1].forEach(s => colliders.push({ x: x + s * 8.7, z: z + 6.7, hx: 2.4, hz: 3.5 }));
  // Lotus lake to the east
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4;
    const d = Math.sqrt(i / 24) * 0.72;
    const [lx, lz] = [60 + Math.cos(a) * d * 7, 156 + Math.sin(a) * d * 5];
    b.cyl(i % 3 ? '#4f9a57' : '#6bb35f', 0.6, 0.2, 0.09, lx, -0.86, lz, { seg: 9, ao: 1 });
    if (i % 4 === 0) {
      b.ball('#ff9fc0', 0.26, lx, -0.5, lz, { s: [1, 0.9, 1], seg: 7, rings: 5 });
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
  [1, -1].forEach(s => {
    const px = x + s * (width / 2);
    const line = (up, r, hex) =>
      b.tube(
        hex,
        Array.from({ length: 13 }, (_, i) => {
          const at = z - half + 0.1 + (i / 12) * (half * 2 - 0.2);
          return [px, Math.max(0, bridgeHeight(x, at)) + up, at];
        }),
        r,
        { seg: 32 },
      );
    line(-0.1, 0.24, '#e8a92c');
    line(0.95, 0.1, '#ffc93c');
    line(0.5, 0.045, '#ffc93c');
    for (let i = 0; i <= 14; i++) {
      const at = z - half + 0.1 + (i / 14) * (half * 2 - 0.2);
      b.cyl('#ffc93c', 0.06, 0.06, 0.95, px, Math.max(0, bridgeHeight(x, at)), at, { seg: 6 });
    }
    colliders.push({ x: px, z, hx: 0.12, hz: half });
    // The rail runs on along the shore, so a wide turn slides onto the bridge and not into the sea
    [-1, 1].forEach(end => {
      const pz = z + end * (half - 0.1);
      b.box('#ffc93c', 4.4, 0.14, 0.14, px + s * 2.2, 0.9, pz, { ao: 1 });
      b.box('#ffc93c', 4.4, 0.08, 0.08, px + s * 2.2, 0.5, pz, { ao: 1 });
      [1.1, 2.2, 3.3, 4.4].forEach(dx =>
        b.cyl('#ffc93c', 0.07, 0.07, 1.1, px + s * dx, -0.1, pz, { seg: 6 }),
      );
      colliders.push({ x: px + s * 2.2, z: pz, hx: 2.2, hz: 0.15 });
    });
  });
  const hand = (hz, s) => {
    const y = bridgeHeight(x, hz) - 0.4;
    const ROCK = '#aaa597';
    const limb = (points, r) => {
      b.tube(ROCK, points, r, { seg: 10, sides: 9, ao: 0.9 });
      const [tip] = points.slice(-1);
      b.ball(ROCK, r, ...tip, { seg: 9, rings: 7 });
    };
    // Forearm out of the water, palm under the deck, fingers up the far side, thumb on this one
    b.tube(
      ROCK,
      [
        [x + s * 7.4, WATER_Y - 3, hz + 1],
        [x + s * 6, y - 1.8, hz + 0.4],
        [x + s * 3, y - 1.3, hz],
      ],
      1.35,
      { seg: 10, sides: 10, ao: 0.75 },
    );
    b.ball(ROCK, 2, x + s * 1.4, y - 1.15, hz, { s: [1.6, 0.55, 1.35], ao: 0.85 });
    [-2.1, -0.75, 0.6, 1.9].forEach((dz, i) => {
      const long = [0.4, 0.9, 0.8, 0.2][i];
      limb(
        [
          [x - s * 0.4, y - 1, hz + dz * 0.8],
          [x - s * 2.6, y - 0.9, hz + dz],
          [x - s * 3.7, y + 0.5, hz + dz * 1.08],
          [x - s * 3.8, y + 1.7 + long, hz + dz * 1.1],
          [x - s * 3.2, y + 2.5 + long, hz + dz * 1.1],
        ],
        0.52,
      );
    });
    limb(
      [
        [x + s * 2.4, y - 1, hz - 1.6],
        [x + s * 3.6, y + 0.1, hz - 2.4],
        [x + s * 3.7, y + 1.7, hz - 2.8],
      ],
      0.6,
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
  const walls = ['#f2b632', '#eea82c', '#f5c04a', '#e9a63a', '#f2b632'];
  const fronts = [-19, -12.4, 5, 11.6, 18.2].map(dx => x + dx);
  fronts.forEach((hx, i) => {
    const [w, d] = [6.3, 7];
    b.at(hx, 0, z - 4, 0, () => {
      b.box(walls[i], w, 5, d, 0, 0, -d / 2, { ao: 0.8 });
      // Shutters of dark wood, lit from inside
      b.box('#ffd27a', w * 0.72, 2, 0.08, 0, 0.25, 0.03, { glow: true, ao: 1 });
      for (let k = 0; k < 6; k++) {
        b.box('#5a3521', 0.42, 2.3, 0.12, (k - 2.5) * w * 0.145, 0.1, 0.09, { ao: 1 });
      }
      b.box('#5a3521', w * 0.86, 0.2, 0.3, 0, 2.4, 0.1, { ao: 1 });
      b.at(0, 0, 0.85, 0, () => tiledRoof(b, w + 0.1, 1.9, 0.5, 2.7, 0, ...YIN_YANG));
      [-1.7, 0, 1.7].forEach(px => {
        b.box('#ffd27a', 0.8, 1, 0.08, px, 3.5, 0.03, { glow: true, ao: 1 });
        [1, -1].forEach(s =>
          b.box('#3f7a5e', 0.4, 1.05, 0.09, px + s * 0.6, 3.48, 0.08, { ao: 1 }),
        );
      });
      tiledRoof(b, w + 0.4, d + 1, 1.7, 5, -d / 2, ...YIN_YANG);
      [-2, -0.7, 0.7, 2].forEach((px, k) =>
        b.ball(['#ff6b4a', '#ffc24a', '#ff8fb0', '#5be2d4'][(k + i) % 4], 0.24, px, 2.25, 1.55, {
          glow: true,
          s: [1, 1.2, 1],
          seg: 9,
          rings: 7,
          ao: 1,
        }),
      );
    });
    colliders.push({ x: hx, z: z - 4 - d / 2, hx: w / 2, hz: d / 2 });
    if (i % 2 === 0) {
      for (let k = 0; k < 4; k++) {
        clusters.push({
          x: hx - 2.6 + k * 0.7,
          y: 4.9 - Math.abs(k - 1) * 0.35,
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
  [1, -1].forEach(s => {
    const pz = c.z + s * (c.width / 2 - 0.1);
    for (let i = 0; i <= 6; i++) {
      const at = c.x + (i / 6 - 0.5) * (c.half * 2 - 0.6);
      const y = Math.max(0, bridgeHeight(at, c.z));
      b.box('#8f2f1c', 0.26, 4.3 - y, 0.26, at, y, pz, { ao: 0.95 });
    }
    b.box('#a53c25', c.half * 2 - 0.6, 0.12, 0.14, c.x, 2.05, pz, { ao: 1 });
    b.box('#a53c25', c.half * 2 - 0.6, 0.5, 0.18, c.x, 3.9, pz, { ao: 1 });
    [-3.4, 3.4].forEach(dx => {
      b.box('#c9b08a', 1.1, 3.4, 1, c.x + dx, WATER_Y - 2.5, pz - s * 0.5, { ao: 0.7 });
    });
    archway(b, c.x, WATER_Y - 0.4, c.z + (s * c.width) / 2 - 0.02, 3.6, 1.5, '#7c6242');
    colliders.push({ x: c.x, z: c.z + s * (c.width / 2 + 0.05), hx: c.half, hz: 0.16 });
  });
  sweptRoof(b, {
    w: c.half * 2 + 1,
    d: c.width + 1.8,
    h: 1.7,
    x: c.x,
    y: 4.3,
    z: c.z,
    lift: 0.6,
    ridge: 0.72,
  });
  signs.add({
    text: 'CHÙA CẦU',
    w: 2.9,
    h: 0.62,
    bg: '#8f2415',
    fg: '#ffe08a',
    position: [c.x, 4.13, c.z + c.width / 2 + 0.1],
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
  const [BRICK, WORN, PALE] = ['#b3603c', '#9d5234', '#c98a62'];
  const tower = (dx, dz, w, h, tiers) => {
    const y0 = landHeight(x + dx, z + dz) - 0.2;
    b.at(x + dx, y0, z + dz, 0, () => {
      b.box(PALE, w + 1, 0.7, w + 1, 0, 0, 0, { ao: 0.8 });
      b.box(BRICK, w, h, w, 0, 0.7, 0, { ao: 0.78 });
      [-0.44, -0.16, 0.16, 0.44].forEach(k => {
        b.box(WORN, 0.3, h - 0.2, w + 0.3, k * w, 0.7, 0, { ao: 0.9 });
        b.box(WORN, w + 0.3, h - 0.2, 0.3, 0, 0.7, k * w, { ao: 0.9 });
      });
      // Porch with a pointed head
      b.box(BRICK, w * 0.42, h * 0.7, 1, 0, 0.7, w / 2 + 0.4, { ao: 0.85 });
      archway(b, 0, 0.7, w / 2 + 0.92, w * 0.22, h * 0.5, '#2f211c', PALE);
      b.add(new THREE.ConeGeometry(w * 0.3, 1.2, 4), PALE, 0, 0.7 + h * 0.7 + 0.6, w / 2 + 0.4, {
        ry: Math.PI / 4,
        s: [1, 1, 0.8],
        ao: 1,
      });
      let y = 0.7 + h;
      let size = w;
      for (let i = 0; i < tiers; i++) {
        b.box(PALE, size + 0.5, 0.26, size + 0.5, 0, y, 0, { ao: 1 });
        [1, -1].forEach(s =>
          [1, -1].forEach(t =>
            b.cyl(WORN, 0.06, 0.26, 0.8, s * size * 0.46, y + 0.26, t * size * 0.46, { seg: 5 }),
          ),
        );
        size *= 0.72;
        const high = h * 0.34 * 0.86 ** i;
        b.box(i % 2 ? BRICK : WORN, size, high, size, 0, y + 0.26, 0, { ao: 0.82 });
        y += high + 0.26;
      }
      b.cyl(PALE, 0.12, size * 0.62, 1.3, 0, y, 0, { seg: 8 });
      clusters.push({
        x: x + dx + w * 0.3,
        y: y0 + 1 + h,
        z: z + dz + w * 0.3,
        r: 0.6,
        hex: '#79b545',
      });
    });
    colliders.push({ x: x + dx, z: z + dz + 0.3, hx: w / 2 + 0.5, hz: w / 2 + 0.8 });
  };
  tower(0, -3.6, 4.2, 5, 3);
  tower(-6.3, -1, 2.9, 3.4, 2);
  tower(6, -1.6, 2.7, 2.8, 2);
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
  const [WALL, TRIM] = ['#f0d28e', '#fff3dc'];
  b.at(x, 0, z, 0, () => {
    b.box(WALL, 26, 4, 9, 0, 0, 0, { ao: 0.82 });
    b.box(TRIM, 26.3, 0.3, 9.3, 0, 3.9, 0, { ao: 1 });
    b.at(-8.4, 0, 0, 0, () => tiledRoof(b, 9.6, 10, 2, 4.2, 0));
    b.at(8.4, 0, 0, 0, () => tiledRoof(b, 9.6, 10, 2, 4.2, 0));
    // Openings along the front, each under a striped blind
    [-11, -8.4, -5.8, 5.8, 8.4, 11].forEach((px, i) => {
      b.box('#ffd27a', 1.9, 2.3, 0.1, px, 0.1, 4.52, { glow: true, ao: 1 });
      b.box(i % 2 ? '#e2452f' : '#2aa07f', 2.3, 0.1, 1.3, px, 2.75, 5.05, { rx: 0.32, ao: 1 });
    });
    // The clock tower
    b.box(WALL, 5.6, 6.4, 5, 0, 0, 3, { ao: 0.85 });
    b.box(TRIM, 6, 0.35, 5.4, 0, 6.3, 3, { ao: 1 });
    archway(b, 0, 0, 5.5, 2.8, 3.3, '#5a3c26', TRIM);
    b.box(WALL, 4, 3.6, 3.8, 0, 6.6, 3, { ao: 0.95 });
    b.box(TRIM, 4.5, 0.35, 4.3, 0, 10.1, 3, { ao: 1 });
    [0, Math.PI / 2, -Math.PI / 2].forEach(ry =>
      b.at(0, 8.5, 3, ry, () => {
        const face = ry ? 2.02 : 1.92;
        b.cyl('#fff7e6', 1.3, 1.3, 0.1, 0, 0, face, {
          rx: Math.PI / 2,
          seg: 26,
          glow: true,
          ao: 1,
        });
        b.torus('#7a4a26', 1.3, 0.12, 0, 0, face + 0.04, { seg: 26 });
        b.box('#2a2f3b', 0.1, 0.95, 0.05, 0.2, 0.4, face + 0.08, { rz: -0.5, ao: 1 });
        b.box('#2a2f3b', 0.13, 0.65, 0.05, -0.28, 0.1, face + 0.08, { rz: 1.2, ao: 1 });
      }),
    );
    sweptRoof(b, {
      w: 5.4,
      d: 5.2,
      h: 1.9,
      y: 10.5,
      z: 3,
      lift: 0,
      ridge: 0.12,
      tiles: ['#c9563a', '#a8432c'],
    });
  });
  colliders.push({ x, z, hx: 13.1, hz: 4.6 }, { x, z: z + 3, hx: 2.9, hz: 2.7 });
  signs.add({
    text: 'CHỢ BẾN THÀNH',
    w: 5,
    h: 0.95,
    bg: '#fff3dc',
    fg: '#8f2415',
    position: [x, 5.05, z + 5.62],
  });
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
  // A ship under sail, pointing out to sea
  b.at(x, 0, z - 3.2, 0, () => {
    b.box('#d8c4a0', 7.6, 0.5, 4.4, 0, 0, 0, { ao: 0.9 });
    const hull = new THREE.Shape();
    hull.moveTo(-3.6, 1.7);
    hull.quadraticCurveTo(-2.6, 0.1, -1.4, 0);
    hull.lineTo(2, 0);
    hull.quadraticCurveTo(2.9, 0.2, 3.2, 1.5);
    hull.quadraticCurveTo(0, 0.9, -3.6, 1.7);
    b.extrude('#2f73d0', hull, 1.7, 0, 0.5, 0, { bevel: 0.1, ao: 0.85 });
    b.cyl('#eef1f3', 0.09, 0.12, 6.6, 0.6, 1.4, 0);
    const sail = new THREE.Shape();
    sail.moveTo(0.4, 1.9);
    sail.lineTo(0.4, 7.7);
    sail.quadraticCurveTo(-2.8, 5.2, -3, 2.3);
    sail.quadraticCurveTo(-1.2, 1.8, 0.4, 1.9);
    b.extrude('#ffffff', sail, 0.18, 0, 0, 0, { ao: 1 });
    const jib = new THREE.Shape();
    jib.moveTo(0.85, 2);
    jib.lineTo(0.85, 6.4);
    jib.quadraticCurveTo(2.6, 4.4, 2.7, 2.2);
    b.extrude('#ffffff', jib, 0.18, 0, 0, 0, { ao: 1 });
  });
  signs.add({
    text: 'MŨI CÀ MAU',
    w: 6.4,
    h: 0.5,
    fg: '#6d1f1f',
    draw: (ctx, w, h, fit) => {
      fit(ctx, 'MŨI CÀ MAU', TEXT, 700, h * 0.66, w * 0.9);
      ctx.fillText('MŨI CÀ MAU', w / 2, h * 0.76);
    },
    position: [x, 0.25, z - 0.98],
  });
  colliders.push({ x, z: z - 3.2, hx: 3.9, hz: 2.3 });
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

export const buildSouth = (b, ctx) => {
  const { signs, colliders, places, clear, clusters, props, lamps, rng } = ctx;
  buildHue(b, signs, colliders, places, clear);
  buildGolden(b, signs, colliders, places);
  buildHoiAn(b, signs, colliders, places, clear, lamps, clusters);
  buildMySon(b, signs, colliders, places, clear, clusters, rng);
  buildBenThanh(b, signs, colliders, places, clear, props);
  buildCape(b, signs, colliders, places, clear, rng);
};
