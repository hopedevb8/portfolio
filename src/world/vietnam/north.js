import * as THREE from 'three';
import {
  BAY,
  BAY_ARCH,
  FLAG_POLE,
  HANOI_ROAD,
  LITERATURE,
  LONG_BIEN,
  MAUSOLEUM,
  ONE_PILLAR,
  SWORD_LAKE,
  WARD,
  WATER_Y,
  bridgeHeight,
} from '../layout';
import { karst, palm, stone, tree } from '../nature';
import { rest } from '../pace';
import { TEXT } from '../signs';
import {
  RED_WOOD,
  archway,
  deckNorth,
  flare,
  keepClear,
  landmark,
  lotus,
  nameBoard,
  railing,
  sweptRoof,
  taper,
} from './parts';
import { buildFence } from './ward';

// What each place is built of, by colour
const IRONWORK = {
  '#6f5a4e': 'iron',
  '#8a5a3f': 'iron',
  '#5c4636': 'wood',
  '#7f8088': 'wood',
  '#777881': 'wood',
  '#b9ad97': 'block',
  '#cbbfa8': 'block',
};
const GRANITE = {
  '#a5aaa9': 'slab',
  '#8f9596': 'slab',
  '#7b8183': 'slab',
  '#86402f': 'slab',
  '#8a3f22': 'wood',
};
const PAGODA = {
  '#5a3325': 'wood',
  '#47281d': 'wood',
  '#9c2f1d': 'wood',
  '#dcd5c6': 'paint',
  '#b4aca0': 'block',
  '#a8705a': 'brick',
  '#a9735a': 'brick',
  '#9c674f': 'brick',
};
const TEMPLE = {
  '#e3ddcf': 'paint',
  '#cbc3b1': 'paint',
  '#a8301f': 'wood',
  '#7c2217': 'wood',
  '#a97a62': 'brick',
  '#b5866c': 'brick',
  '#8b9591': 'rock',
  '#9aa39f': 'rock',
};
const LAKESIDE = {
  '#b3ab95': 'plaster',
  '#857d6a': 'plaster',
  '#dcd6c6': 'plaster',
  '#d9b25a': 'plaster',
  '#d8402a': 'wood',
  '#7c2217': 'wood',
  '#8f2f1c': 'wood',
};
const BAYSIDE = {
  '#a5a49c': 'rock',
  '#9a9a93': 'rock',
  '#dcd8c6': 'rock',
  '#b98a56': 'wood',
  '#a87a48': 'wood',
  '#7c5a3c': 'wood',
};

/** The old iron bridge over the Red River. */
const buildLongBien = (b, signs, colliders) => {
  const { x, z, half, width } = LONG_BIEN;
  const [STEEL, RUST] = ['#6f5a4e', '#8a5a3f'];
  deckNorth(b, LONG_BIEN, 34, ['#7f8088', '#777881']);
  // The top line climbs in a straight slope to a peak over each pier, as a cantilever does
  const BAYS = 16;
  const at = i => z - half + (i / BAYS) * half * 2;
  const foot = i => Math.max(0, bridgeHeight(x, at(i)));
  const top = i => foot(i) + 1.7 + 2.9 * (1 - Math.abs((((i / BAYS) * 2) % 1) * 2 - 1));
  // The railway down the middle; everyone else keeps to the sides
  for (let i = 0; i < 44; i++) {
    const at0 = z - half + ((i + 0.5) / 44) * half * 2;
    const y = Math.max(0, bridgeHeight(x, at0)) + 0.01;
    b.box('#5c4636', 1.7, 0.05, 0.24, x, y, at0, { ao: 1 });
  }
  [0.52, -0.52].forEach(dx =>
    b.tube(
      '#a9a5a2',
      Array.from({ length: 13 }, (_, i) => {
        const at0 = z - half + (i / 12) * half * 2;
        return [x + dx, Math.max(0, bridgeHeight(x, at0)) + 0.06, at0];
      }),
      0.045,
      { seg: 26, sides: 4 },
    ),
  );
  [1, -1].forEach(s => {
    const px = x + s * (width / 2 + 0.05);
    const bar = (i, y0, j, y1, r, hex = STEEL) =>
      b.tube(
        hex,
        [
          [px, y0, at(i)],
          [px, y1, at(j)],
        ],
        r,
        { seg: 1, sides: 4 },
      );
    for (let i = 0; i < BAYS; i++) {
      bar(i, foot(i) + 0.1, i + 1, foot(i + 1) + 0.1, 0.13);
      bar(i, top(i), i + 1, top(i + 1), 0.14, i % 3 ? STEEL : RUST);
      bar(i, i % 2 ? top(i) : foot(i), i + 1, i % 2 ? foot(i + 1) : top(i + 1), 0.085, RUST);
      bar(i, i % 2 ? foot(i) : top(i), i + 1, i % 2 ? top(i + 1) : foot(i + 1), 0.05);
      // Looped iron along the footway
      const mid = (at(i) + at(i + 1)) / 2;
      b.torus(RUST, 0.42, 0.03, px - s * 0.12, (foot(i) + foot(i + 1)) / 2 + 0.55, mid, {
        ry: Math.PI / 2,
        seg: 12,
        rings: 4,
      });
    }
    for (let i = 0; i <= BAYS; i++) {
      bar(i, foot(i), i, top(i), i % 8 === 4 ? 0.17 : 0.09);
    }
    colliders.push({ x: px, z, hx: 0.12, hz: half });
  });
  // Braces overhead where the trusses are tallest
  [4, 12].forEach(i => {
    const y = top(i) - 0.15;
    [0, -1.1].forEach(dy => b.box(STEEL, width + 0.2, 0.18, 0.18, x, y + dy, at(i), { ao: 1 }));
    [1, -1].forEach(s =>
      [0, 1, 2].forEach(k =>
        b.tube(
          STEEL,
          [
            [x + (k - 1.5) * 2, y - (s > 0 ? 1 : 0), at(i)],
            [x + (k - 0.5) * 2, y - (s > 0 ? 0 : 1), at(i)],
          ],
          0.05,
          { seg: 1, sides: 4 },
        ),
      ),
    );
  });
  // Piers of dressed stone under each peak
  [-half / 2, half / 2].forEach(dz => {
    const y = bridgeHeight(x, z + dz);
    flare(b, '#b9ad97', [width * 1.1, 2.6], [width * 0.95, 1.8], 4, x, y - 4.4, z + dz, {
      ao: 0.7,
    });
    b.box('#cbbfa8', width * 1.02, 0.35, 2.1, x, y - 0.6, z + dz, { ao: 1 });
  });
  // The makers' plate on the first post, as on the real bridge
  signs.add({
    text: 'DAYDÉ & PILLÉ',
    w: 1.5,
    h: 0.8,
    bg: '#5b4a40',
    fg: '#f0dfc0',
    draw: (ctx, w, h, fit) => {
      ['1899 – 1902', 'DAYDÉ & PILLÉ', 'PARIS'].forEach((line, i) => {
        fit(ctx, line, TEXT, 700, h * 0.24, w * 0.86);
        ctx.fillText(line, w / 2, h * (0.26 + i * 0.27));
      });
    },
    position: [x + width / 2 + 0.05, 1.3, z + half + 0.12],
  });
};

/** A street lamp of the kind that stands round Ba Đình square: a crown of white globes. */
const globeLamp = (b, x, z) => {
  b.cyl('#dfe3e2', 0.09, 0.16, 6.4, x, 0, z, { seg: 8 });
  b.cyl('#c9cdca', 0.4, 0.5, 0.35, x, 0, z, { seg: 8 });
  const globe = (px, y, pz) =>
    b.ball('#fff3d0', 0.27, px, y, pz, { glow: true, seg: 10, rings: 8, ao: 1 });
  [
    [6, 0.95, 6],
    [6.75, 0.55, 4],
  ].forEach(([y, r, n]) => {
    b.torus('#dfe3e2', r, 0.035, x, y - 0.28, z, { rx: Math.PI / 2, seg: 18, rings: 5 });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      globe(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
    }
  });
  globe(x, 7.3, z);
};

const buildMausoleum = (b, signs, colliders, places, clear, clusters, rng) => {
  const { x, z } = MAUSOLEUM;
  const [LIGHT, GREY, DARK] = ['#a5aaa9', '#8f9596', '#7b8183'];
  b.at(x, 0, z, 0, () => {
    // Three broad steps of granite, each one set back from the last
    b.box(DARK, 27, 1.9, 17, 0, 0, 0, { ao: 0.88 });
    b.box(GREY, 21.4, 1.5, 14, 0, 1.9, 0, { ao: 0.92 });
    b.box(LIGHT, 17, 1.1, 11.8, 0, 3.4, 0, { ao: 0.95 });
    // The chamber, faced with dark red marble, behind square columns
    b.box('#86402f', 12.2, 4.9, 7.8, 0, 4.5, 0, { ao: 0.86 });
    const column = (px, pz, w = 0.86) => {
      b.box(LIGHT, w, 4.9, w, px, 4.5, pz, { ao: 0.92 });
    };
    for (let i = 0; i < 6; i++) {
      const px = (i - 2.5) * 2.62;
      const corner = i === 0 || i === 5;
      [1, -1].forEach(s => column(px, s * 4.6, corner ? 1.1 : 0.86));
    }
    [-2.7, -0.9, 0.9, 2.7].forEach(pz => [1, -1].forEach(s => column(s * 6.55, pz, 0.8)));
    // The roof leans outwards as it rises, with a smaller step on top
    b.box(GREY, 14.6, 0.3, 10.7, 0, 9.4, 0, { ao: 1 });
    flare(b, LIGHT, [14.8, 10.9], [17, 13.1], 1.9, 0, 9.7, 0, { ao: 0.94 });
    b.box(GREY, 17.1, 0.16, 13.2, 0, 11.55, 0, { ao: 1 });
    b.box(LIGHT, 11.8, 0.75, 8.6, 0, 11.7, 0, { ao: 1 });
    // The door at the foot, with its dark porch and red carpet
    b.box('#3a3f42', 4.6, 1.75, 0.2, 0, 0, 8.46, { ao: 1 });
    b.box('#8a3f22', 1.5, 1.6, 0.16, 0, 0, 8.54, { ao: 1 });
    b.box('#5f2a17', 0.05, 1.5, 0.2, 0, 0.02, 8.56, { ao: 1 });
    [1, -1].forEach(s => b.box(LIGHT, 0.4, 1.9, 0.5, s * 2.4, 0, 8.6, { ao: 1 }));
    b.box('#a8322a', 1.5, 0.05, 1.9, 0, 0.02, 9.5, { ao: 1 });
    // The guard of honour
    [1, -1].forEach(s => {
      b.add(new THREE.CapsuleGeometry(0.17, 0.72, 3, 10), '#ffffff', s * 1.35, 0.62, 9.2);
      b.box('#c0392b', 0.36, 0.07, 0.36, s * 1.35, 0.6, 9.2, { ao: 1 });
      b.ball('#efbd97', 0.13, s * 1.35, 1.28, 9.2);
      b.cyl('#ffffff', 0.18, 0.16, 0.1, s * 1.35, 1.34, 9.2, { ao: 1 });
    });
    // Clipped shrubs in a row along the front
    [-11.6, -9.4, -7.2, -5, 5, 7.2, 9.4, 11.6].forEach((px, i) => {
      b.cyl('#a5573a', 0.42, 0.32, 0.4, px, 0, 9.4, { seg: 10 });
      b.ball(i % 2 ? '#3f7f3c' : '#4b8f45', 0.55, px, 0.82, 9.4, { seg: 9, rings: 7, ao: 0.7 });
    });
  });
  signs.add({
    text: 'CHỦ TỊCH HỒ CHÍ MINH',
    w: 9.4,
    h: 1.7,
    fg: '#6d1f1f',
    draw: (ctx, w, h, fit) => {
      fit(ctx, 'CHỦ TỊCH', TEXT, 700, h * 0.28, w * 0.5);
      ctx.fillText('CHỦ TỊCH', w / 2, h * 0.32);
      fit(ctx, 'HỒ-CHÍ-MINH', TEXT, 700, h * 0.5, w * 0.96);
      ctx.fillText('HỒ-CHÍ-MINH', w / 2, h * 0.82);
    },
    rx: 0.524,
    position: [x, 10.66, z + 6.05],
  });
  colliders.push({ x, z, hx: 13.6, hz: 8.6 });
  buildFence(b, colliders);
  // The flagpole on the square
  const pole = FLAG_POLE;
  b.cyl('#eef1f3', 0.07, 0.15, pole.h, pole.x, 0, pole.z);
  b.ball('#f0c64a', 0.16, pole.x, pole.h + 0.1, pole.z, { seg: 8, rings: 6 });
  b.cyl(GREY, 1.25, 1.4, 0.3, pole.x, 0, pole.z, { seg: 20 });
  b.cyl(LIGHT, 0.7, 0.8, 0.6, pole.x, 0, pole.z, { seg: 20 });
  [-11.6, 11.6].forEach(dx => globeLamp(b, x + dx, z + 12.6));
  // Bamboo at both sides, and palms behind
  [-15.2, 15.2].forEach(dx => {
    [-4, 0, 4].forEach(dz => tree(b, clusters, x + dx, z + dz, rng, 'bamboo'));
    palm(b, x + dx, z + 8.4, rng);
    palm(b, x + dx * 0.94, z - 8.2, rng);
  });
  keepClear(clear, WARD.x - WARD.hx, WARD.z - WARD.hz, WARD.x + WARD.hx, HANOI_ROAD);
  nameBoard(b, signs, colliders, {
    x: x + 19.6,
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
  const [WOOD, DARK, WHITE] = ['#5a3325', '#47281d', '#dcd5c6'];
  b.at(x, 0, z, 0, () => {
    b.cyl('#b4aca0', 0.92, 0.98, 4.6, 0, WATER_Y - 1.4, 0, { ao: 0.72, seg: 20 });
    // Curved timbers spring from the pillar to carry the floor
    [1, -1].forEach(s =>
      [1, -1].forEach(t => {
        [
          [s * 2.1, t * 0.72],
          [s * 0.72, t * 2.1],
        ].forEach(([ex, ez]) => {
          const [fx, fz] = [ex / 2.1, ez / 2.1];
          taper(
            b,
            DARK,
            [
              [fx * 0.95, 0.5, fz * 0.95],
              [fx * 1.35, 1, fz * 1.35],
              [fx * 1.95, 1.75, fz * 1.95],
              [ex * 1.08, 3.05, ez * 1.08],
            ],
            [0.16, 0.2, 0.2, 0.17],
            { sides: 4, seg: 7 },
          );
        });
        b.box(DARK, 0.26, 1.5, 0.26, s * 2.1, 2, t * 2.1, { ao: 1 });
      }),
    );
    [1, -1].forEach(s => {
      b.box(DARK, 5, 0.24, 0.24, 0, 2.5, s * 0.72, { ao: 1 });
      b.box(DARK, 0.24, 0.24, 5, s * 0.72, 2.74, 0, { ao: 1 });
    });
    // One small square room behind an open gallery
    b.box(DARK, 5.2, 0.22, 5.2, 0, 3.05, 0, { ao: 1 });
    b.box(WOOD, 3, 2, 3, 0, 3.27, 0, { ao: 0.85 });
    b.box('#ffc65c', 1.5, 1.5, 0.1, 0, 3.3, 1.5, { glow: true, ao: 1 });
    [1, -1].forEach(s => b.box('#9c2f1d', 0.72, 1.6, 0.08, s * 1.08, 3.3, 1.56, { ao: 1 }));
    b.box('#b5882f', 1.7, 0.36, 0.1, 0, 4.86, 1.58, { ao: 1 });
    for (let i = 0; i < 4; i++) {
      [1, -1].forEach(s => {
        const p = (i - 1.5) * 1.5;
        b.cyl(WOOD, 0.1, 0.11, 2.2, p, 3.2, s * 2.35, { seg: 8 });
        b.cyl(WOOD, 0.1, 0.11, 2.2, s * 2.35, 3.2, p, { seg: 8 });
      });
    }
    railing(b, WOOD, [-2.4, -2.4], [2.4, -2.4], 3.25, 0.62, 16, { post: 0.05 });
    [1, -1].forEach(s => {
      railing(b, WOOD, [s * 2.4, -2.4], [s * 2.4, 2.4], 3.25, 0.62, 16, { post: 0.05 });
      railing(b, WOOD, [s * 2.4, 2.4], [s * 0.95, 2.4], 3.25, 0.62, 5, { post: 0.05 });
      // Tassels hung from the eaves
      ['#f3d9a0', '#d8573c'].forEach((hex, k) =>
        b.cyl(hex, 0.07, 0.1, 0.75, s * (1.1 + k * 1.3), 4.5, 2.85, { seg: 6, ao: 1 }),
      );
    });
    sweptRoof(b, { w: 6.9, d: 6.5, h: 2.7, y: 5.35, lift: 1.05, ridge: 0.5, gable: 0.5 });
    // Two dragons and the moon on the ridge
    b.cyl('#cfc4ae', 0.3, 0.3, 0.1, 0, 8.45, 0, { rx: Math.PI / 2, seg: 14 });
    [1, -1].forEach(s =>
      taper(
        b,
        '#cfc4ae',
        [
          [s * 0.5, 8.35, 0],
          [s * 0.8, 8.6, 0],
          [s * 1.15, 8.25, 0],
          [s * 1.6, 8.45, 0],
        ],
        [0.05, 0.12, 0.11, 0.05],
        { sides: 5, seg: 8 },
      ),
    );
    // Thirteen steps between whitewashed walls
    for (let i = 0; i < 13; i++) {
      const y = 3.05 - i * 0.235;
      b.box(i % 2 ? '#a9735a' : '#9c674f', 1.7, y + 1.3, 0.42, 0, -1.3, 2.8 + i * 0.4, { ao: 0.8 });
    }
    [1, -1].forEach(s => {
      b.extrude(
        WHITE,
        [
          [-2.5, -1.4],
          [-8, -1.4],
          [-8, 0.75],
          [-3.7, 3.55],
          [-2.5, 3.55],
        ],
        0.34,
        s * 1.02,
        0,
        0,
        { ry: Math.PI / 2, ao: 0.82 },
      );
      [
        [2.7, 3.55, 0.7],
        [8, 0.4, 0.75],
      ].forEach(([pz, y, h]) => {
        b.box(WHITE, 0.46, h, 0.46, s * 1.02, y, pz, { ao: 0.95 });
        b.box('#c2b9a6', 0.56, 0.12, 0.56, s * 1.02, y + h, pz, { ao: 1 });
      });
      // Pots of frangipani where the stairs begin
      b.cyl('#8c4630', 0.34, 0.24, 0.42, s * 1.02, 4.37, 2.7, { seg: 9 });
      b.ball('#5fa23e', 0.4, s * 1.02, 4.95, 2.7, { seg: 8, rings: 6 });
    });
    // The square pond: brick banks, white posts and green glazed tiles between them
    const wall = (w, d, px, pz) => {
      const along = Math.max(w, d);
      const flat = w > d;
      b.box('#a8705a', w, 1.6, d, px, -1.7, pz, { ao: 0.7 });
      b.box(WHITE, w + 0.06, 0.16, d + 0.14, px, -0.1, pz, { ao: 1 });
      b.box('#2f7d64', flat ? w : 0.12, 0.46, flat ? 0.12 : d, px, 0.06, pz, { ao: 0.9 });
      b.box(WHITE, w + 0.06, 0.14, d + 0.14, px, 0.5, pz, { ao: 1 });
      const n = Math.max(1, Math.round(along / 1.9));
      for (let i = 0; i <= n; i++) {
        const t = (i / n - 0.5) * (along - 0.3);
        b.box(WHITE, 0.34, 0.84, 0.34, px + (flat ? t : 0), -0.1, pz + (flat ? 0 : t), { ao: 1 });
      }
      colliders.push({ x: x + px, z: z + pz, hx: w / 2, hz: d / 2 });
    };
    wall(15.8, 0.34, 0, -7.8);
    [1, -1].forEach(s => {
      wall(0.34, 15.8, s * 7.8, 0);
      wall(6.7, 0.34, s * 4.55, 7.8);
    });
    colliders.push({ x, z: z + 7.4, hx: 1.2, hz: 0.8 });
    // Lotus
    for (let i = 0; i < 44; i++) {
      const [lx, lz] = [((i * 37) % 13) - 6 + ((i * 7) % 5) * 0.12, ((i * 17) % 13) - 6];
      if (Math.abs(lx) > 1.9 || lz < -1.5) {
        const r = 0.34 + ((i * 3) % 5) * 0.06;
        b.cyl(['#4f9a57', '#6bb35f', '#7fbe62'][i % 3], r, 0.16, 0.08, lx, -0.84, lz, {
          seg: 9,
          ao: 1,
        });
        if (i % 6 === 0) {
          lotus(b, lx, -0.5, lz, 0.3);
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
  const [LIME, RED, DEEP] = ['#e3ddcf', '#a8301f', '#7c2217'];
  const DARK_TILES = ['#6f5a50', '#5f4c44'];
  b.at(x, 0, z, 0, () => {
    // Four square pillars, whitewashed and carved with clouds
    [1, -1].forEach(s =>
      [1, -1].forEach(t => {
        const [px, pz] = [s * 2.2, t * 2.2];
        b.box(LIME, 1.05, 3.6, 1.05, px, 0, pz, { ao: 0.8 });
        b.box('#cbc3b1', 1.25, 0.28, 1.25, px, 0, pz, { ao: 1 });
        b.box('#cbc3b1', 0.7, 2.7, 1.09, px, 0.5, pz, { ao: 0.95 });
        b.box('#cbc3b1', 1.09, 2.7, 0.7, px, 0.5, pz, { ao: 0.95 });
        colliders.push({ x: x + px, z: z + pz, hx: 0.55, hz: 0.55 });
      }),
    );
    b.box(DEEP, 5.6, 0.22, 5.6, 0, 3.6, 0, { ao: 1 });
    b.box(RED, 6.2, 0.3, 6.2, 0, 3.82, 0, { ao: 1 });
    b.box('#d9a63a', 6.24, 0.07, 6.24, 0, 3.93, 0, { ao: 1 });
    [1, -1].forEach(s => {
      railing(b, RED, [-3, s * 3], [3, s * 3], 4.1, 0.72, 18, { post: 0.06, rail: 0.1 });
      railing(b, RED, [s * 3, -3], [s * 3, 3], 4.1, 0.72, 18, { post: 0.06, rail: 0.1 });
      [1, -1].forEach(t => {
        b.box(RED, 0.18, 0.95, 0.18, s * 3, 4.1, t * 3, { ao: 1 });
        b.cyl(DEEP, 0.13, 0.13, 2.95, s * 2.2, 4.1, t * 2.2, { seg: 8 });
      });
    });
    // The red upper room: a round window on each side, its rays reaching out to the frame
    b.box(RED, 3.5, 2.9, 3.5, 0, 4.1, 0, { ao: 0.92 });
    [0, Math.PI / 2, -Math.PI / 2, Math.PI].forEach(ry =>
      b.at(0, 5.6, 0, ry, () => {
        b.box(DEEP, 2.3, 2.2, 0.06, 0, -1.1, 1.75, { ao: 1 });
        b.cyl('#ffc65c', 0.72, 0.72, 0.06, 0, 0, 1.78, { rx: Math.PI / 2, glow: true, seg: 24 });
        b.torus('#d9a63a', 0.76, 0.08, 0, 0, 1.84, { seg: 28 });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
          const far = Math.min(1.12 / Math.abs(Math.cos(a)), 1.06 / Math.abs(Math.sin(a)), 1.4);
          const mid = (0.78 + far) / 2;
          b.box('#d9a63a', far - 0.78, 0.05, 0.05, Math.cos(a) * mid, Math.sin(a) * mid, 1.83, {
            rz: a + 0.0001,
            ao: 1,
          });
        }
        [1, -1].forEach(s => b.box('#d9a63a', 0.07, 2.1, 0.05, s * 1.46, -1.05, 1.77, { ao: 1 }));
      }),
    );
    // Two roofs, one above the other: eight corners in all
    sweptRoof(b, {
      w: 6.5,
      d: 6.5,
      h: 1.1,
      y: 6.95,
      lift: 0.8,
      ridge: 0.66,
      tiles: DARK_TILES,
    });
    b.box(RED, 3.7, 0.75, 3.7, 0, 7.6, 0, { ao: 1 });
    [1, -1].forEach(s => b.box('#d9a63a', 2.6, 0.24, 0.05, 0, 7.95, s * 1.88, { ao: 1 }));
    sweptRoof(b, {
      w: 5.5,
      d: 5.1,
      h: 1.7,
      y: 8.3,
      lift: 0.75,
      ridge: 0.5,
      gable: 0.55,
      tiles: DARK_TILES,
      plaster: LIME,
    });
    b.ball('#d8402a', 0.34, 0, 2.95, 0, { glow: true, s: [1, 0.85, 1], seg: 12, rings: 8 });
    b.cyl('#3a2a1c', 0.02, 0.02, 0.4, 0, 3.22, 0, { seg: 5 });
    // Old brick walls with a gate on each side
    [1, -1].forEach(s => {
      for (let i = 0; i < 6; i++) {
        b.box(i % 2 ? '#a97a62' : '#b5866c', 3.4, 0.34, 0.45, s * 4.6, i * 0.34, -1.2, {
          ao: 0.95,
        });
      }
      b.box('#6f5a50', 3.6, 0.22, 0.8, s * 4.6, 2, -1.2, { ao: 1 });
      archway(b, s * 4.6, 0, -0.94, 1.3, 1.7, DEEP, LIME);
      colliders.push({ x: x + s * 4.6, z: z - 1.2, hx: 1.7, hz: 0.3 });
      // Doctors' names on stones carried by turtles
      [2.6, 5.2, 7.8].forEach(dz => {
        const px = s * 5.2;
        b.ball('#9aa39f', 0.62, px, 0.28, dz, { s: [1, 0.55, 1.25], seg: 10, rings: 7 });
        b.ball('#9aa39f', 0.2, px, 0.42, dz + 0.85);
        b.box('#8b9591', 0.95, 1.6, 0.22, px, 0.45, dz, { ao: 0.9 });
        b.cyl('#8b9591', 0.475, 0.475, 0.22, px, 2.05, dz, { rx: Math.PI / 2, seg: 16 });
        b.box('#76817d', 0.8, 0.05, 0.02, px, 1.95, dz + 0.11, { ao: 1 });
        b.torus('#76817d', 0.2, 0.025, px, 2.2, dz + 0.11, { seg: 14, rings: 4 });
        for (let k = 0; k < 7; k++) {
          for (let n = 0; n < 9; n++) {
            const cut = 0.05 + ((k * 5 + n * 3) % 4) * 0.02;
            b.box('#68726f', 0.045, cut, 0.02, px + (k - 3) * 0.11, 0.62 + n * 0.14, dz + 0.11, {
              ao: 1,
            });
          }
        }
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
  const [OLD, STAIN] = ['#b3ab95', '#857d6a'];
  b.at(x - 4, WATER_Y, z, 0, () => {
    b.cyl('#8a9a44', 3.9, 4.6, 0.8, 0, -0.3, 0, { seg: 18, ao: 0.8 });
    b.box(STAIN, 6.6, 0.3, 4.9, 0, 0.4, 0, { ao: 0.9 });
    // Tháp Rùa: two storeys of pointed arches, a small third, and a curled roof
    const storey = (w, d, h, y, front, side) => {
      flare(b, OLD, [w, d], [w - 0.12, d - 0.12], h, 0, y, 0, { ao: 0.74 });
      const row = (n, wide, depth) => {
        for (let i = 0; i < n; i++) {
          const mid = i === (n - 1) / 2;
          const px = (i - (n - 1) / 2) * (wide / (n + 0.35));
          archway(
            b,
            px,
            y + 0.12,
            depth,
            wide * (mid ? 0.19 : 0.13),
            h * (mid ? 0.76 : 0.62),
            '#1f1a18',
            null,
            true,
          );
        }
        for (let i = 0; i <= n; i++) {
          const px = (i / n - 0.5) * (wide - 0.3);
          b.box(STAIN, 0.16, h, 0.1, px, y, depth, { ao: 1 });
        }
      };
      [0, Math.PI].forEach(ry => b.at(0, 0, 0, ry, () => row(front, w, d / 2)));
      [1, -1].forEach(s => b.at(0, 0, 0, (s * Math.PI) / 2, () => row(side, d, w / 2)));
    };
    const terrace = (w, d, y) => {
      b.box(STAIN, w + 0.5, 0.18, d + 0.5, 0, y, 0, { ao: 1 });
      [1, -1].forEach(s => {
        const [ex, ez] = [w / 2 + 0.1, d / 2 + 0.1];
        railing(b, OLD, [-ex, s * ez], [ex, s * ez], y + 0.16, 0.42, 12, { cap: STAIN });
        railing(b, OLD, [s * ex, -ez], [s * ex, ez], y + 0.16, 0.42, 8, { cap: STAIN });
        [1, -1].forEach(t => b.box(OLD, 0.24, 0.6, 0.24, s * ex, y + 0.16, t * ez, { ao: 1 }));
      });
    };
    storey(5.8, 4.1, 2.2, 0.7, 3, 3);
    terrace(5.8, 4.1, 2.9);
    storey(4.9, 3.3, 1.9, 3.05, 3, 2);
    terrace(4.9, 3.3, 4.95);
    storey(2.9, 2.3, 1.15, 5.1, 1, 1);
    const tiles = ['#8b8370', '#79715f'];
    sweptRoof(b, { w: 3.7, d: 3.1, h: 0.45, y: 6.2, lift: 0.3, ridge: 0.7, tiles, crest: OLD });
    b.box(OLD, 2.2, 0.62, 1.7, 0, 6.6, 0, { ao: 0.9 });
    b.cyl('#1f1a18', 0.2, 0.2, 0.06, 0, 6.92, 0.86, { rx: Math.PI / 2, seg: 14 });
    sweptRoof(b, { w: 2.9, d: 2.4, h: 0.6, y: 7.2, lift: 0.5, ridge: 0.55, tiles, crest: OLD });
    // Reeds round the foot
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const r = 3.7 + (i % 3) * 0.16;
      b.cyl(i % 2 ? '#9aa84a' : '#7f9640', 0, 0.12, 0.7, Math.cos(a) * r, 0.3, Math.sin(a) * r, {
        seg: 4,
      });
    }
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
    b.cyl('#6c8f3f', 3.4, 4, 1.1, 0, -0.3, 0, { seg: 18, ao: 0.8 });
    // Đắc Nguyệt Lâu, the gate at the end of the bridge, with its round window
    const [LIME, DEEP] = ['#dcd6c6', '#7c2217'];
    b.at(1.9, 0.75, 0, Math.PI / 2, () => {
      b.box(LIME, 2.5, 1.9, 0.9, 0, 0, 0, { ao: 0.85 });
      archway(b, 0, 0, 0.44, 0.95, 1.35, '#3a2a24', '#b8ad97');
      [1, -1].forEach(s => {
        b.box(LIME, 0.34, 2.5, 0.34, s * 1.75, 0, 0.1, { ao: 0.9 });
        b.box(LIME, 0.8, 1.4, 0.3, s * 1.35, 0, 0.1, { ao: 0.9 });
        b.box('#4f86b8', 0.42, 0.8, 0.06, s * 1.4, 0.35, 0.28, { ao: 1 });
        b.box('#b5342a', 0.16, 1.3, 0.06, s * 0.92, 0.25, 0.48, { ao: 1 });
      });
      sweptRoof(b, { w: 3.1, d: 1.7, h: 0.4, y: 1.95, lift: 0.3, ridge: 0.7 });
      b.box(LIME, 1.9, 1, 0.8, 0, 2.3, 0, { ao: 0.95 });
      b.cyl(DEEP, 0.32, 0.32, 0.06, 0, 2.8, 0.42, { rx: Math.PI / 2, seg: 18 });
      b.torus('#b8ad97', 0.33, 0.05, 0, 2.8, 0.44, { seg: 18, rings: 5 });
      sweptRoof(b, { w: 2.8, d: 1.7, h: 0.75, y: 3.35, lift: 0.4, ridge: 0.55 });
    });
    // Ngọc Sơn temple behind it
    b.box('#d9b25a', 2.6, 1.4, 2.4, -0.9, 0.75, 0.2, { ao: 0.88 });
    [-0.7, 0, 0.7].forEach(dx => b.box(DEEP, 0.48, 1.1, 0.06, -0.9 + dx, 0.8, 1.42, { ao: 1 }));
    [-1.15, -0.38, 0.38, 1.15].forEach(dx =>
      b.cyl(RED_WOOD, 0.07, 0.07, 1.4, -0.9 + dx, 0.75, 1.75, { seg: 7 }),
    );
    sweptRoof(b, {
      w: 3.6,
      d: 3.9,
      h: 1.4,
      x: -0.9,
      y: 2.15,
      z: 0.2,
      lift: 0.4,
      ridge: 0.8,
      gable: 0.4,
    });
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

  // Trống Mái: two rocks on narrow feet, facing each other like a cock and a hen
  const COCKS = { x: BAY.x - 4, z: BAY.z - 23, s: 1.35 };
  const rock = (points, radii, hex) =>
    taper(
      b,
      hex,
      points.map(([px, py]) => [COCKS.x + px * COCKS.s, WATER_Y - 1 + py * COCKS.s, COCKS.z]),
      radii.map(r => (Array.isArray(r) ? r.map(n => n * COCKS.s) : r * COCKS.s)),
      { sides: 11, seg: 13, rough: 0.3, rng, ao: 0.7 },
    );
  rock(
    [
      [-3, 0],
      [-3, 1.2],
      [-3.5, 3],
      [-3.2, 5],
      [-2, 6.7],
      [-1.5, 7.6],
    ],
    [
      [1.7, 1.4],
      [1.4, 1.2],
      [2.5, 1.9],
      [2.4, 1.9],
      [1.5, 1.4],
      [0.7, 0.8],
    ],
    '#a5a49c',
  );
  rock(
    [
      [3, 0],
      [3.2, 1.2],
      [2.7, 3],
      [2.3, 5],
      [1.5, 6.4],
      [0.9, 7.2],
    ],
    [
      [1.8, 1.4],
      [1.2, 1.1],
      [1.9, 1.6],
      [1.8, 1.5],
      [1.3, 1.1],
      [0.5, 0.6],
    ],
    '#9a9a93',
  );
  // The beak
  rock(
    [
      [1.4, 6.1],
      [0.4, 6],
      [-0.2, 5.5],
    ],
    [0.7, 0.45, 0.1],
    '#9a9a93',
  );
  [
    [-2.2, 7, 0.9],
    [-3.4, 5.9, 0.75],
    [1.9, 6.6, 0.8],
    [3.2, 4.9, 0.6],
  ].forEach(([dx, y, r]) =>
    clusters.push({
      x: COCKS.x + dx * COCKS.s,
      y: WATER_Y - 1 + y * COCKS.s,
      z: COCKS.z + 0.5,
      r: r * COCKS.s,
      hex: '#4b8f45',
    }),
  );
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

export const buildNorth = async (b, ctx) => {
  const { signs, colliders, places, clear, clusters, props, rng } = ctx;
  await rest();
  b.wear(IRONWORK, () => buildLongBien(b, signs, colliders));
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
  await rest();
  b.wear(GRANITE, () => buildMausoleum(b, signs, colliders, places, clear, clusters, rng));
  await rest();
  b.wear(PAGODA, () => buildOnePillar(b, signs, colliders, places, clear));
  await rest();
  b.wear(TEMPLE, () => buildLiterature(b, signs, colliders, places, clear));
  await rest();
  b.wear(LAKESIDE, () => buildSwordLake(b, signs, colliders, places, clear, clusters));
  await rest();
  b.wear(BAYSIDE, () => buildBay(b, signs, colliders, places, clear, clusters, props, rng));
};
