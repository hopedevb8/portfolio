import * as THREE from 'three';
import { stone } from './nature';
import { makeRng } from './util';

/**
 * Street furniture that gives way when the bike runs into it.
 *
 * Each one is drawn standing on y = 0. `y` is how high its weight sits, and `parts` are the boxes
 * it is made of for the physics: [half width, half height, half depth, x, y, z].
 */

const IRON = '#2f4a4a';

const lamp = {
  mass: 2.4,
  y: 1.4,
  parts: [
    [0.26, 0.07, 0.26, 0, 0.07, 0],
    [0.1, 1.85, 0.1, 0, 1.9, 0],
    [0.28, 0.14, 0.4, 0, 3.78, 0.7],
  ],
  build: b => {
    b.cyl(IRON, 0.2, 0.28, 0.14);
    b.cyl(IRON, 0.07, 0.11, 3.7);
    b.tube(
      IRON,
      [
        [0, 3.6, 0],
        [0, 4, 0.35],
        [0, 3.92, 0.95],
      ],
      0.05,
    );
    b.cyl(IRON, 0.09, 0.34, 0.2, 0, 3.72, 0.95);
    b.ball('#ffdf94', 0.2, 0, 3.68, 0.95, { glow: true });
  },
};

/** A round metal table, with or without a glass of iced coffee on it. */
export const table = (hex, coffee) => ({
  mass: 1.5,
  y: 0.36,
  parts: [
    [0.48, 0.04, 0.48, 0, 0.64, 0],
    [0.08, 0.3, 0.08, 0, 0.32, 0],
    [0.28, 0.04, 0.28, 0, 0.04, 0],
  ],
  build: b => {
    b.cyl(hex, 0.57, 0.52, 0.07, 0, 0.61, 0);
    b.cyl(hex, 0.06, 0.3, 0.61);
    if (coffee) {
      b.cyl('#5a3320', 0.08, 0.07, 0.2, 0.12, 0.68, 0, { seg: 8 });
    }
  },
});

export const umbrella = hex => ({
  mass: 1.1,
  y: 1.1,
  parts: [
    [0.3, 0.06, 0.3, 0, 0.06, 0],
    [0.07, 1.3, 0.07, 0, 1.4, 0],
    [1.15, 0.2, 1.15, 0, 2.75, 0],
  ],
  build: b => {
    b.cyl('#d8d2c4', 0.3, 0.36, 0.12);
    b.cyl('#f4f4ef', 0.05, 0.05, 2.65);
    for (let k = 0; k < 8; k++) {
      const wedge = new THREE.CylinderGeometry(
        0.04,
        1.75,
        0.6,
        4,
        1,
        false,
        (k / 8) * Math.PI * 2,
        Math.PI / 4,
      );
      b.add(wedge, k % 2 ? '#fff7e6' : hex, 0, 2.7, 0, { ao: 1 });
    }
  },
});

export const lounger = hex => ({
  mass: 1.2,
  y: 0.25,
  parts: [
    [0.4, 0.2, 1, 0, 0.2, 0],
    [0.4, 0.2, 0.25, 0, 0.6, -1.1],
  ],
  build: b => {
    b.box(hex, 0.8, 0.12, 2, 0, 0.28, 0, { ao: 1 });
    b.box('#ffffff', 0.8, 0.1, 0.8, 0, 0.53, -1.05, { rx: 0.7, ao: 1 });
    [1, -1].forEach(s =>
      [0.8, -0.8].forEach(z => b.box('#ffffff', 0.08, 0.28, 0.08, s * 0.32, 0, z)),
    );
  },
});

/** Round woven boat, the kind pulled up on every beach in central Vietnam. */
const basket = {
  mass: 2.6,
  y: 0.4,
  parts: [
    [0.75, 0.36, 0.75, 0, 0.36, 0],
    [1.1, 0.1, 0.65, 0, 0.7, 0],
    [0.65, 0.1, 1.1, 0, 0.7, 0],
  ],
  build: b => {
    b.add(
      new THREE.SphereGeometry(1.15, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      '#b88a4e',
      0,
      0.72,
      0,
      { s: [1, 0.62, 1], ao: 0.75 },
    );
    b.cyl('#8f6236', 1.02, 0.9, 0.05, 0, 0.55, 0);
    b.torus('#8f6236', 1.14, 0.09, 0, 0.72, 0, { rx: Math.PI / 2 });
    b.tube(
      '#c58f58',
      [
        [-0.9, 0.85, 0.2],
        [1.3, 1.1, -0.2],
      ],
      0.05,
    );
  },
};

const mailbox = {
  mass: 3,
  y: 0.8,
  parts: [[0.38, 0.92, 0.38, 0, 0.92, 0]],
  build: b => {
    b.cyl('#8f2415', 0.46, 0.5, 0.14);
    b.cyl('#cf3a24', 0.42, 0.42, 1.5, 0, 0.1, 0);
    b.ball('#cf3a24', 0.42, 0, 1.6, 0, { s: [1, 0.6, 1] });
    b.box('#16203a', 0.5, 0.08, 0.1, 0, 1.25, 0.4, { ao: 1 });
  },
};

const drum = {
  mass: 2,
  y: 0.54,
  parts: [[0.6, 0.54, 0.6, 0, 0.54, 0]],
  build: b => {
    b.cyl('#cf3a24', 0.75, 0.65, 1);
    b.cyl('#fff3dc', 0.77, 0.77, 0.08, 0, 1, 0);
  },
};

/** Mangoes, buns and scoops of ice cream: whatever a stall has on its counter. */
const goods = {
  mass: 0.12,
  y: 0.17,
  round: 0.17,
  build: b => b.ball('#ffffff', 0.2, 0, 0.17, 0, { seg: 8, rings: 6, s: [1.05, 0.86, 1] }),
};

const kinds = { lamp, basket, mailbox, drum, goods };

export const STONES = 6;
const rng = makeRng(77);
for (let i = 0; i < STONES; i++) {
  kinds[`stone${i}`] = {
    mass: 4,
    y: 0.5,
    parts: [[0.68, 0.5, 0.6, 0, 0.5, 0]],
    build: b => stone(b, 0, 0.5, 0, 1, rng, ['#b9b2c4', '#a59eb4', '#cbc3cc'][i % 3]),
  };
}

export const LOOSE_KINDS = kinds;
