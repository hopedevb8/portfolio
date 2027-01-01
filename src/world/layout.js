/**
 * The map. Everything that needs to agree on where things are reads from here:
 * +x is east, +z is south (towards the camera), y is up, ground level is 0.
 */
import { due, rest } from './pace';
import { clamp, smoothstep } from './util';

export const WORLD_W = 410;
export const WORLD_D = 420;
export const WORLD_X0 = -200; // west edge
export const WORLD_Z0 = -172; // north edge
export const WATER_Y = -0.9;
const DEEP = -2.6;

export const STREET_A = -6;
export const STREET_B = -32;
export const SOUTH_ROAD = 38;

export const START = { x: 0, z: 37, h: Math.PI };
// `axis` is the direction you ride across
export const BRIDGE = { x: 0, z: 12, half: 9.6, width: 5.6, rise: 1.9, axis: 'z' };
export const DRAGON = { x: 96, z: STREET_A, half: 20, width: 7, rise: 2.4, axis: 'x' };
export const RED_BRIDGE = { x: -91, z: STREET_A, half: 17, width: 5.6, rise: 2.6, axis: 'x' };
// South of the town, the country in miniature: ride in at the north, end at the southern tip
export const LONG_BIEN = { x: -24, z: 62, half: 17, width: 6, rise: 1.8, axis: 'z' };
export const GOLDEN = { x: 40, z: 182, half: 15, width: 6, rise: 3, axis: 'z' };
export const COVERED = { x: 16, z: 222, half: 5.6, width: 4.8, rise: 1.1, axis: 'x' };
export const BRIDGES = [BRIDGE, DRAGON, RED_BRIDGE, LONG_BIEN, GOLDEN, COVERED];

export const HANOI_ROAD = 110;
export const SOUTH_AVENUE = 222;
export const MAUSOLEUM = { x: -52, z: 90 };
export const WARD = { x: -51.2, z: 92.7, hx: 21.8, hz: 12.7 }; // its lawns, fenced off
export const FLAG_POLE = { x: -52, z: 102.6, h: 14.6, w: 4.2, blow: 2.95 };
export const ONE_PILLAR = { x: -4, z: 95 };
export const LITERATURE = { x: 22, z: 95 };
export const SWORD_LAKE = { x: -6, z: 121 };
export const BAY = { x: 110, z: 104 };
export const BAY_ARCH = { x: 82, z: 106 };
export const HUE = { x: 40, z: 144 };
export const HOI_AN = { x: 44, z: 215 };
export const MY_SON = { x: 80, z: 207 };
export const BEN_THANH = { x: -14, z: 208 };
export const CAPE = { x: -105, z: 225 };
export const CAPE_POLE = { x: -106.07, z: 221.8, h: 12.6, w: 2.1 };

export const RAIL_Z = -50;
export const HILLS = [
  { x: -42, z: -108, r: 45, flat: 7, h: 15, terraced: true },
  { x: 46, z: -114, r: 34, flat: 10, h: 7.5 },
  { x: 176, z: -34, r: 17, flat: 4, h: 5 },
  { x: 80, z: 206, r: 15, flat: 9, h: 1.8 },
];
export const SUMMIT = { x: -42, z: -108 };
export const PAGODA = { x: 46, z: -118 };
export const LIGHTHOUSE = { x: 176, z: -35 };
export const FAIR = { x: -142, z: -20 };
export const BOWLING = { x: 146, z: -36, w: 4.6, d: 26 };
export const LOTUS = { x: 4, z: -88, r: 11 };

/**
 * Near `x, z` the camera steps back and turns towards `to`, so that a tall or wide sight fits:
 * reach, how much further away, and how steeply it looks down.
 */
export const VIEWS = [
  { x: -24, z: 64, reach: 25, to: [-24, 3, 64], zoom: 1.35, tilt: 0.52 },
  { x: -52, z: 110, reach: 23, to: [-52, 7, 97], zoom: 1.75, tilt: 0.46 },
  { x: -16, z: 111, reach: 11, to: [-7, 1, 125], zoom: 1.45, tilt: 0.62 },
  { x: -4, z: 107, reach: 12, to: [-4, 4, 98], zoom: 1.15, tilt: 0.46 },
  { x: 22, z: 105, reach: 13, to: [22, 5.5, 97], zoom: 1.15, tilt: 0.42 },
  { x: 106, z: 104, reach: 27, to: [112, 7, 86], zoom: 1.65, tilt: 0.4 },
  { x: 40, z: 155, reach: 19, to: [40, 4, 149], zoom: 1.45, tilt: 0.58 },
  { x: 40, z: 187, reach: 20, to: [40, 2, 184], zoom: 1.25, tilt: 0.55 },
  { x: 34, z: 223, reach: 24, to: [32, 3, 217], zoom: 1.25, tilt: 0.6 },
  { x: 80, z: 219, reach: 17, to: [80, 4, 211], zoom: 1.3, tilt: 0.58 },
  { x: -14, z: 219, reach: 19, to: [-14, 6, 209], zoom: 1.25, tilt: 0.58 },
  { x: -104, z: 226, reach: 15, to: [-105, 4, 222], zoom: 1.15, tilt: 0.58 },
];

// Paired ramps for jumping the river
export const RAMPS = [
  { x: -40, z: 18.2, dir: -1, len: 5, width: 4.4, rise: 2 },
  { x: -40, z: -1.2, dir: 1, len: 5, width: 4.4, rise: 2 },
  // Off the top of the mountain
  { x: -42, z: -101.5, dir: 1, len: 5, width: 4.4, rise: 1.8 },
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
  { x: -52, z: 209, w: 17, d: 11 },
  { x: -71, z: 212, w: 12, d: 10 },
];

// One and a bit turns up the terraced mountain
export const CLIMB = [
  [-46, -62],
  ...Array.from({ length: 27 }, (_, i) => {
    const t = i / 26;
    const a = 0.12 + t * Math.PI * 2.5;
    const r = 42 - 36 * t;
    return [SUMMIT.x - Math.sin(a) * r, SUMMIT.z + Math.cos(a) * r];
  }),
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
      [-122, STREET_A],
      [134, STREET_A],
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
  // Over the railway and round the foot of the hills
  ...[-46, 46].map(x => ({
    w: 5,
    pts: [
      [x, STREET_B],
      [x, -64],
    ],
  })),
  {
    w: 5,
    pts: [
      [-46, -64],
      [46, -64],
    ],
  },
  { w: 4.4, pts: CLIMB },
  {
    w: 4,
    pts: [
      [46, -64],
      [46, -78],
      [54, -90],
      [44, -99],
      [46, -110],
    ],
  },
  // Seaside loop
  {
    w: 4.6,
    pts: [
      [134, STREET_A],
      [158, STREET_A],
      [172, 4],
      [160, 20],
      [142, 18],
      [132, 6],
      [134, STREET_A],
    ],
  },
  {
    w: 4,
    pts: [
      [158, STREET_A],
      [166, -18],
      [176, -29],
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
  // From Hà Nội to the bay, then down the country
  {
    w: 5,
    pts: [
      [LONG_BIEN.x, SOUTH_ROAD],
      [LONG_BIEN.x, 50],
    ],
  },
  {
    w: 5.2,
    pts: [
      [LONG_BIEN.x, 74],
      [LONG_BIEN.x, HANOI_ROAD],
    ],
  },
  {
    w: 5.4,
    pts: [
      [-70, HANOI_ROAD],
      [44, HANOI_ROAD],
      [58, 106.4],
      [82, 106],
      [98, 105],
      [BAY.x, BAY.z],
    ],
  },
  {
    w: 5,
    pts: [
      [24, HANOI_ROAD],
      [18, 128],
      [14, 146],
      [19, 156],
      [30, 158],
      [40, 159],
      [GOLDEN.x, 164],
      [GOLDEN.x, 172],
    ],
  },
  {
    w: 5,
    pts: [
      [GOLDEN.x, 192],
      [GOLDEN.x, SOUTH_AVENUE],
    ],
  },
  {
    w: 5.4,
    pts: [
      [80, SOUTH_AVENUE],
      [-50, SOUTH_AVENUE],
      [-76, 223],
      [CAPE.x + 2, CAPE.z + 1],
    ],
  },
];

export const riverZ = x => 12 + 4 * Math.sin(x * 0.045);
export const riverHalf = x => 6 + 5 * smoothstep(10, 45, x);

const LANDS = [
  { x: 0, z: -2, rx: 84, rz: 52 },
  { x: 0, z: -100, rx: 92, rz: 56 },
  { x: 152, z: -14, rx: 42, rz: 50 },
  { x: -142, z: -14, rx: 40, rz: 46 },
  { x: -20, z: 104, rx: 66, rz: 30 },
  { x: 66, z: 106, rx: 36, rz: 9 },
  { x: 109, z: 104, rx: 21, rz: 18 },
  { x: 26, z: 132, rx: 17, rz: 16 },
  { x: 38, z: 152, rx: 38, rz: 22 },
  { x: 10, z: 214, rx: 96, rz: 24 },
  { x: -92, z: 224, rx: 27, rz: 13 },
];

const coast = (x, z) => {
  const wobble = Math.sin(x * 0.16 + 1) * 1.1 + Math.sin(z * 0.21 + x * 0.05) * 1.2;
  let best = -Infinity;
  LANDS.forEach(l => {
    const u = ((x - l.x) / l.rx) ** 2;
    const v = ((z - l.z) / l.rz) ** 2;
    best = Math.max(best, (1 - Math.sqrt(Math.sqrt(u * u + v * v))) * l.rz);
  });
  return best + wobble;
};

const toClimb = (x, z) => {
  let best = Infinity;
  for (let i = 1; i < CLIMB.length; i++) {
    const [ax, az] = CLIMB[i - 1];
    const dx = CLIMB[i][0] - ax;
    const dz = CLIMB[i][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};

const STEP = 1.5;
const hillHeight = (x, z) => {
  let total = 0;
  HILLS.forEach(hill => {
    const d = Math.hypot(x - hill.x, z - hill.z);
    if (d >= hill.r) {
      return;
    }
    const smooth = hill.h * smoothstep(hill.r, hill.flat, d);
    if (!hill.terraced) {
      total += smooth;
      return;
    }
    const wavy = smooth + Math.sin(x * 0.21) * Math.sin(z * 0.17) * 0.5 * smoothstep(0, 2, smooth);
    const level = Math.floor(wavy / STEP);
    const terrace = STEP * (level + smoothstep(0.7, 1, wavy / STEP - level));
    const cut = smoothstep(2.6, 4.6, toClimb(x, z)) * smoothstep(8, 11, d);
    total += smooth + (Math.max(0, terrace) - smooth) * cut;
  });
  return total;
};

/** Where rice grows on the mountain, 0 to 1. */
export const terraceAt = (x, z) => {
  const [hill] = HILLS;
  const d = Math.hypot(x - hill.x, z - hill.z);
  return d > hill.r - 3 || d < 11 || toClimb(x, z) < 4.2 ? 0 : 1;
};

const PONDS = [
  { ...ONE_PILLAR, rx: 7.6, rz: 7.6, square: true },
  { ...SWORD_LAKE, rx: 17, rz: 7 },
  { x: 60, z: 156, rx: 8, rz: 6 },
];

const shape = (x, z) => {
  const beach = coast(x, z) * 0.6;
  const river =
    Math.abs(x) < 96 && z > -10 && z < 34 ? Math.abs(z - riverZ(x)) - riverHalf(x) : Infinity;
  let pond = Math.hypot(x - LOTUS.x, (z - LOTUS.z) * 1.4) - LOTUS.r;
  if (z > 70) {
    PONDS.forEach(p => {
      if (p.square) {
        pond = Math.min(pond, Math.max(Math.abs(x - p.x) - p.rx, Math.abs(z - p.z) - p.rz));
        return;
      }
      const r = Math.min(p.rx, p.rz);
      pond = Math.min(pond, Math.hypot((x - p.x) / p.rx, (z - p.z) / p.rz) * r - r);
    });
    if (z > 180) {
      pond = Math.min(pond, Math.abs(x - COVERED.x) - 3.2); // the canal in Hội An
    }
  }
  const wet = DEEP * (1 - smoothstep(-3.6, 1.4, Math.min(beach, river, pond)));
  // The holiday beach is wider than the rest: low enough to be sand, high enough to stay dry
  const sand = smoothstep(22, 24, z) * smoothstep(124, 131, x) * (1 - smoothstep(174, 180, x));
  return Math.min(wet, -0.36 * sand) + hillHeight(x, z) * smoothstep(1, 8, beach);
};

// Worked out once on a half-metre grid; the ground, the grass and the wheels all read this
export const GRID_W = WORLD_W * 2;
export const GRID_D = WORLD_D * 2;
let grid = null;
/** Shapes all the land ahead of time, a few rows at a go. */
export const raiseLand = async () => {
  if (grid) {
    return;
  }
  const rows = new Float32Array(GRID_W * GRID_D);
  for (let j = 0; j < GRID_D; j++) {
    for (let i = 0; i < GRID_W; i++) {
      rows[j * GRID_W + i] = shape(WORLD_X0 + (i + 0.5) / 2, WORLD_Z0 + (j + 0.5) / 2);
    }
    if (due()) {
      await rest();
    }
  }
  grid = rows;
};

export const heightGrid = () => {
  if (!grid) {
    grid = new Float32Array(GRID_W * GRID_D);
    for (let j = 0; j < GRID_D; j++) {
      for (let i = 0; i < GRID_W; i++) {
        grid[j * GRID_W + i] = shape(WORLD_X0 + (i + 0.5) / 2, WORLD_Z0 + (j + 0.5) / 2);
      }
    }
  }
  return grid;
};

/** Height of the land itself, without bridges or ramps. */
export const landHeight = (x, z) => {
  const g = heightGrid();
  const u = (x - WORLD_X0) * 2 - 0.5;
  const v = (z - WORLD_Z0) * 2 - 0.5;
  if (u < 0 || v < 0 || u >= GRID_W - 1 || v >= GRID_D - 1) {
    return DEEP;
  }
  const i = Math.floor(u);
  const j = Math.floor(v);
  const fx = u - i;
  const fz = v - j;
  const o = j * GRID_W + i;
  return (
    (g[o] * (1 - fx) + g[o + 1] * fx) * (1 - fz) +
    (g[o + GRID_W] * (1 - fx) + g[o + GRID_W + 1] * fx) * fz
  );
};

export const bridgeHeight = (x, z) => {
  for (const b of BRIDGES) {
    const along = b.axis === 'z' ? z - b.z : x - b.x;
    const across = b.axis === 'z' ? x - b.x : z - b.z;
    const u = along / b.half;
    if (Math.abs(across) <= b.width / 2 && Math.abs(u) <= 1) {
      return b.rise * (1 - u * u);
    }
  }
  return -Infinity;
};

export const rampHeight = (x, z) => {
  for (const r of RAMPS) {
    if (Math.abs(x - r.x) <= r.width / 2) {
      const u = ((z - r.z) * r.dir) / r.len + 0.5;
      if (u >= 0 && u <= 1) {
        return landHeight(r.x, r.z) + r.rise * Math.pow(u, 1.4);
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

export const toU = x => clamp((x - WORLD_X0) / WORLD_W);
export const toV = z => clamp((z - WORLD_Z0) / WORLD_D);
