import * as THREE from 'three';
import {
  BAY,
  BAY_ARCH,
  HANOI_ROAD,
  LITERATURE,
  LONG_BIEN,
  MAUSOLEUM,
  ONE_PILLAR,
  SWORD_LAKE,
  WATER_Y,
  bridgeHeight,
} from '../layout';
import { karst, palm, stone } from '../nature';
import { TEXT } from '../signs';
import { RED_WOOD, archway, deckNorth, keepClear, landmark, nameBoard, sweptRoof } from './parts';

/** The old iron bridge over the Red River. */
const buildLongBien = (b, colliders) => {
  const { x, z, half, width } = LONG_BIEN;
  const STEEL = '#7d6a60';
  deckNorth(b, LONG_BIEN, 34, ['#8d8f96', '#84868d']);
  // The top line rises over each pier and dips between them
  const BAYS = 12;
  const at = i => z - half + (i / BAYS) * half * 2;
  const foot = i => Math.max(0, bridgeHeight(x, at(i)));
  const top = i => foot(i) + 1.9 + 1.9 * Math.abs(Math.sin((i / BAYS) * Math.PI * 2));
  [1, -1].forEach(s => {
    const px = x + s * (width / 2 + 0.05);
    const bar = (i, y0, j, y1, r) =>
      b.tube(
        STEEL,
        [
          [px, y0, at(i)],
          [px, y1, at(j)],
        ],
        r,
        { seg: 1, sides: 4 },
      );
    for (let i = 0; i < BAYS; i++) {
      bar(i, foot(i) + 0.1, i + 1, foot(i + 1) + 0.1, 0.13);
      bar(i, top(i), i + 1, top(i + 1), 0.13);
      bar(i, i % 2 ? top(i) : foot(i), i + 1, i % 2 ? foot(i + 1) : top(i + 1), 0.075);
      bar(i, i % 2 ? foot(i) : top(i), i + 1, i % 2 ? top(i + 1) : foot(i + 1), 0.05);
    }
    for (let i = 0; i <= BAYS; i++) {
      bar(i, foot(i), i, top(i), 0.09);
    }
    colliders.push({ x: px, z, hx: 0.12, hz: half });
  });
  [3, 9].forEach(i => b.box(STEEL, width + 0.2, 0.2, 0.2, x, top(i) - 0.1, at(i), { ao: 1 }));
  [-9, 0, 9].forEach(dz => {
    b.box('#c9bda6', width * 0.9, 4, 1.5, x, bridgeHeight(x, z + dz) - 4.3, z + dz, { ao: 0.7 });
  });
};

const buildMausoleum = (b, signs, colliders, places, clear, rng) => {
  const { x, z } = MAUSOLEUM;
  const [LIGHT, GREY, DARK] = ['#b7b0ab', '#a19a96', '#6f6765'];
  b.at(x, 0, z, 0, () => {
    // Three steps up, the hall behind its columns, three steps to the roof
    b.box(GREY, 25, 0.8, 16, 0, 0, 0, { ao: 0.9 });
    b.box(LIGHT, 22.5, 0.8, 14, 0, 0.8, 0, { ao: 0.95 });
    b.box(GREY, 20, 0.8, 12, 0, 1.6, 0, { ao: 0.95 });
    b.box(DARK, 13.6, 5, 7.6, 0, 2.4, 0, { ao: 0.8 });
    const column = (px, pz) => b.box(LIGHT, 0.75, 5, 0.75, px, 2.4, pz, { ao: 0.92 });
    for (let i = 0; i < 6; i++) {
      const px = -7.5 + i * 3;
      column(px, 4.6);
      column(px, -4.6);
    }
    [-1.6, 1.6].forEach(pz => [1, -1].forEach(s => column(s * 7.5, pz)));
    b.box(GREY, 17.4, 1.7, 11, 0, 7.4, 0, { ao: 1 });
    b.box(LIGHT, 18.6, 0.55, 12.2, 0, 9.1, 0, { ao: 1 });
    b.box(GREY, 16, 0.6, 10, 0, 9.65, 0, { ao: 1 });
    b.box(LIGHT, 13, 0.6, 7.6, 0, 10.25, 0, { ao: 1 });
    // Door and the stairs to it
    b.box('#4a2f2a', 2.1, 3.3, 0.2, 0, 2.4, 3.8, { ao: 1 });
    for (let i = 0; i < 8; i++) {
      b.box(i % 2 ? LIGHT : GREY, 4.6, 0.3 * (8 - i), 0.45, 0, 0, 6.2 + i * 0.45, { ao: 1 });
    }
    // The guard of honour
    [1, -1].forEach(s => {
      b.add(new THREE.CapsuleGeometry(0.2, 0.75, 3, 10), '#ffffff', s * 1.7, 3.15, 4.7);
      b.ball('#efbd97', 0.15, s * 1.7, 3.95, 4.7);
      b.cyl('#ffffff', 0.21, 0.19, 0.12, s * 1.7, 4.02, 4.7, { ao: 1 });
    });
  });
  signs.add({
    text: 'CHỦ TỊCH HỒ CHÍ MINH',
    w: 10.4,
    h: 1.2,
    fg: '#6d1f1f',
    draw: (ctx, w, h, fit) => {
      fit(ctx, 'CHỦ TỊCH HỒ CHÍ MINH', TEXT, 700, h * 0.5, w * 0.92);
      ctx.fillText('CHỦ TỊCH HỒ CHÍ MINH', w / 2, h * 0.72);
    },
    position: [x, 8.25, z + 5.54],
  });
  colliders.push({ x, z, hx: 12.6, hz: 8.1 });
  colliders.push({ x, z: z + 8.8, hx: 2.4, hz: 1.2 });
  // The flag on the square
  b.cyl('#eef1f3', 0.08, 0.13, 11, x, 0, z + 14.2);
  b.cyl(LIGHT, 1, 1.15, 0.4, x, 0, z + 14.2, { seg: 8 });
  colliders.push({ x, z: z + 14.2, r: 1.1 });
  [-15.5, 15.5].forEach(dx =>
    [-5, 1, 7].forEach(dz => {
      palm(b, x + dx, z + dz, rng);
      colliders.push({ x: x + dx, z: z + dz, r: 0.34, sway: 3 });
    }),
  );
  keepClear(clear, x - 18, z - 9, x + 18, z + 18);
  nameBoard(b, signs, colliders, {
    x: x + 18.4,
    z: HANOI_ROAD - 4,
    text: 'LĂNG BÁC',
    sub: 'Ho Chi Minh Mausoleum',
  });
  places.push(
    landmark('mausoleum', 'Ho Chi Minh Mausoleum', x, HANOI_ROAD, [x + 4, HANOI_ROAD], [9, 3.4]),
  );
};

const buildOnePillar = (b, signs, colliders, places, clear) => {
  const { x, z } = ONE_PILLAR;
  b.at(x, 0, z, 0, () => {
    b.cyl('#b9ab95', 0.72, 0.78, 4.6, 0, WATER_Y - 1.2, 0, { ao: 0.75 });
    // Curved timbers spread from the pillar to carry the floor
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const far = 2.5;
      b.tube(
        RED_WOOD,
        [
          [Math.cos(a) * 0.6, 1.1, Math.sin(a) * 0.6],
          [Math.cos(a) * 1.5, 1.7, Math.sin(a) * 1.5],
          [Math.cos(a) * far, 3.3, Math.sin(a) * far],
        ],
        0.13,
        { seg: 6 },
      );
    }
    b.box('#7a2c1b', 5.4, 0.3, 5.4, 0, 3.25, 0, { ao: 1 });
    b.box('#c4573a', 3.5, 2.1, 3.5, 0, 3.55, 0, { ao: 0.9 });
    b.box('#ffd27a', 1.5, 1.6, 0.1, 0, 3.6, 1.76, { glow: true, ao: 1 });
    [1, -1].forEach(s =>
      [1, -1].forEach(t => {
        b.cyl(RED_WOOD, 0.13, 0.13, 2.2, s * 2.3, 3.5, t * 2.3, { seg: 8 });
        b.box(RED_WOOD, 0.09, 0.09, 4.6, s * 2.5, 4.05, 0, { ao: 1 });
      }),
    );
    b.box(RED_WOOD, 4.8, 0.09, 0.09, 0, 4.05, -2.5, { ao: 1 });
    sweptRoof(b, { w: 6.6, d: 6.6, h: 2.3, y: 5.65, lift: 1, ridge: 0.34 });
    // Stairs over the water
    for (let i = 0; i < 12; i++) {
      b.box(i % 2 ? '#c98d6a' : '#bd7f5c', 1.7, 0.24, 0.5, 0, 3.15 - i * 0.27, 2.9 + i * 0.44, {
        ao: 1,
      });
    }
    [1, -1].forEach(s =>
      b.tube(
        '#d9c7a6',
        [
          [s * 0.95, 3.9, 2.8],
          [s * 0.95, 0.7, 8],
        ],
        0.12,
        { seg: 1 },
      ),
    );
    // A low wall round the pond, open where the stairs come down
    const wall = (w, d, px, pz) => {
      b.box('#d8c4a0', w, 0.6, d, px, -0.2, pz, { ao: 0.9 });
      b.box('#3f8a72', w + 0.1, 0.16, d + 0.1, px, 0.4, pz, { ao: 1 });
      colliders.push({ x: x + px, z: z + pz, hx: w / 2, hz: d / 2 });
    };
    wall(15.6, 0.34, 0, -7.7);
    [1, -1].forEach(s => {
      wall(0.34, 15.6, s * 7.7, 0);
      wall(6.2, 0.34, s * 4.7, 7.7);
    });
    colliders.push({ x, z: z + 7.2, hx: 1, hz: 0.8 });
    // Lotus
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const d = 3 + ((i * 7) % 10) * 0.3;
      const [lx, lz] = [Math.cos(a) * d, Math.sin(a) * d];
      if (Math.abs(lx) > 1.6 || lz < 0) {
        b.cyl(i % 3 ? '#4f9a57' : '#6bb35f', 0.5, 0.2, 0.08, lx, -0.84, lz, { seg: 9, ao: 1 });
        if (i % 4 === 0) {
          b.ball('#ff9fc0', 0.24, lx, -0.5, lz, { s: [1, 0.9, 1], seg: 7, rings: 5 });
        }
      }
    }
  });
  keepClear(clear, x - 9, z - 9, x + 9, z + 14);
  nameBoard(b, signs, colliders, {
    x: x + 7.6,
    z: HANOI_ROAD - 4,
    text: 'CHÙA MỘT CỘT',
    sub: 'One Pillar Pagoda',
  });
  places.push(
    landmark('one-pillar', 'One Pillar Pagoda', x, HANOI_ROAD - 3, [x, HANOI_ROAD - 2], [4.6, 5]),
  );
};

/** Khuê Văn Các, the pavilion at the Temple of Literature. */
const buildLiterature = (b, signs, colliders, places, clear) => {
  const { x, z } = LITERATURE;
  const BRICK = '#d9b48c';
  b.at(x, 0, z, 0, () => {
    [1, -1].forEach(s =>
      [1, -1].forEach(t => {
        b.box(BRICK, 0.95, 3.4, 0.95, s * 2.2, 0, t * 2.2, { ao: 0.8 });
        colliders.push({ x: x + s * 2.2, z: z + t * 2.2, hx: 0.5, hz: 0.5 });
      }),
    );
    b.box('#c99d74', 5.9, 0.35, 5.9, 0, 3.4, 0, { ao: 1 });
    // The red upper room, with a sun in every window
    b.box('#b23a24', 3.6, 2.5, 3.6, 0, 3.75, 0, { ao: 0.92 });
    [1, -1].forEach(s =>
      [1, -1].forEach(t => b.cyl(RED_WOOD, 0.13, 0.13, 2.7, s * 2.4, 3.7, t * 2.4, { seg: 8 })),
    );
    [0, Math.PI / 2, -Math.PI / 2].forEach(ry =>
      b.at(0, 5, 0, ry, () => {
        b.cyl('#ffd27a', 0.72, 0.72, 0.06, 0, 0, 1.81, { rx: Math.PI / 2, glow: true, seg: 20 });
        b.torus('#f0b12c', 0.78, 0.09, 0, 0, 1.86, { seg: 24 });
        b.torus('#f0b12c', 0.24, 0.06, 0, 0, 1.88, { seg: 14 });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          b.box('#f0b12c', 0.05, 0.5, 0.05, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 1.87, {
            rz: a + Math.PI / 2 + 0.0001,
            ao: 1,
          });
        }
      }),
    );
    sweptRoof(b, { w: 6.6, d: 6.6, h: 0.95, y: 6.35, lift: 0.7, ridge: 0.7 });
    b.box('#b23a24', 3.4, 0.8, 3.4, 0, 6.9, 0, { ao: 1 });
    sweptRoof(b, { w: 5, d: 5, h: 1.5, y: 7.6, lift: 0.7, ridge: 0.34 });
    // Walls with a moon gate on each side
    [1, -1].forEach(s => {
      b.box('#e3cda6', 3.4, 2, 0.45, s * 4.5, 0, -1.2, { ao: 0.85 });
      b.box('#8a5a44', 3.6, 0.22, 0.8, s * 4.5, 2, -1.2, { ao: 1 });
      archway(b, s * 4.5, 0, -0.94, 1.3, 1.7, '#7a2c1b', '#c99d74');
      colliders.push({ x: x + s * 4.5, z: z - 1.2, hx: 1.7, hz: 0.3 });
      // Doctors' names on stones carried by turtles
      [2.6, 5.2, 7.8].forEach(dz => {
        const px = s * 5.2;
        b.ball('#9aa39f', 0.62, px, 0.28, dz, { s: [1, 0.55, 1.25], seg: 10, rings: 7 });
        b.ball('#9aa39f', 0.2, px, 0.42, dz + 0.85);
        b.box('#8b9591', 0.95, 1.6, 0.22, px, 0.45, dz, { ao: 0.9 });
        b.cyl('#8b9591', 0.475, 0.475, 0.22, px, 2.05, dz, { rx: Math.PI / 2, seg: 16 });
        colliders.push({ x: x + px, z: z + dz, r: 0.7 });
      });
    });
  });
  keepClear(clear, x - 7, z - 5, x + 7, z + 15);
  nameBoard(b, signs, colliders, {
    x: x + 10.6,
    z: HANOI_ROAD - 4,
    text: 'VĂN MIẾU',
    sub: 'Temple of Literature',
  });
  places.push(
    landmark('literature', 'Temple of Literature', x, HANOI_ROAD - 3, [x, z + 8.4], [4.6, 6]),
  );
};

const buildSwordLake = (b, signs, colliders, places, clear, clusters) => {
  const { x, z } = SWORD_LAKE;
  const OLD = '#cbbf9c';
  b.at(x - 4, WATER_Y, z, 0, () => {
    b.cyl('#6c8f3f', 3.6, 4.2, 0.8, 0, -0.3, 0, { seg: 16, ao: 0.8 });
    [
      [5, 3.6, 1.7, 3],
      [3.9, 2.8, 1.5, 3],
      [2.2, 2, 1.4, 1],
    ].reduce((y, [w, d, h, doors]) => {
      b.box(OLD, w, h, d, 0, y, 0, { ao: 0.82 });
      b.box('#a89c78', w + 0.3, 0.16, d + 0.3, 0, y + h, 0, { ao: 1 });
      for (let i = 0; i < doors; i++) {
        archway(b, (i - (doors - 1) / 2) * (w / 3.2), y + 0.15, d / 2, w * 0.17, h * 0.7);
      }
      return y + h + 0.16;
    }, 0.5);
    sweptRoof(b, { w: 2.8, d: 2.6, h: 0.9, y: 5.65, lift: 0.4, ridge: 0.3 });
  });
  // Red Thê Húc bridge to a small temple under a tree
  const from = x + 14.5;
  const to = x + 7;
  const arc = t => [from + (to - from) * t, 0.05 + Math.sin(t * Math.PI) * 0.9];
  for (let i = 0; i < 18; i++) {
    const [px, y] = arc((i + 0.5) / 18);
    b.box('#d8402a', 0.46, 0.12, 1.7, px, y, z, { ao: 1 });
    if (i % 3 === 1) {
      [1, -1].forEach(s => {
        b.box('#d8402a', 0.12, 0.9, 0.12, px, y, z + s * 0.8, { ao: 1 });
        b.cyl('#a82f1e', 0.09, 0.09, 2.4, px, y - 2.4, z + s * 0.6, { seg: 6 });
      });
    }
  }
  [1, -1].forEach(s =>
    b.tube(
      '#d8402a',
      [0, 0.25, 0.5, 0.75, 1].map(t => [arc(t)[0], arc(t)[1] + 0.85, z + s * 0.8]),
      0.06,
      { seg: 14 },
    ),
  );
  b.at(x + 4.6, WATER_Y, z, 0, () => {
    b.cyl('#6c8f3f', 3, 3.6, 1.1, 0, -0.3, 0, { seg: 16, ao: 0.8 });
    b.box('#e8c65a', 2.6, 1.5, 2, 0, 0.8, 0, { ao: 0.9 });
    archway(b, 0, 0.8, 1, 0.8, 1.2, '#7a2c1b');
    sweptRoof(b, { w: 3.7, d: 3, h: 1.1, y: 2.35, lift: 0.45, ridge: 0.5 });
  });
  clusters.push({ x: x + 3.4, y: 2.6, z: z - 1.8, r: 1.5, hex: '#5fa23e' });
  clusters.push({ x: x + 5.4, y: 2.2, z: z - 2.1, r: 1.2, hex: '#79b545' });
  colliders.push({ x: from - 0.9, z, hx: 1, hz: 1 });
  keepClear(clear, x - 18, z - 7, x + 18, z + 9);
  nameBoard(b, signs, colliders, {
    x: x - 14.6,
    z: HANOI_ROAD + 4.6,
    text: 'HỒ GƯƠM',
    sub: 'Hoàn Kiếm Lake',
  });
  places.push(
    landmark('sword-lake', 'Hoàn Kiếm Lake', x - 9, HANOI_ROAD + 1.4, [x - 7, HANOI_ROAD], [4, 4]),
  );
};

const buildBay = (b, signs, colliders, places, clear, clusters, props, rng) => {
  // An arch in the limestone, wide enough to ride through
  const arch = BAY_ARCH;
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const side = Math.cos(a) * 8.2;
    stone(
      b,
      arch.x + (i % 2 ? 0.8 : -0.6),
      Math.sin(a) * 8.6 - 0.6,
      arch.z + side,
      3.3,
      rng,
      i % 2 ? '#b8b3b4' : '#aaa5a8',
    );
    if (i > 1 && i < 9) {
      clusters.push({
        x: arch.x + (rng() - 0.5) * 2,
        y: Math.sin(a) * 8.6 + 1.7,
        z: arch.z + side,
        r: 1.5 + rng() * 0.6,
        hex: i % 2 ? '#4b8f45' : '#6aa543',
      });
    }
  }
  [1, -1].forEach(s => colliders.push({ x: arch.x, z: arch.z + s * 8.4, r: 3.5 }));
  keepClear(clear, arch.x - 9, arch.z - 9, arch.x + 9, arch.z + 9);

  // Two rocks that look like a pair of fighting cocks
  [1, -1].forEach(s => {
    const cock = new THREE.Shape();
    [
      [0.5, 0],
      [0.7, 1.4],
      [1.9, 2.3],
      [2.5, 4],
      [1.9, 3.6],
      [1.2, 3.3],
      [0.4, 3.6],
      [-0.5, 5],
      [-1.1, 5.3],
      [-1.3, 4.7],
      [-1.1, 3.6],
      [-1.2, 2.2],
      [-0.5, 1.2],
      [-0.6, 0],
    ].forEach(([px, py], i) => cock[i ? 'lineTo' : 'moveTo'](px * s, py));
    b.extrude('#a9a3a6', cock, 1.1, BAY.x - 9 + s * 2.1, WATER_Y - 0.6, BAY.z - 27, {
      bevel: 0.3,
      flat: true,
      ao: 0.7,
    });
  });
  [
    [62, 82, 5, 14],
    [72, 72, 6, 20],
    [88, 74, 7, 25],
    [122, 71, 6.5, 22],
    [136, 80, 5, 15],
    [146, 68, 7, 24],
    [160, 84, 6.5, 19],
    [174, 72, 7.5, 26],
    [150, 100, 5.5, 16],
    [168, 106, 7, 22],
    [186, 94, 6, 18],
    [146, 122, 5, 13],
    [164, 134, 7, 19],
    [184, 126, 6, 17],
    [92, 131, 3.4, 7.5],
    [104, 137, 4.2, 9],
    [124, 134, 4.6, 10],
    [140, 148, 6, 15],
    [106, 156, 5, 12],
    [122, 166, 6, 16],
    [150, 172, 6.5, 18],
    [196, 150, 7, 20],
  ].forEach(([x, z, r, h]) => {
    karst(b, clusters, x, z, r, h, rng);
    // Bushes in the cracks of the side you see from the road
    for (let i = 0; i < 6; i++) {
      const turn = 0.3 + ((i + rng() * 0.6) / 6) * 2.5;
      clusters.push({
        x: x + Math.cos(turn) * r * 1.03,
        y: h * (0.22 + rng() * 0.6) - 2,
        z: z + Math.sin(turn) * r * 1.03,
        r: 0.8 + rng() * 0.9,
        hex: i % 2 ? '#4b8f45' : '#6aa543',
      });
    }
  });

  // A wooden pier for the boats
  const px = BAY.x + 17;
  for (let i = 0; i < 16; i++) {
    b.box(i % 2 ? '#b98a56' : '#a87a48', 0.78, 0.16, 3, BAY.x + 10 + i * 0.8, 0.02, BAY.z + 2, {
      ao: 1,
    });
  }
  [0, 4, 8, 12].forEach(dx =>
    [1, -1].forEach(s =>
      b.cyl('#7c5a3c', 0.13, 0.15, 3.4, BAY.x + 10 + dx, -2.6, BAY.z + 2 + s * 1.5, { seg: 7 }),
    ),
  );
  colliders.push({ x: px, z: BAY.z + 2, hx: 0.4, hz: 1.7 });
  [
    [-5, 6],
    [2, 8],
  ].forEach(([dx, dz], i) => {
    props.push({ kind: 'basket', x: BAY.x + dx, z: BAY.z + dz, ry: i });
    colliders.push({ x: BAY.x + dx, z: BAY.z + dz, r: 1.15, loose: true });
  });
  keepClear(clear, BAY.x - 9, BAY.z - 9, BAY.x + 18, BAY.z + 15);
  nameBoard(b, signs, colliders, {
    x: BAY.x - 5.5,
    z: BAY.z - 5.6,
    text: 'VỊNH HẠ LONG',
    sub: 'Hạ Long Bay',
    w: 5.4,
  });
  places.push(landmark('ha-long', 'Hạ Long Bay', BAY.x, BAY.z, [BAY.x, BAY.z], [6, 6]));
};

export const buildNorth = (b, ctx) => {
  const { signs, colliders, places, clear, clusters, props, rng } = ctx;
  buildLongBien(b, colliders);
  places.push(
    landmark(
      'long-bien',
      'Long Biên Bridge',
      LONG_BIEN.x,
      LONG_BIEN.z + LONG_BIEN.half + 4,
      [LONG_BIEN.x, LONG_BIEN.z + LONG_BIEN.half + 5],
      [4, 5],
    ),
  );
  nameBoard(b, signs, colliders, {
    x: LONG_BIEN.x + 6.4,
    z: LONG_BIEN.z + LONG_BIEN.half + 3,
    text: 'CẦU LONG BIÊN',
    sub: 'Long Biên Bridge',
    w: 5.2,
  });
  buildMausoleum(b, signs, colliders, places, clear, rng);
  buildOnePillar(b, signs, colliders, places, clear);
  buildLiterature(b, signs, colliders, places, clear);
  buildSwordLake(b, signs, colliders, places, clear, clusters);
  buildBay(b, signs, colliders, places, clear, clusters, props, rng);
};
