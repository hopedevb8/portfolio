/**
 * The map. Everything that needs to agree on where things are reads from here:
 * +x is east, +z is south (towards the camera), y is up, ground level is 0.
 */
import { clamp, smoothstep } from './util';

export const WORLD_W = 200;
export const WORLD_D = 144;
export const WATER_Y = -0.9;
const DEEP = -2.6;

export const STREET_A = -6;
export const STREET_B = -32;
export const SOUTH_ROAD = 38;

export const START = { x: 0, z: 37, h: Math.PI };
export const BRIDGE = { x: 0, z: 12, half: 9.6, width: 5.6, rise: 1.9 };

// Paired ramps for jumping the river
export const RAMPS = [
  { x: -40, z: 18.2, dir: -1, len: 5, width: 4.4, rise: 2 },
  { x: -40, z: -1.2, dir: 1, len: 5, width: 4.4, rise: 2 },
];

const COLS_A = [-12, 12, -25, 25, -38, 38];
const COLS_B = [-6.5, 6.5, -19.5, 19.5, -32.5, 32.5];
export const LOTS = [
  ...COLS_A.map(x => ({ x, street: STREET_A, front: STREET_A - 4 })),
  ...COLS_B.map(x => ({ x, street: STREET_B, front: STREET_B - 4 })),
];
export const FILLERS = [
  ...[-31.5, -18.5, 18.5, 31.5].map(x => ({ x, front: STREET_A - 4 })),
  ...[-26, -13, 0, 13, 26].map(x => ({ x, front: STREET_B - 4 })),
];

export const MILESTONES = [-10, -19.5, -29, -50, -60].map(x => ({ x, z: SOUTH_ROAD - 4.6 }));
export const CAFE = { x: 13, z: 30 };
export const DOCK = { x: 32, z: 25.5 };
export const DECK = { x: 32, w: 4.4, from: 20.4, to: 29.6, y: 0.14 };
export const POST = { x: 53, z: 33 };
export const PITCH = { x: 62, z: -21, w: 15, d: 21 };

export const PADDIES = [
  { x: -17, z: 23.5, w: 15, d: 9 },
  { x: -34, z: 23, w: 7, d: 9 },
  { x: -53, z: 22.5, w: 17, d: 11 },
];

export const ROADS = [
  {
    w: 5,
    pts: [
      [0, 40],
      [0, 20],
    ],
  },
  {
    w: 5,
    pts: [
      [0, 4],
      [0, STREET_B],
    ],
  },
  {
    w: 5.4,
    pts: [
      [-46, STREET_A],
      [56, STREET_A],
    ],
  },
  {
    w: 5.4,
    pts: [
      [-46, STREET_B],
      [46, STREET_B],
    ],
  },
  {
    w: 5,
    pts: [
      [-46, STREET_A],
      [-46, STREET_B],
    ],
  },
  {
    w: 5,
    pts: [
      [46, STREET_A],
      [46, STREET_B],
    ],
  },
  {
    w: 5,
    pts: [
      [-66, SOUTH_ROAD],
      [-40, SOUTH_ROAD + 1],
      [-20, SOUTH_ROAD - 0.6],
      [0, SOUTH_ROAD],
      [22, SOUTH_ROAD + 0.8],
      [60, SOUTH_ROAD],
    ],
  },
  {
    w: 3.4,
    pts: [
      [32, SOUTH_ROAD],
      [32, 27],
    ],
  },
  {
    w: 3.4,
    pts: [
      [-40, SOUTH_ROAD],
      [-40, 17],
    ],
  },
  {
    w: 3.4,
    pts: [
      [-40, STREET_A],
      [-40, -1],
    ],
  },
];

export const riverZ = x => 12 + 4 * Math.sin(x * 0.045);
export const riverHalf = x => 6 + 5 * smoothstep(10, 45, x);

const coast = (x, z) => {
  const r = Math.pow(Math.pow(Math.abs(x) / 84, 4) + Math.pow(Math.abs(z + 2) / 52, 4), 0.25);
  const wobble = Math.sin(x * 0.16 + 1) * 1.1 + Math.sin(z * 0.21 + x * 0.05) * 1.2;
  return (1 - r) * 52 + wobble;
};

/** Height of the land itself, without bridges or ramps. */
export const landHeight = (x, z) => {
  const beach = coast(x, z) * 0.6;
  const river = Math.abs(z - riverZ(x)) - riverHalf(x);
  return DEEP * (1 - smoothstep(-3.6, 1.4, Math.min(beach, river)));
};

export const bridgeHeight = (x, z) => {
  if (Math.abs(x - BRIDGE.x) > BRIDGE.width / 2) {
    return -Infinity;
  }
  const u = (z - BRIDGE.z) / BRIDGE.half;
  return Math.abs(u) > 1 ? -Infinity : BRIDGE.rise * (1 - u * u);
};

export const rampHeight = (x, z) => {
  for (const r of RAMPS) {
    if (Math.abs(x - r.x) <= r.width / 2) {
      const u = ((z - r.z) * r.dir) / r.len + 0.5;
      if (u >= 0 && u <= 1) {
        return r.rise * Math.pow(u, 1.4);
      }
    }
  }
  return -Infinity;
};

const deckHeight = (x, z) =>
  Math.abs(x - DECK.x) < DECK.w / 2 && z > DECK.from && z < DECK.to ? DECK.y : -Infinity;

/** Height of whatever a wheel would rest on. */
export const groundHeight = (x, z) =>
  Math.max(landHeight(x, z), bridgeHeight(x, z), rampHeight(x, z), deckHeight(x, z));

export const toU = x => clamp((x + WORLD_W / 2) / WORLD_W);
export const toV = z => clamp((z + WORLD_D / 2) / WORLD_D);
