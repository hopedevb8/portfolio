import * as THREE from 'three';
import { Builder } from '../builder';
import {
  BAY,
  CAPE_POLE,
  FLAG_POLE,
  HANOI_ROAD,
  HUE,
  LONG_BIEN,
  MAUSOLEUM,
  SOUTH_AVENUE,
  WATER_Y,
} from '../layout';
import { rest } from '../pace';
import { lampPost } from '../town';
import { makeRng } from '../util';
import { buildNorth } from './north';
import { buildSouth } from './south';
import { createFlag, createNet } from './ward';

/** The country in miniature, south of the town. Adds to the same lists the town does. */
export const createVietnam = async (b, ctx) => {
  const own = { ...ctx, rng: makeRng(1945) };
  await buildNorth(b, own);
  await rest();
  await buildSouth(b, own);
  const { props, lamps } = ctx;
  [-66, -38, -13, 9, 40].forEach(x => lampPost(props, lamps, x, HANOI_ROAD - 3.6, 1));
  [84, 99].forEach(z => lampPost(props, lamps, LONG_BIEN.x - 4, z, 1));
  [HUE.x - 8, HUE.x + 8].forEach(x => lampPost(props, lamps, x, HUE.z + 12, 1));
  [-27, 0, 69.5, -46, -70].forEach(x => lampPost(props, lamps, x, SOUTH_AVENUE - 3.8, 1));
  lamps.push([BAY.x, BAY.z, 6], [MAUSOLEUM.x, MAUSOLEUM.z + 11, 7]);
};

/** What moves at the mausoleum and the cape: two flags, and the net round the lawns. */
export const createGuards = (scene, shared) => {
  const flags = [FLAG_POLE, CAPE_POLE].map(pole =>
    createFlag(scene, shared, {
      x: pole.x,
      y: pole.h - 0.25,
      z: pole.z,
      w: pole.w,
      blow: pole.blow,
    }),
  );
  const ward = createNet(scene);
  return {
    touch: ward.touch,
    update(time, dt) {
      flags.forEach(wave => wave(time));
      ward.update(dt);
    },
  };
};

const buildJunk = b => {
  const hull = new THREE.Shape();
  hull.moveTo(-4.2, 1.7);
  hull.quadraticCurveTo(-3.4, -0.1, -2, -0.4);
  hull.lineTo(2.4, -0.4);
  hull.quadraticCurveTo(3.8, 0, 4.4, 1.5);
  hull.quadraticCurveTo(0, 0.7, -4.2, 1.7);
  b.extrude('#7a4526', hull, 2, 0, 0, 0, { bevel: 0.16, ao: 0.75 });
  b.box('#a8713f', 3.6, 1, 1.5, -1, 0.9, 0, { ao: 0.9 });
  b.box('#ffd27a', 3, 0.45, 1.54, -1, 1.15, 0, { glow: true, ao: 1 });
  b.box('#c98d50', 4, 0.14, 1.9, -1, 1.9, 0, { ao: 1 });
  // Ribbed sails, fanned like a folded leaf
  [
    [2.4, 0.8, 3.6],
    [0.1, 1.9, 4.6],
    [-2.6, 1.9, 3.3],
  ].forEach(([x, y, h]) => {
    b.cyl('#6b4a2c', 0.08, 0.1, h + 1, x, y, 0, { seg: 7 });
    const RIBS = 5;
    for (let i = 0; i < RIBS; i++) {
      const [lo, hi] = [i / RIBS, (i + 1) / RIBS];
      const back = t => -1.75 * Math.sin((0.35 + t * 0.62) * Math.PI) - 0.15;
      const front = t => 0.85 * (1 - t * 0.75);
      b.extrude(
        i % 2 ? '#c9552b' : '#d9652f',
        [
          [back(lo), lo * h],
          [front(lo), lo * h],
          [front(hi), hi * h - 0.05],
          [back(hi), hi * h + 0.15],
        ],
        0.08,
        x,
        y + 0.6,
        0.12,
        { ao: 1 },
      );
    }
  });
};

/** Sailing boats on Hạ Long Bay. */
export const createJunks = (scene, materials) => {
  const lanes = [
    { from: [58, 92], to: [92, 86], pace: 0.021, phase: 0.2 },
    { from: [100, 82], to: [172, 90], pace: 0.014, phase: 0.6 },
    { from: [133, 140], to: [136, 96], pace: 0.017, phase: 0.1 },
  ];
  const boats = [...lanes, { at: [BAY.x + 15.5, BAY.z + 6.4], turn: 0.1, phase: 0 }].map(lane => {
    const b = new Builder();
    buildJunk(b);
    const group = b.build(materials);
    scene.add(group);
    return { ...lane, group };
  });
  return time => {
    boats.forEach(({ group, from, to, at, turn, pace, phase }, i) => {
      let [x, z] = at || [0, 0];
      let ry = turn;
      if (from) {
        // Slow at both ends, where it comes about
        const a = (time * pace + phase) * Math.PI * 2;
        const t = 0.5 - Math.cos(a) * 0.5;
        const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
        x = from[0] + dx * t;
        z = from[1] + dz * t;
        // Turns round over the last stretch rather than at once
        const about = Math.atan2(Math.sin(a), 0.12);
        ry = -Math.atan2(dz, dx) + Math.PI / 2 - about;
      }
      group.position.set(x, WATER_Y + 0.25 + Math.sin(time * 0.9 + i * 2) * 0.08, z);
      group.rotation.set(Math.sin(time * 0.7 + i) * 0.03, ry, Math.sin(time * 0.8 + i * 2) * 0.02);
    });
  };
};
