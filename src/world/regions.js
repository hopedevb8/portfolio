import * as THREE from 'three';
import { Builder } from './builder';
import {
  BOWLING,
  DRAGON,
  FAIR,
  LIGHTHOUSE,
  LOTUS,
  PAGODA,
  RAIL_Z,
  RED_BRIDGE,
  SUMMIT,
  bridgeHeight,
  groundHeight,
  landHeight,
} from './layout';
import { lounger, table, umbrella } from './loose';
import { karst } from './nature';
import { rest } from './pace';
import { awning, buildBuffalo, lampPost, tiledRoof } from './town';

const WOOD = '#9a6a3c';
const STREET = s => RED_BRIDGE.z + s * 3.6;

const deck = (b, { x, z, half, width }, n, colors) => {
  for (let i = 0; i < n; i++) {
    const at = x - half + ((i + 0.5) / n) * half * 2;
    const slope = Math.atan2(bridgeHeight(at + 0.2, z) - bridgeHeight(at - 0.2, z), 0.4) || 0;
    b.box(
      colors[i % colors.length],
      (half * 2) / n + 0.02,
      0.24,
      width,
      at,
      bridgeHeight(at, z) - 0.12,
      z,
      { rz: slope + 0.0001, ao: 1 },
    );
  }
};

/** The bridge with a dragon on it, after the one in Da Nang. Returns where the fire comes out. */
const buildDragon = (b, colliders) => {
  const { x, z, half, width } = DRAGON;
  deck(b, DRAGON, 40, ['#7d879a']);
  for (let i = 0; i < 20; i++) {
    const at = x - half + 1 + i * 2;
    b.box('#fbeecb', 1, 0.02, 0.14, at, bridgeHeight(at, z) + 0.02, z, { rz: 0.0001, ao: 1 });
  }
  [1, -1].forEach(s => {
    const line = Array.from({ length: 15 }, (_, i) => {
      const at = x - half + 0.1 + (i / 14) * (half * 2 - 0.2);
      const y = Math.max(0, bridgeHeight(at, z));
      b.box('#eef1f3', 0.16, 0.95, 0.16, at, y, z + s * (width / 2 - 0.1), { ao: 1 });
      return [at, y + 0.85, z + s * (width / 2 - 0.1)];
    });
    b.tube('#eef1f3', line, 0.06, { seg: 34 });
    colliders.push({ x, z: z + s * (width / 2 + 0.05), hx: half, hz: 0.12 });
  });
  [-13, 0, 13].forEach(dx =>
    b.box('#c9c3b8', 2, 5, width * 0.7, x + dx, bridgeHeight(x + dx, z) - 5.9, z, { ao: 0.7 }),
  );
  const dz = z - width / 2 - 0.9;
  const spine = t => [
    x - half - 3 + t * (half * 2 + 5),
    1.6 +
      Math.sin(t * Math.PI) * 1.8 +
      Math.sin(t * Math.PI * 5 - 0.4) * 2.1 +
      (t > 0.92 ? (t - 0.92) * 26 : 0),
    dz,
  ];
  const n = 70;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const p = spine(t);
    const q = spine(t + 0.004);
    const r = 0.35 + Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5) * 0.52;
    const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    b.cyl(i % 2 ? '#f5b921' : '#ffd25c', r, r, 0.78, ...p, { rz: a + Math.PI / 2, seg: 12, ao: 1 });
    if (i % 2 === 0 && t < 0.95) {
      b.add(
        new THREE.ConeGeometry(0.24, 0.85, 4),
        '#e2452f',
        p[0] - Math.sin(a) * r,
        p[1] + Math.cos(a) * r + 0.2,
        p[2],
        { rz: a + 0.0001, s: [1, 1, 0.4], ao: 1 },
      );
    }
  }
  const head = spine(1);
  b.at(head[0] + 0.5, head[1] + 0.1, head[2], -0.35, () => {
    b.box('#ffc93c', 2.2, 1.15, 1.35, 0.3, -0.35, 0, { round: 0.3, ao: 0.85 });
    b.box('#ffd25c', 1.5, 0.42, 1.1, 1.6, 0.05, 0, { round: 0.15, ao: 1 });
    b.box('#f5b921', 1.3, 0.3, 0.95, 1.5, -0.62, 0, { round: 0.1, ao: 1 });
    b.box('#cf3a24', 1.1, 0.24, 0.6, 1.5, -0.32, 0, { ao: 1 });
    [1, -1].forEach(s => {
      b.ball('#ffffff', 0.27, 0.95, 0.72, s * 0.45);
      b.ball('#16203a', 0.14, 1.14, 0.78, s * 0.53);
      b.tube(
        '#fff3dc',
        [
          [0.1, 0.7, s * 0.4],
          [-0.7, 1.5, s * 0.75],
          [-1.5, 1.7, s * 0.85],
        ],
        0.13,
      );
      b.tube(
        '#e2452f',
        [
          [2.2, 0.2, s * 0.4],
          [2.9, 0.6, s * 1],
          [3.3, 0.1, s * 1.5],
        ],
        0.05,
      );
      [0, 1, 2].forEach(k =>
        b.add(
          new THREE.ConeGeometry(0.3, 1.1, 5),
          '#e2452f',
          -0.8 - k * 0.15,
          0.6 - k * 0.6,
          s * 0.75,
          { rz: 1.9, rx: s * 0.5, ao: 1 },
        ),
      );
    });
  });
  return { x: head[0] + 2.7, y: head[1] - 0.2, z: head[2] + 0.8 };
};

const buildRedBridge = (b, colliders, lamps) => {
  const { x, z, half, width } = RED_BRIDGE;
  deck(b, RED_BRIDGE, 44, ['#c58f58', '#b47e49']);
  [1, -1].forEach(s => {
    const line = Array.from({ length: 13 }, (_, i) => {
      const at = x - half + 0.1 + (i / 12) * (half * 2 - 0.2);
      const y = Math.max(0, bridgeHeight(at, z));
      const pz = z + s * (width / 2 - 0.05);
      b.box('#cf3a24', 0.2, 1.15, 0.2, at, y, pz, { ao: 1 });
      b.ball(i % 3 ? '#fbbc2a' : '#ff7043', i % 3 ? 0.13 : 0.27, at, y + (i % 3 ? 1.2 : 1.42), pz, {
        seg: 8,
        rings: 6,
        glow: i % 3 === 0,
      });
      if (i % 3 === 0) {
        lamps.push([at, pz, 2.4, y]);
      }
      return [at, y + 0.9, pz];
    });
    b.tube('#cf3a24', line, 0.07, { seg: 34 });
    b.tube(
      '#cf3a24',
      line.map(([px, y, pz]) => [px, y - 0.45, pz]),
      0.05,
      { seg: 34 },
    );
    colliders.push({ x, z: z + s * (width / 2 + 0.05), hx: half, hz: 0.12 });
    [-10, -3.5, 3.5, 10].forEach(dx =>
      b.cyl('#8f6236', 0.2, 0.24, 5, x + dx, -3, z + s * width * 0.4),
    );
  });
};

const buildRailway = (b, colliders) => {
  for (let x = -330; x < 360; x += 1.15) {
    b.box('#6d5443', 0.34, 0.12, 2.5, x, 0.02, RAIL_Z, { ao: 1 });
  }
  [0.75, -0.75].forEach(dz => {
    for (let x = -330; x < 360; x += 23) {
      b.box('#a3abb8', 23, 0.13, 0.13, x + 11.5, 0.11, RAIL_Z + dz, { ao: 1 });
    }
  });
  for (let x = -330; x < 360; x += 5) {
    const wet = landHeight(x, RAIL_Z) < -0.1;
    b.box(
      wet ? '#b9b1a4' : '#a89c8c',
      5,
      wet ? 0.5 : 0.1,
      3.2,
      x + 2.5,
      wet ? -0.5 : -0.06,
      RAIL_Z,
      { ao: 1 },
    );
    if (wet && Math.round(x / 5) % 3 === 0) {
      b.box('#a79f92', 1.2, 4, 2.4, x + 2.5, -4.4, RAIL_Z, { ao: 0.7 });
    }
  }
  [-46, 46].forEach(x =>
    [1, -1].forEach(s => {
      b.cyl('#eef1f3', 0.09, 0.11, 3.2, x - s * 3.1, 0, RAIL_Z + s * 3);
      [0.75, -0.75].forEach(r =>
        b.box(r > 0 ? '#e2452f' : '#ffffff', 1.5, 0.2, 0.07, x - s * 3.1, 2.8, RAIL_Z + s * 3.1, {
          rz: r,
          ao: 1,
        }),
      );
      colliders.push({ x: x - s * 3.1, z: RAIL_Z + s * 3, r: 0.18 });
    }),
  );
};

const stiltHouse = (b, colliders, x, z, ry) => {
  const y = landHeight(x, z);
  b.at(x, y, z, ry, () => {
    [-2, 0, 2].forEach(px =>
      [-1.5, 1.5].forEach(pz => b.cyl('#7c5a3c', 0.14, 0.17, 2, px, -0.3, pz)),
    );
    b.box('#a4713f', 5.6, 0.18, 4.4, 0, 1.6, 0, { ao: 1 });
    b.box('#c08a50', 4.6, 1.9, 3.1, 0, 1.75, -0.3, { ao: 0.85 });
    for (let i = 0; i < 12; i++) {
      b.box('#a4713f', 0.06, 1.8, 0.04, -2.2 + i * 0.4, 1.78, 1.27, { ao: 1 });
    }
    b.box('#5a3c26', 0.9, 1.5, 0.08, 0.4, 1.78, 1.28, { ao: 1 });
    b.box('#ffd27a', 0.7, 0.7, 0.08, -1.3, 2.4, 1.28, { glow: true, ao: 1 });
    for (let i = 0; i < 6; i++) {
      [1, -1].forEach(s =>
        b.box(
          i % 2 ? '#b99a5a' : '#a58648',
          6.2,
          0.22,
          0.75,
          0,
          3.75 + i * 0.36,
          s * (2.5 - i * 0.44),
          { rx: s * 0.72, ao: 1 },
        ),
      );
    }
    for (let i = 0; i < 6; i++) {
      b.box('#8f6236', 0.9, 0.09, 0.3, 2.1, 0.1 + i * 0.27, 3.6 - i * 0.28, { ao: 1 });
    }
    b.cyl('#8b5e3a', 0.3, 0.35, 0.8, -2, 0, 2.6, { seg: 10 });
  });
  colliders.push({ x, z, hx: 2.7, hz: 2.3, h: y + 6 });
};

const buildHighlands = (b, signs, colliders, places) => {
  // Heaven's gate, at the end of the climb
  const top = landHeight(SUMMIT.x, SUMMIT.z);
  b.at(SUMMIT.x, top, SUMMIT.z - 4, 0, () => {
    [1, -1].forEach(s => {
      b.box('#c9bda6', 1.3, 4.4, 1.3, s * 2.9, 0, 0, { ao: 0.75 });
      b.box('#b3a68f', 1.6, 0.4, 1.6, s * 2.9, 0, 0, { ao: 1 });
    });
    b.box('#c9bda6', 7.6, 0.9, 1.1, 0, 4.1, 0, { ao: 1 });
    tiledRoof(b, 8.4, 2.2, 1, 5, 0);
    b.cyl('#eef1f3', 0.07, 0.09, 5.5, -5, 0, 0.5);
  });
  signs.add({
    text: 'CỔNG TRỜI',
    sub: 'Heaven’s Gate',
    w: 5,
    h: 0.95,
    bg: '#8f2415',
    fg: '#ffe08a',
    border: '#ffe08a',
    position: [SUMMIT.x, top + 4.58, SUMMIT.z - 3.42],
  });
  [1, -1].forEach(s =>
    colliders.push({ x: SUMMIT.x + s * 2.9, z: SUMMIT.z - 4, hx: 0.7, hz: 0.7 }),
  );
  places.push({
    id: 'summit',
    type: 'summit',
    title: 'Heaven’s Gate',
    x: SUMMIT.x,
    z: SUMMIT.z,
    hw: 0,
    hd: 0,
    h: 0,
    spawn: { x: SUMMIT.x + 3.6, z: SUMMIT.z + 0.5 },
  });

  // Seven-storey pagoda with a bell
  const py = landHeight(PAGODA.x, PAGODA.z);
  b.at(PAGODA.x, py, PAGODA.z - 1.5, Math.PI / 8, () => {
    b.cyl('#c9bda6', 3.6, 3.9, 0.6, 0, 0, 0, { seg: 8 });
    let y = 0.6;
    for (let i = 0; i < 7; i++) {
      const r = 2.5 - i * 0.24;
      b.cyl('#e9b99a', r, r * 1.03, 1.35, 0, y, 0, { seg: 8, ao: 0.82 });
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 8 + (k * Math.PI) / 4;
        b.box('#ffd27a', 0.55, 0.75, 0.1, Math.sin(a) * r * 0.93, y + 0.3, Math.cos(a) * r * 0.93, {
          ry: a,
          glow: true,
          ao: 1,
        });
      }
      b.cyl('#a8432c', r * 0.95, r * 1.34, 0.42, 0, y + 1.32, 0, { seg: 8, ao: 1 });
      y += 1.68;
    }
    b.cyl('#fbbc2a', 0.05, 0.4, 1.5, 0, y, 0);
    b.ball('#fbbc2a', 0.26, 0, y + 0.7, 0);
  });
  colliders.push({ x: PAGODA.x, z: PAGODA.z - 1.5, r: 3.7 });
  b.at(PAGODA.x + 5.6, py, PAGODA.z + 2.4, 0, () => {
    [1, -1].forEach(s => b.box('#8f2415', 0.24, 2.9, 0.24, s * 1.1, 0, 0));
    b.box('#8f2415', 2.8, 0.24, 0.3, 0, 2.8, 0, { ao: 1 });
    tiledRoof(b, 3.2, 1.6, 0.6, 3, 0);
  });
  [1, -1].forEach(s => colliders.push({ x: PAGODA.x + 5.6 + s * 1.1, z: PAGODA.z + 2.4, r: 0.2 }));
  places.push({
    id: 'bell',
    type: 'bell',
    title: 'The hill pagoda',
    x: PAGODA.x + 5,
    z: PAGODA.z + 5,
    hw: 4,
    hd: 3.2,
    h: Math.PI / 2,
    spawn: { x: PAGODA.x + 1, z: PAGODA.z + 5.4 },
  });

  [
    [-12, -72, 0.2],
    [-3, -74, -0.15],
    [22, -71, 0.1],
    [31, -75, -0.3],
    [-70, -70, 0.5],
  ].forEach(p => stiltHouse(b, colliders, ...p));
  buildBuffalo(b, 14, -73.5, -0.7, colliders);
  buildBuffalo(b, -60, -66, 2.4, colliders);
  // Lotus pond with a little pavilion's worth of leaves
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4;
    const d = Math.sqrt(i / 46) * (LOTUS.r - 3.4);
    const [lx, lz] = [LOTUS.x + Math.cos(a) * d, LOTUS.z + (Math.sin(a) * d) / 1.4];
    b.cyl(
      i % 3 ? '#4f9a57' : '#6bb35f',
      0.55 + (i % 4) * 0.08,
      0.2,
      0.09,
      lx,
      -0.86 + (i % 3) * 0.06,
      lz,
      { seg: 9, ao: 1 },
    );
    if (i % 4 === 0) {
      for (let k = 0; k < 6; k++) {
        const t = (k / 6) * 6.283;
        b.ball(
          k % 2 ? '#ff9fc0' : '#ffc2d6',
          0.17,
          lx + Math.cos(t) * 0.16,
          -0.42,
          lz + Math.sin(t) * 0.16,
          { s: [0.6, 1.35, 0.6], seg: 6, rings: 5, ao: 1 },
        );
      }
      b.ball('#fbbc2a', 0.09, lx, -0.34, lz, { seg: 6, rings: 4 });
    }
  }
};

const buildSeaside = (b, signs, colliders, places, props, lamps, clusters, rng) => {
  // Lighthouse
  const y = landHeight(LIGHTHOUSE.x, LIGHTHOUSE.z);
  b.at(LIGHTHOUSE.x, y, LIGHTHOUSE.z - 1, 0, () => {
    for (let i = 0; i < 6; i++) {
      b.cyl(i % 2 ? '#e2452f' : '#ffffff', 1.42 - i * 0.13, 1.55 - i * 0.13, 1.5, 0, i * 1.5, 0, {
        seg: 18,
        ao: 1,
      });
    }
    b.cyl('#3c4a5c', 1.35, 1.25, 0.25, 0, 9, 0);
    b.cyl('#ffe9a8', 0.6, 0.6, 1.2, 0, 9.25, 0, { glow: true });
    b.cyl('#cf3a24', 0.1, 1, 0.9, 0, 10.45, 0);
    b.box('#5a3c26', 0.9, 1.6, 0.2, 0, 0, 1.5);
  });
  colliders.push({ x: LIGHTHOUSE.x, z: LIGHTHOUSE.z - 1, r: 1.7 });
  places.push({
    id: 'lighthouse',
    type: 'view',
    title: 'Lighthouse',
    x: LIGHTHOUSE.x,
    z: LIGHTHOUSE.z + 3,
    hw: 0,
    hd: 0,
    h: Math.PI,
    spawn: { x: LIGHTHOUSE.x - 0.4, z: LIGHTHOUSE.z + 3.4 },
  });

  // Beach
  [
    [143, 26.5],
    [149, 27.5],
    [155.5, 27],
    [162, 25],
    [168, 21],
  ].forEach(([x, z], i) => {
    const shade = ['#e2452f', '#2f73d0', '#fbbc2a', '#2aa07f', '#e2452f'][i];
    const seat = ['#5be2d4', '#ff8fa8', '#fbbc2a', '#ff8fa8', '#5be2d4'][i];
    props.push({ kind: `umbrella${shade}`, def: umbrella(shade), x, z });
    props.push({ kind: `lounger${seat}`, def: lounger(seat), x: x + 1.5, z });
    colliders.push({ x, z, r: 0.15, loose: true });
    props.push({ kind: 'beachball', x: x - 1.8, z: z - 1.2 });
  });
  // Round basket boats pulled up on the sand
  [
    [136, 24],
    [138.6, 25.6],
    [172, 14],
  ].forEach(([x, z], i) => {
    props.push({ kind: 'basket', x, z, ry: i });
    colliders.push({ x, z, r: 1.15, loose: true });
  });
  // Seafood shack on the seaside square
  const shack = new THREE.Group();
  props.push({
    kind: 'shack',
    x: 151,
    z: 4.4,
    group: shack,
    def: {
      mass: 11,
      y: 0.7,
      parts: [
        [2.5, 0.6, 0.95, 0, 0.6, 0],
        [2.4, 0.9, 0.08, 0, 2.1, -0.8],
        [2.7, 0.15, 0.9, 0, 3.1, 0],
      ],
      build: b2 => {
        b2.box('#5be2d4', 5, 1.1, 1.8, 0, 0, 0, { round: 0.05 });
        b2.box('#fff3dc', 5.2, 0.12, 2, 0, 1.1, 0, { ao: 1 });
        [
          [-2.4, -0.8],
          [2.4, -0.8],
          [-2.4, 0.8],
          [2.4, 0.8],
        ].forEach(([px, pz]) => b2.cyl(WOOD, 0.07, 0.07, 3, px, 0, pz));
        b2.at(0, 0, -0.95, 0, () => awning(b2, 5.6, 3.35, ['#2f73d0', '#fff7e6']));
        ['#e2452f', '#ff9a3c', '#8fd0e6', '#e2452f', '#f7ead0'].forEach((hex, i) =>
          b2.box(hex, 0.75, 0.2, 0.7, -1.8 + i * 0.9, 1.22, 0.2, { round: 0.06, ao: 1 }),
        );
      },
    },
  });
  signs.add({
    text: 'HẢI SẢN',
    sub: 'Seafood',
    w: 4.2,
    h: 1,
    bg: '#cf3a24',
    fg: '#ffffff',
    position: [0, 0.56, 0.93],
    parent: shack,
  });
  colliders.push({ x: 151, z: 4.4, hx: 2.7, hz: 1.1, loose: true });
  [
    [148.5, 9],
    [153, 9.6],
  ].forEach(([tx, tz], t) => {
    props.push({ kind: 'beach-table', def: table('#e2452f'), x: tx, z: tz });
    colliders.push({ x: tx, z: tz, r: 0.42, loose: true });
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571 + t;
      props.push({
        kind: 'stool',
        x: tx + Math.cos(a) * 1.3,
        z: tz + Math.sin(a) * 1.3,
        ry: a,
        color: i % 2 ? '#2f73d0' : '#2aa07f',
      });
    }
  });
  [
    [128, -9.4],
    [139, -9.4],
    [146, 12],
    [163, 11],
  ].forEach(([x, z]) => lampPost(props, lamps, x, z, 1));

  // Bowling lane
  const { x: lx, z: lz, w, d } = BOWLING;
  b.box('#d9a564', w, 0.08, d, lx, -0.02, lz, { ao: 1 });
  for (let i = -3; i <= 3; i++) {
    b.box('#c08a50', 0.05, 0.09, d, lx + i * 0.62, -0.02, lz, { ao: 1 });
  }
  [1, -1].forEach(s => {
    b.box('#cf3a24', 0.35, 0.55, d, lx + s * (w / 2 + 0.2), 0, lz, { ao: 1 });
    colliders.push({ x: lx + s * (w / 2 + 0.2), z: lz, hx: 0.2, hz: d / 2, h: 0.55 });
  });
  b.box('#8f2415', w + 1.4, 1.6, 0.3, lx, 0, lz - d / 2 - 0.2);
  [1, -1].forEach(s => b.box(WOOD, 0.22, 3.6, 0.22, lx + s * 2.6, 0, lz - d / 2 - 0.4));
  colliders.push({ x: lx, z: lz - d / 2 - 0.3, hx: w / 2 + 0.7, hz: 0.25, h: 3 });
  signs.add({
    text: 'BOWLING',
    w: 5.6,
    h: 1.4,
    bg: '#fbbc2a',
    fg: '#16203a',
    position: [lx, 3, lz - d / 2 - 0.2],
  });
  b.box('#e5a920', 5.8, 1.55, 0.1, lx, 2.22, lz - d / 2 - 0.3, { ao: 1 });
  props.push({ kind: 'bowl', x: lx, z: lz + d / 2 - 5 });
  for (let row = 0; row < 4; row++) {
    for (let k = 0; k <= row; k++) {
      props.push({ kind: 'pin', x: lx + (k - row / 2) * 0.95, z: lz - d / 2 + 5.2 - row * 0.95 });
    }
  }
  places.push({
    id: 'bowling',
    type: 'bowling',
    title: 'Bowling lane',
    x: lx,
    z: lz + d / 2 + 2,
    hw: 4,
    hd: 3,
    h: Math.PI,
    spawn: { x: lx, z: lz + d / 2 + 2.4 },
  });

  // The bay
  [
    [118, -88, 5, 15],
    [130, -99, 7, 22],
    [146, -86, 5.5, 17],
    [160, -104, 8, 25],
    [176, -90, 6, 16],
    [190, -78, 5, 14],
    [106, -78, 3.6, 9],
    [138, -118, 6, 18],
    [196, -108, 7, 21],
    [114, 38, 4, 11],
    [121, 50, 5, 15],
    [196, 34, 5, 14],
    [205, 10, 6, 18],
  ].forEach(k => karst(b, clusters, ...k, rng));
};

const buildFair = (b, signs, colliders, places, props, lamps) => {
  const { x, z } = FAIR;
  // Entrance arch
  [1, -1].forEach(s => {
    b.box('#5b3f95', 0.8, 5, 0.8, x + 17, 0, STREET(s), { ao: 0.8 });
    colliders.push({ x: x + 17, z: STREET(s), hx: 0.5, hz: 0.5 });
  });
  b.box('#5b3f95', 1, 1.5, 8, x + 17, 4.6, RED_BRIDGE.z, { ao: 0.9 });
  b.at(x + 17, 6.1, RED_BRIDGE.z, Math.PI / 2, () => tiledRoof(b, 8.8, 2, 0.8, 0, 0));
  signs.add({
    text: 'HỘI HOA ĐĂNG',
    sub: 'Lantern fair',
    w: 6.4,
    h: 1.3,
    bg: '#fbbc2a',
    fg: '#3a2168',
    ry: Math.PI / 2,
    position: [x + 17.53, 5.35, RED_BRIDGE.z],
  });
  [
    [-13, 2],
    [-4, 9],
    [6, 10],
    [12, 0],
    [0, -2],
  ].forEach(([dx, dz]) => lamps.push([x + dx, z + dz, 6]));
  // Stalls
  const wares = [
    ['TRÀ ĐÁ', '#2aa07f', ['#c98a3a', '#e6bb80', '#c98a3a', '#e6bb80']],
    ['BÁNH MÌ', '#e2452f', ['#d99a4e', '#c98a3a', '#d99a4e', '#c98a3a']],
    ['KEM', '#ff8fb4', ['#ffd9e6', '#fff3dc', '#b9ecd9', '#ffd9e6']],
    ['CHÈ', '#7a4d8c', ['#4f9a57', '#8f2415', '#fbbc2a', '#ffffff']],
    ['PHỞ', '#2f73d0', ['#fff7e6', '#8dba3f', '#fff7e6', '#8dba3f']],
  ];
  wares.forEach(([name, hex, goods], i) => {
    const sx = x - 13 + i * 6.4;
    const sz = z + 17.4 - Math.abs(i - 2) * 1.3 - 34;
    const stall = new THREE.Group();
    const light = [sx, sz + 1.6, 4];
    lamps.push(light);
    props.push({
      kind: `stall${i}`,
      x: sx,
      z: sz,
      group: stall,
      light,
      bulb: [0, 3.2, 1.6],
      def: {
        mass: 8,
        y: 0.7,
        parts: [
          [2, 0.6, 0.75, 0, 0.6, 0],
          [1.95, 0.9, 0.08, 0, 2.1, -0.6],
          [2.2, 0.15, 0.85, 0, 3, 0.1],
        ],
        build: b2 => {
          b2.box(hex, 4, 1.1, 1.4, 0, 0, 0, { round: 0.04 });
          b2.box('#fff3dc', 4.2, 0.1, 1.6, 0, 1.1, 0, { ao: 1 });
          [1, -1].forEach(s => b2.box(WOOD, 0.12, 3, 0.12, s * 1.9, 0, -0.6));
          b2.at(0, 0, -0.75, 0, () => awning(b2, 4.6, 3.2, [hex, '#fff7e6']));
          b2.ball('#ffdf94', 0.17, 0, 2.6, 0.2, { glow: true });
        },
      },
    });
    goods.forEach((color, k) => {
      for (let q = 0; q < 6; q++) {
        props.push({
          kind: 'goods',
          color,
          x: sx - 1.4 + k * 0.94 + ((q % 3) - 1) * 0.37,
          y: 1.2,
          z: sz + 0.35 - Math.floor(q / 3) * 0.4,
        });
      }
    });
    signs.add({
      text: name,
      w: 3.4,
      h: 0.72,
      bg: '#fff7e6',
      fg: '#16203a',
      position: [0, 0.6, 0.73],
      parent: stall,
    });
    colliders.push({ x: sx, z: sz, hx: 2.1, hz: 0.8, loose: true });
  });
  // Lights strung across the square
  const poles = [
    [x - 17, z - 4],
    [x - 9, z + 14],
    [x + 9, z + 14],
    [x + 16, z - 6],
  ];
  poles.forEach(([px, pz]) => {
    b.cyl(WOOD, 0.1, 0.13, 6, px, 0, pz);
    colliders.push({ x: px, z: pz, r: 0.18, sway: 1 });
  });
  const hues = ['#ff6b4a', '#ffc24a', '#5be2d4', '#ff8fb0', '#b8e35c'];
  [
    [0, 1],
    [1, 2],
    [2, 3],
    [0, 2],
    [1, 3],
  ].forEach(([p, q]) => {
    const [ax, az] = poles[p];
    const [bx, bz] = poles[q];
    const at = t => [ax + (bx - ax) * t, 5.8 - Math.sin(t * Math.PI) * 1.5, az + (bz - az) * t];
    b.tube('#2a2230', [at(0), at(0.25), at(0.5), at(0.75), at(1)], 0.02, { sides: 4, seg: 14 });
    for (let i = 1; i < 14; i++) {
      const c = at(i / 14);
      b.ball(hues[i % 5], 0.17, c[0], c[1] - 0.18, c[2], { glow: true, seg: 8, rings: 6, ao: 1 });
    }
  });
  // Drum stand for the lion dance
  props.push({ kind: 'drum', x: x + 8.6, z: z + 1 });
  colliders.push({ x: x + 8.6, z: z + 1, r: 0.8, loose: true });
  colliders.push({ x: x - 9, z: z - 7.5, hx: 3.2, hz: 1.6 }); // the big wheel's feet
  colliders.push({ x: x + 9.5, z: z - 7, r: 3.9 }); // roundabout
  places.push({
    id: 'fair',
    type: 'lantern',
    title: 'Lantern fair',
    x,
    z: z + 7,
    hw: 5,
    hd: 4.5,
    h: Math.PI,
    spawn: { x, z: z + 9 },
  });
  for (let i = 0; i < 6; i++) {
    props.push({
      kind: 'stool',
      x: x - 3 + (i % 3) * 1.5,
      z: z - 9.6 + Math.floor(i / 3) * 1.4,
      ry: i,
      color: ['#e2452f', '#2f73d0', '#2aa07f'][i % 3],
    });
  }
  for (let i = 0; i < 10; i++) {
    const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3;
    const k = i - [0, 4, 7, 9][row];
    props.push({ kind: 'crate', x: x + 14 + (k + row / 2) * 1.06, y: row * 1.01, z: z + 8 });
  }
};

/** Everything outside the first town. Adds to the same lists the town does. */
export const createRegions = (b, ctx) => {
  const { signs, colliders, places, props, lamps, clusters, rng, clear } = ctx;
  const mouth = buildDragon(b, colliders);
  buildRedBridge(b, colliders, lamps);
  buildRailway(b, colliders);
  buildHighlands(b, signs, colliders, places);
  buildSeaside(b, signs, colliders, places, props, lamps, clusters, rng);
  // Nothing tall between the camera and these
  for (let x = 134; x < 174; x += 3) {
    [24, 27, 30].forEach(z => clear.push([x, z]));
  }
  buildFair(b, signs, colliders, places, props, lamps);
  return { mouth };
};

/** Parts of the new places that turn, swing or slide. */
export const createMachines = async (scene, materials) => {
  const updates = [];
  const make = (fn, x = 0, y = 0, z = 0) => {
    const b = new Builder();
    fn(b);
    const group = b.build(materials);
    group.position.set(x, y, z);
    scene.add(group);
    return group;
  };

  // Big wheel
  const [wx, wy, wz] = [FAIR.x - 9, 10.2, FAIR.z - 7.5];
  const R = 8.6;
  make(
    b => {
      [1, -1].forEach(s =>
        [1, -1].forEach(t =>
          b.tube(
            '#eef1f3',
            [
              [t * 3.4, -wy, s * 1.5],
              [0, 0, s * 0.95],
            ],
            0.17,
          ),
        ),
      );
    },
    wx,
    wy,
    wz,
  );
  await rest();
  const wheel = make(
    b => {
      b.cyl('#cf3a24', 0.5, 0.5, 2.3, 0, 0, 0, { rx: Math.PI / 2 });
      [0.8, -0.8].forEach(z => {
        b.torus('#ff6fa0', R, 0.13, 0, 0, z, { seg: 48 });
        b.torus('#ffc24a', R * 0.62, 0.08, 0, 0, z, { seg: 36 });
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          b.box('#ffe9f1', 0.12, R, 0.12, Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, z, {
            rz: a - Math.PI / 2 + 0.0001,
            ao: 1,
          });
          b.ball(
            ['#ffdf94', '#5be2d4', '#ff8fb0'][i % 3],
            0.2,
            Math.cos(a + 0.26) * R,
            Math.sin(a + 0.26) * R,
            z * 1.2,
            { glow: true, seg: 8, rings: 6 },
          );
        }
      });
    },
    wx,
    wy,
    wz,
  );
  await rest();
  const cabins = Array.from({ length: 12 }, (_, i) =>
    make(b => {
      const hex = ['#e2452f', '#fbbc2a', '#2aa07f', '#2f73d0'][i % 4];
      b.box(hex, 1.5, 0.8, 1.3, 0, -1.6, 0, { round: 0.1, ao: 1 });
      b.cyl(hex, 0.1, 1.05, 0.45, 0, -0.35, 0, { seg: 8 });
      [1, -1].forEach(s => b.box('#ffffff', 0.07, 0.6, 0.07, s * 0.62, -0.85, 0, { ao: 1 }));
      b.ball('#efbd97', 0.17, 0.2, -0.62, 0);
    }),
  );
  updates.push(t => {
    const turn = t * 0.13;
    wheel.rotation.z = turn;
    cabins.forEach((cabin, i) => {
      const a = turn + (i / 12) * Math.PI * 2;
      cabin.position.set(wx + Math.cos(a) * R, wy + Math.sin(a) * R, wz);
      cabin.rotation.z = Math.sin(t * 1.1 + i) * 0.07;
    });
  });

  // Roundabout, with buffalo instead of horses
  const [cx, cz] = [FAIR.x + 9.5, FAIR.z - 7];
  await rest();
  const round = make(
    b => {
      b.cyl('#fff3dc', 3.7, 3.8, 0.35, 0, 0, 0, { seg: 28 });
      b.cyl('#cf3a24', 0.5, 0.5, 3.6, 0, 0.3, 0);
      for (let i = 0; i < 16; i++) {
        b.add(
          new THREE.CylinderGeometry(0.2, 4, 1.5, 3, 1, false, (i / 16) * Math.PI * 2, Math.PI / 8),
          i % 2 ? '#fff3dc' : '#e2452f',
          0,
          4.4,
          0,
          { ao: 1 },
        );
        b.ball(
          '#ffdf94',
          0.13,
          Math.cos((i / 16) * 6.283) * 3.9,
          3.6,
          Math.sin((i / 16) * 6.283) * 3.9,
          { glow: true, seg: 6, rings: 5 },
        );
      }
    },
    cx,
    0,
    cz,
  );
  await rest();
  const mounts = Array.from({ length: 6 }, (_, i) =>
    make(b => {
      const hex = ['#5b5560', '#fbbc2a', '#5be2d4', '#ff8fb4', '#5b5560', '#8dba3f'][i];
      b.add(new THREE.CapsuleGeometry(0.34, 0.75, 4, 10), hex, 0, 0, 0, { rz: Math.PI / 2 });
      b.ball(hex, 0.28, 0.75, 0.2, 0);
      [1, -1].forEach(s =>
        b.tube(
          '#fff3dc',
          [
            [0.75, 0.4, s * 0.15],
            [0.7, 0.62, s * 0.45],
            [0.55, 0.8, s * 0.5],
          ],
          0.05,
        ),
      );
      b.cyl('#ffe08a', 0.04, 0.04, 3, 0, -1.4, 0);
      [0.4, -0.4].forEach(dx =>
        [0.2, -0.2].forEach(dz => b.cyl(hex, 0.08, 0.07, 0.55, dx, -0.75, dz)),
      );
    }),
  );
  updates.push(t => {
    round.rotation.y = -t * 0.5;
    mounts.forEach((m, i) => {
      const a = t * 0.5 + (i / 6) * Math.PI * 2;
      m.position.set(
        cx + Math.cos(a) * 2.7,
        1.75 + Math.sin(t * 2.2 + i * 2) * 0.3,
        cz + Math.sin(a) * 2.7,
      );
      m.rotation.y = -a - Math.PI / 2;
    });
  });

  // Cable car up the mountain
  const from = new THREE.Vector3(-16, 6.4, -70);
  const to = new THREE.Vector3(
    SUMMIT.x + 9,
    landHeight(SUMMIT.x + 9, SUMMIT.z + 1) + 5.4,
    SUMMIT.z + 1,
  );
  make(b => {
    [from, to].forEach(p => {
      const ground = landHeight(p.x, p.z);
      b.box('#3c4a5c', 0.5, p.y - ground + 0.6, 0.5, p.x, ground - 0.3, p.z);
      b.box('#cf3a24', 2.4, 0.3, 0.6, p.x, p.y + 0.1, p.z, { ry: 0.6, ao: 1 });
      b.box('#eef1f3', 3, 0.85, 3, p.x, ground - 0.2, p.z);
    });
    [0.8, -0.8].forEach(s => {
      const mid = from.clone().lerp(to, 0.5);
      b.tube(
        '#2a2f3b',
        [
          [from.x + s, from.y, from.z + s * 0.5],
          [mid.x + s, mid.y - 1.2, mid.z + s * 0.5],
          [to.x + s, to.y, to.z + s * 0.5],
        ],
        0.035,
        { seg: 20, sides: 4 },
      );
    });
  });
  await rest();
  const cars = Array.from({ length: 6 }, (_, i) =>
    make(b => {
      const hex = ['#e2452f', '#fbbc2a', '#2f73d0'][i % 3];
      b.cyl('#3c4a5c', 0.04, 0.04, 1.1, 0, -1.1, 0);
      b.box(hex, 1.15, 1.2, 1.3, 0, -2.3, 0, { round: 0.18, ao: 0.9 });
      b.box('#ffd27a', 1.18, 0.5, 0.9, 0, -1.85, 0, { glow: true, ao: 1 });
    }),
  );
  updates.push(t => {
    cars.forEach((car, i) => {
      const k = (t * 0.022 + i / 6) % 1;
      const up = k < 0.5;
      const f = up ? k * 2 : 2 - k * 2;
      const s = up ? 0.8 : -0.8;
      car.position.lerpVectors(from, to, f);
      car.position.x += s;
      car.position.z += s * 0.5;
      car.position.y -= 4 * f * (1 - f) * 1.2;
      car.rotation.z = Math.sin(t * 1.3 + i) * 0.05;
    });
  });

  // Pagoda bell
  await rest();
  const bell = make(
    b => {
      b.cyl('#8a6a2c', 0.3, 0.52, 0.95, 0, -1.1, 0, { ao: 0.8 });
      b.ball('#8a6a2c', 0.3, 0, -0.16, 0, { s: [1, 0.6, 1] });
      b.torus('#6b5220', 0.52, 0.06, 0, -1.08, 0, { rx: Math.PI / 2 });
    },
    PAGODA.x + 5.6,
    groundHeight(PAGODA.x + 5.6, PAGODA.z + 2.4) + 2.8,
    PAGODA.z + 2.4,
  );
  let swing = 0;
  updates.push((t, dt) => {
    swing *= Math.exp(-0.7 * dt);
    bell.rotation.x = Math.sin(t * 4.2) * swing;
  });

  // Flags
  await rest();
  const flag = make(
    b => {
      b.box('#d8251d', 2, 1.3, 0.05, 1, -0.65, 0, { ao: 1 });
      const star = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        const r = i % 2 ? 0.16 : 0.4;
        star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      b.extrude('#ffdd33', star, 0.08, 1, 0, 0, { ao: 1 });
    },
    SUMMIT.x - 5,
    landHeight(SUMMIT.x - 5, SUMMIT.z - 3.5) + 4.8,
    SUMMIT.z - 3.5,
  );
  updates.push(t => {
    flag.rotation.y = Math.sin(t * 1.7) * 0.25 - 0.3;
  });

  return {
    ring() {
      swing = 0.45;
    },
    update: (t, dt) => updates.forEach(fn => fn(t, dt)),
  };
};
