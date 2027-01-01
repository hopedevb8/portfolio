import * as THREE from 'three';
import { Builder } from './builder';
import {
  CLIMB,
  FAIR,
  LOTUS,
  RAIL_Z,
  SOUTH_ROAD,
  BAY,
  CAPE,
  GOLDEN,
  HANOI_ROAD,
  LONG_BIEN,
  SOUTH_AVENUE,
  START,
  STREET_A,
  STREET_B,
  WATER_Y,
  groundHeight,
  landHeight,
  riverZ,
} from './layout';
import { rest } from './pace';
import { REVEAL_CUT, REVEAL_FRAG, REVEAL_VERT, reveal } from './reveal';
import { angleDiff, clamp, damp, makeRng } from './util';

const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

/** Many copies of one small model. Part `tint` takes a colour per copy, `plain` keeps its own. */
const crowd = (scene, material, count, parts) => {
  const o = new THREE.Object3D();
  o.rotation.order = 'YXZ';
  const c = new THREE.Color();
  const meshes = Object.entries(parts).map(([name, build]) => {
    const b = new Builder();
    build(b);
    const mesh = new THREE.InstancedMesh(b.geometry(), material, count);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.tint = name === 'tint';
    mesh.userData.crowd = true;
    scene.add(mesh);
    return mesh;
  });
  return {
    color: (i, hex) =>
      meshes.filter(m => m.userData.tint).forEach(m => m.setColorAt(i, c.set(hex))),
    put(i, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      o.scale.setScalar(s);
      o.updateMatrix();
      meshes.forEach(m => m.setMatrixAt(i, o.matrix));
    },
    hide: i => meshes.forEach(m => m.setMatrixAt(i, HIDDEN)),
    done: () => meshes.forEach(m => (m.instanceMatrix.needsUpdate = true)),
  };
};

/** A closed route sampled by distance. */
const route = points => {
  const pts = [];
  const n = points.length;
  points.forEach((p, i) => {
    const prev = points[(i + n - 1) % n];
    const next = points[(i + 1) % n];
    const toward = q => {
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const k = Math.min(3, d / 3) / d;
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    };
    pts.push(toward(prev), toward(next));
  });
  const lengths = [0];
  for (let i = 1; i <= pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const [bx, bz] = pts[i % pts.length];
    lengths.push(lengths[i - 1] + Math.hypot(bx - ax, bz - az));
  }
  const total = lengths[lengths.length - 1];
  return {
    total,
    at(distance) {
      const d = ((distance % total) + total) % total;
      let i = 1;
      while (lengths[i] < d) {
        i += 1;
      }
      const t = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      const [ax, az] = pts[i - 1];
      const [bx, bz] = pts[i % pts.length];
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, h: Math.atan2(bx - ax, bz - az) };
    },
  };
};

const thereAndBack = line => [...line, ...line.slice(1, -1).reverse()];

const scooter = b => {
  b.torus('#22283a', 0.27, 0.075, 0, 0.33, 0.72, { ry: Math.PI / 2, seg: 14, rings: 5 });
  b.torus('#22283a', 0.27, 0.075, 0, 0.33, -0.62, { ry: Math.PI / 2, seg: 14, rings: 5 });
  b.box('#22283a', 0.34, 0.14, 0.85, 0, 0.88, -0.28, { round: 0.05 });
  b.tube(
    '#4b566b',
    [
      [-0.34, 1.28, 0.42],
      [0, 1.22, 0.55],
      [0.34, 1.28, 0.42],
    ],
    0.035,
    { seg: 4, sides: 5 },
  );
  b.cyl('#ffe9a8', 0.09, 0.09, 0.08, 0, 1.08, 0.72, { rx: Math.PI / 2, seg: 8 });
  b.ball('#efbd97', 0.17, 0, 1.92, 0.02, { seg: 10, rings: 8 });
  [1, -1].forEach(s => {
    b.tube(
      '#3b4a6b',
      [
        [s * 0.12, 0.98, -0.2],
        [s * 0.22, 0.95, 0.24],
        [s * 0.2, 0.45, 0.2],
      ],
      0.09,
      { seg: 4, sides: 6 },
    );
    b.tube(
      '#efbd97',
      [
        [s * 0.2, 1.55, 0],
        [s * 0.34, 1.3, 0.24],
        [s * 0.32, 1.28, 0.42],
      ],
      0.055,
      { seg: 4, sides: 6 },
    );
  });
};
const scooterPaint = b => {
  b.box('#ffffff', 0.3, 0.36, 0.95, 0, 0.5, -0.3, { round: 0.1 });
  b.box('#ffffff', 0.46, 0.75, 0.12, 0, 0.5, 0.52, { rx: -0.25, round: 0.04, ao: 1 });
  b.box('#ffffff', 0.2, 0.1, 0.55, 0, 0.62, 0.74, { round: 0.04 });
  b.add(new THREE.CapsuleGeometry(0.2, 0.36, 3, 10), '#ffffff', 0, 1.36, -0.08, { rx: 0.12 });
  b.add(
    new THREE.SphereGeometry(0.21, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55),
    '#ffffff',
    0,
    1.96,
    0,
  );
};
// What people here really do carry on two wheels
const LOADS = [
  b => {
    for (let i = 0; i < 6; i++) {
      b.cyl(
        ['#e2452f', '#2f73d0', '#2aa07f', '#fbbc2a', '#ff8fb4', '#2f73d0'][i],
        0.46 - i * 0.02,
        0.36,
        0.34,
        (i % 2) * 0.06,
        0.95 + i * 0.33,
        -0.62,
        { seg: 10, ao: 1 },
      );
    }
  },
  b => {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4;
      const r = 0.25 + (i % 5) * 0.13;
      b.ball(
        ['#ff5a6a', '#fbbc2a', '#5be2d4', '#ff8fb4', '#8dba3f'][i % 5],
        0.27,
        Math.cos(a) * r,
        2.7 + (i % 4) * 0.36,
        -0.7 + Math.sin(a) * r,
        { seg: 9, rings: 7, s: [1, 1.15, 1] },
      );
    }
    b.cyl('#ffffff', 0.012, 0.012, 1.9, 0, 0.9, -0.7, { seg: 4 });
  },
  b => {
    b.cyl('#c0603c', 0.36, 0.26, 0.45, 0, 0.94, -0.68, { seg: 10 });
    b.add(new THREE.ConeGeometry(0.62, 1.7, 9), '#3f8f3a', 0, 2.2, -0.68, { ao: 0.7 });
    for (let i = 0; i < 22; i++) {
      const t = i / 22;
      const a = i * 2.4;
      b.ball(
        '#ff9a2c',
        0.085,
        Math.cos(a) * 0.58 * (1 - t),
        1.45 + t * 1.45,
        -0.68 + Math.sin(a) * 0.58 * (1 - t),
        { seg: 6, rings: 4 },
      );
    }
  },
  b => {
    [1, -1].forEach(s => {
      b.box('#b98a4c', 0.5, 0.7, 0.8, s * 0.48, 0.5, -0.6, { ao: 0.8 });
      [0, 1].forEach(k => {
        b.ball('#ffffff', 0.17, s * 0.48, 1.26, -0.8 + k * 0.4, { seg: 8, rings: 6 });
        b.ball('#ff9a2c', 0.06, s * 0.48, 1.28, -0.61 + k * 0.4, { seg: 6, rings: 4 });
      });
    });
  },
];

const createTraffic = (scene, material, rng, count) => {
  const inner = [
    [-46, STREET_A],
    [-46, STREET_B],
    [46, STREET_B],
    [46, STREET_A],
  ];
  const routes = [
    route(inner),
    route([...inner].reverse()),
    route([
      [-46, STREET_B],
      [-46, -64],
      [46, -64],
      [46, STREET_B],
    ]),
    route(
      thereAndBack([
        [-62, SOUTH_ROAD],
        [-40, SOUTH_ROAD + 0.8],
        [-20, SOUTH_ROAD - 0.4],
        [0, SOUTH_ROAD],
        [22, SOUTH_ROAD + 0.6],
        [58, SOUTH_ROAD],
      ]),
    ),
    route([
      [134, STREET_A],
      [158, STREET_A],
      [171, 4],
      [160, 19],
      [142, 17.5],
      [132.4, 6],
    ]),
    route(
      thereAndBack([
        [-120, STREET_A],
        [-46, STREET_A],
        [46, STREET_A],
        [130, STREET_A],
      ]),
    ),
    route(thereAndBack(CLIMB.slice(1, -2))),
    route(
      thereAndBack([
        [LONG_BIEN.x, SOUTH_ROAD + 4],
        [LONG_BIEN.x, HANOI_ROAD],
        [44, HANOI_ROAD],
        [58, 106.4],
        [98, 105],
        [BAY.x - 4, BAY.z],
      ]),
    ),
    route(
      thereAndBack([
        [-66, HANOI_ROAD],
        [24, HANOI_ROAD],
        [18, 128],
        [14.6, 146],
        [23, 157.6],
        [GOLDEN.x, 159],
        [GOLDEN.x, SOUTH_AVENUE],
        [-50, SOUTH_AVENUE],
        [-76, 223],
        [CAPE.x + 8, CAPE.z + 0.6],
      ]),
    ),
  ];
  const share = [0, 1, 5, 2, 3, 7, 4, 8, 1, 6, 8, 3, 5, 0, 4, 1, 6, 5, 7, 8, 0, 2, 8, 5, 8];
  const paints = [
    '#e2452f',
    '#2f73d0',
    '#fbbc2a',
    '#f4f6fb',
    '#2aa07f',
    '#ff8fb4',
    '#8a5bd0',
    '#ff9a3c',
  ];
  const bikes = crowd(scene, material, count, { tint: scooterPaint, plain: scooter });
  const loads = LOADS.map(build => crowd(scene, material, Math.ceil(count / 4), { plain: build }));
  const riders = Array.from({ length: count }, (_, i) => {
    bikes.color(i, paints[i % paints.length]);
    const path = routes[share[i % share.length]];
    // Nobody in front of the opening view
    let d = rng() * path.total;
    for (let p = path.at(d); Math.hypot(p.x - START.x, p.z - START.z) < 34; p = path.at(d)) {
      d += 9;
    }
    return {
      path,
      d,
      v: 0,
      cruise: 5.4 + rng() * 3.2,
      x: 0,
      z: 0,
      h: null,
      lean: 0,
      r: 0.7,
      h2: 0,
      honk: 0,
      side: 1.25, // keeps right
      stuck: 0,
      pass: 0,
      around: 0,
    };
  });
  return {
    riders,
    update(dt, bike, gate, onHonk) {
      const { pos } = bike.state;
      riders.forEach((r, i) => {
        const ahead = r.path.at(r.d + 1.4);
        const { side } = r;
        const tx = ahead.x - Math.cos(ahead.h) * side;
        const tz = ahead.z + Math.sin(ahead.h) * side;
        const blocked = (x, z, reach) => {
          const dx = x - r.x;
          const dz = z - r.z;
          const f = dx * Math.sin(r.h || 0) + dz * Math.cos(r.h || 0);
          return (
            f > 0 && f < reach && Math.abs(dx * Math.cos(r.h || 0) - dz * Math.sin(r.h || 0)) < 1.3
          );
        };
        const player = Math.abs(pos.y - r.y) < 2 && blocked(pos.x, pos.z, 4.2);
        // Tired of waiting behind the player: swing out and go round
        r.stuck = player ? r.stuck + dt : 0;
        if (r.stuck > 1.6 && r.pass <= 0) {
          const lane = r.side - (pos.x - r.x) * Math.cos(r.h) + (pos.z - r.z) * Math.sin(r.h);
          r.around = lane > 0 ? lane - 2.5 : lane + 2.5;
          r.pass = 3.5;
        }
        r.pass -= dt;
        r.side = damp(r.side, r.pass > 0 ? r.around : 1.25, 2, dt);
        const queue = riders.some(
          q =>
            q !== r &&
            Math.abs(q.x - r.x) < 5 &&
            Math.abs(q.z - r.z) < 5 &&
            Math.cos((q.h || 0) - (r.h || 0)) > 0.3 &&
            blocked(q.x, q.z, 3),
        );
        const toRail = (RAIL_Z - r.z) * Math.sign(Math.cos(r.h || 0));
        const wait = gate && toRail > 2.6 && toRail < 5.5 && Math.abs(Math.cos(r.h || 0)) > 0.7;
        r.v = damp(
          r.v,
          queue || wait ? 0 : player ? (r.pass > 0 ? 1.6 : 0) : r.cruise,
          player || wait ? 7 : 2.2,
          dt,
        );
        if (player && r.honk <= 0 && Math.hypot(pos.x - r.x, pos.z - r.z) < 4) {
          r.honk = 3 + rng() * 3;
          onHonk();
        }
        r.honk -= dt;
        r.d += r.v * dt;
        const first = r.h === null;
        const before = r.h || 0;
        r.x = first ? tx : damp(r.x, tx, 5, dt);
        r.z = first ? tz : damp(r.z, tz, 5, dt);
        r.h = first ? ahead.h : before + angleDiff(before, ahead.h) * (1 - Math.exp(-5 * dt));
        r.lean = damp(
          r.lean,
          clamp((-angleDiff(before, r.h) / Math.max(dt, 0.001)) * 0.12, -0.35, 0.35),
          6,
          dt,
        );
        r.y = groundHeight(r.x, r.z);
        const slope = -Math.atan2(
          groundHeight(r.x + Math.sin(r.h) * 0.6, r.z + Math.cos(r.h) * 0.6) - r.y,
          0.6,
        );
        const bob = Math.sin(r.d * 3) * 0.015;
        const pitch = clamp(slope, -0.6, 0.6);
        bikes.put(i, r.x, r.y + bob, r.z, r.h, pitch, r.lean, 1.12);
        if (i % 4 < 4) {
          loads.forEach((load, k) => {
            if (i % 4 === k) {
              load.put(Math.floor(i / 4), r.x, r.y + bob, r.z, r.h, pitch, r.lean, 1.12);
            }
          });
        }
      });
      bikes.done();
      loads.forEach(load => load.done());
    },
  };
};

const createPeople = (scene, material, rng, count) => {
  const people = crowd(scene, material, count, {
    tint: b => {
      b.add(new THREE.CapsuleGeometry(0.21, 0.4, 3, 10), '#ffffff', 0, 1.05, 0, { ao: 0.85 });
      [1, -1].forEach(s =>
        b.tube(
          '#ffffff',
          [
            [s * 0.2, 1.3, 0],
            [s * 0.32, 1.02, 0.06],
            [s * 0.3, 0.84, 0.14],
          ],
          0.065,
          { seg: 3, sides: 6 },
        ),
      );
    },
    plain: b => {
      b.ball('#efbd97', 0.17, 0, 1.62, 0, { seg: 10, rings: 8 });
      b.ball('#1c1a22', 0.175, 0, 1.66, -0.03, { seg: 10, rings: 8 });
      b.ball('#efbd97', 0.15, 0, 1.6, 0.05, { seg: 10, rings: 8 });
    },
  });
  const hats = crowd(scene, material, count, {
    plain: b => b.add(new THREE.ConeGeometry(0.46, 0.32, 14), '#ecd9a4', 0, 1.86, 0, { ao: 0.9 }),
  });
  const legs = crowd(scene, material, count * 2, {
    plain: b => b.cyl('#3b4a6b', 0.085, 0.075, 0.78, 0, -0.78, 0, { seg: 7 }),
  });
  const poles = crowd(scene, material, Math.ceil(count / 5), {
    plain: b => {
      b.tube(
        '#a4713f',
        [
          [-1.1, 1.36, 0],
          [0, 1.5, 0],
          [1.1, 1.36, 0],
        ],
        0.03,
        { seg: 6, sides: 5 },
      );
      [1, -1].forEach(s => {
        b.cyl('#b98a4c', 0.36, 0.24, 0.2, s * 1.1, 0.5, 0, { seg: 10 });
        b.cyl('#a4713f', 0.01, 0.01, 0.75, s * 1.1, 0.62, 0, { seg: 3 });
        for (let i = 0; i < 5; i++) {
          b.ball(
            s > 0 ? '#ff9a2c' : '#7fbf45',
            0.12,
            s * 1.1 + Math.cos(i * 1.26) * 0.18,
            0.76,
            Math.sin(i * 1.26) * 0.18,
            { seg: 6, rings: 5 },
          );
        }
      });
    },
  });
  const walks = [
    [
      [-42, STREET_A - 3.1],
      [-3.4, STREET_A - 3.1],
    ],
    [
      [4, STREET_A - 3.1],
      [42, STREET_A - 3.1],
    ],
    [
      [-37, STREET_B - 3.1],
      [37, STREET_B - 3.1],
    ],
    [
      [-37, STREET_B - 3.1],
      [37, STREET_B - 3.1],
    ],
    [
      [-8, SOUTH_ROAD - 2.9],
      [-58, SOUTH_ROAD - 2.9],
    ],
    [
      [8.5, 28],
      [17, 26.5],
    ],
    [
      [136, 22.4],
      [166, 20.6],
    ],
    [
      [137, -1],
      [150, 12],
    ],
    [
      [-10, -66.8],
      [34, -67.4],
    ],
    [
      [46, 34],
      [60, 34],
    ],
    [
      [-18, HANOI_ROAD + 3.2],
      [12, HANOI_ROAD + 3.2],
    ],
    [
      [18, 104.6],
      [27, 104.6],
    ],
    [
      [BAY.x - 3, BAY.z + 5],
      [BAY.x + 9, BAY.z + 3],
    ],
    [
      [32, 153.4],
      [48, 153.4],
    ],
    [
      [23, SOUTH_AVENUE - 5],
      [62, SOUTH_AVENUE - 5],
    ],
    [
      [-26, SOUTH_AVENUE - 5],
      [-3, SOUTH_AVENUE - 5],
    ],
  ];
  const shirts = [
    '#e2452f',
    '#f4f6fb',
    '#2f73d0',
    '#fbbc2a',
    '#ff8fb4',
    '#7a4d8c',
    '#2aa07f',
    '#b8dff0',
  ];
  const all = Array.from({ length: count }, (_, i) => {
    people.color(i, shirts[Math.floor(rng() * shirts.length)]);
    const crowdAtFair = i % 3 === 0;
    const spot = () => {
      const a = rng() * 6.28;
      const d = 4 + Math.sqrt(rng()) * 11;
      return [FAIR.x + Math.cos(a) * d * 0.9, FAIR.z + 4 + Math.sin(a) * d * 0.55];
    };
    const [a, c] = crowdAtFair ? [spot(), spot()] : walks[i % walks.length];
    const t = rng();
    return {
      a,
      c,
      dir: rng() < 0.5 ? 1 : -1,
      x: a[0] + (c[0] - a[0]) * t,
      z: a[1] + (c[1] - a[1]) * t,
      side: (rng() - 0.5) * 0.9,
      h: 0,
      step: rng() * 9,
      pace: 0.9 + rng() * 0.6,
      rest: rng() * 3,
      jump: 0,
      vy: 0,
      y: 0,
      dx: 0,
      dz: 0,
      hat: rng() < 0.6,
    };
  });
  return {
    update(dt, bike, onYelp) {
      const { pos, vel, speed } = bike.state;
      all.forEach((p, i) => {
        const [gx, gz] = p.dir > 0 ? p.c : p.a;
        const dx = gx - p.x;
        const dz = gz - p.z;
        const d = Math.hypot(dx, dz);
        let going = 0;
        if (p.rest > 0) {
          p.rest -= dt;
        } else if (d < 0.6) {
          p.dir *= -1;
          p.rest = rng() * 4;
        } else {
          going = p.pace;
          p.x += (dx / d) * going * dt;
          p.z += (dz / d) * going * dt;
          p.h += angleDiff(p.h, Math.atan2(dx, dz)) * (1 - Math.exp(-7 * dt));
        }
        // Jump clear of the bike, then stroll back to the line
        const ox = p.x + p.dx - (pos.x + vel.x * 0.18);
        const oz = p.z + p.dz + p.side - (pos.z + vel.z * 0.18);
        const near = Math.hypot(ox, oz) || 0.01;
        if (near < 2 && Math.abs(speed) > 1.5 && pos.y < p.ground + 2) {
          p.dx += (ox / near) * 9 * dt;
          p.dz += (oz / near) * 9 * dt;
          if (p.y <= 0) {
            p.vy = 4.6;
            onYelp();
          }
        } else {
          p.dx = damp(p.dx, 0, 0.9, dt);
          p.dz = damp(p.dz, 0, 0.9, dt);
        }
        p.vy -= 15 * dt;
        p.y = Math.max(0, p.y + p.vy * dt);
        if (p.y === 0) {
          p.vy = Math.max(0, p.vy);
        }
        p.step += going * dt * 6.5;
        const x = p.x + p.dx;
        const z = p.z + p.dz + p.side;
        p.ground = Math.max(0, landHeight(x, z));
        const y = p.ground + p.y + Math.abs(Math.sin(p.step)) * 0.05 * going;
        people.put(i, x, y, z, p.h, 0.04 * going, Math.sin(p.step) * 0.03);
        if (p.hat) {
          hats.put(i, x, y, z, p.h);
        } else {
          hats.hide(i);
        }
        [1, -1].forEach((s, k) => {
          const swing = Math.sin(p.step) * 0.6 * s * (going ? 1 : 0) + p.y * s * 0.7;
          legs.put(
            i * 2 + k,
            x + Math.cos(p.h) * 0.11 * s,
            y + 0.8,
            z - Math.sin(p.h) * 0.11 * s,
            p.h,
            swing,
          );
        });
        if (i % 5 === 0) {
          poles.put(i / 5, x, y, z, p.h);
        }
      });
      [people, hats, legs, poles].forEach(c => c.done());
    },
  };
};

const createFowl = (scene, material, rng) => {
  const CHICKENS = 26;
  const DUCKS = 18;
  const bird = (hex, comb) => ({
    plain: b => {
      b.ball(hex, 0.24, 0, 0.32, 0, { s: [0.85, 0.9, 1.2], seg: 10, rings: 7 });
      b.ball(hex, 0.13, 0, 0.62, 0.22, { seg: 8, rings: 6 });
      b.add(new THREE.ConeGeometry(0.05, 0.13, 5), '#ff9a2c', 0, 0.61, 0.39, { rx: Math.PI / 2 });
      b.add(new THREE.ConeGeometry(0.13, 0.3, 5), comb ? '#7c4a26' : hex, 0, 0.5, -0.3, {
        rx: -0.9,
      });
      if (comb) {
        b.box('#e2452f', 0.03, 0.1, 0.13, 0, 0.72, 0.21);
        [0.08, -0.08].forEach(x => b.cyl('#ff9a2c', 0.02, 0.02, 0.18, x, 0, 0, { seg: 4 }));
      }
    },
  });
  const hens = crowd(scene, material, CHICKENS, bird('#d98a4a', true));
  const ducks = crowd(scene, material, DUCKS, bird('#ffffff', false));
  const yards = [
    [-24, 30],
    [5, 33],
    [-9, -69],
    [27, -70],
    [-44, 32],
  ];
  const flock = Array.from({ length: CHICKENS }, (_, i) => {
    const [hx, hz] = yards[i % yards.length];
    return {
      hx,
      hz,
      x: hx + rng() * 4 - 2,
      z: hz + rng() * 3 - 1.5,
      tx: hx,
      tz: hz,
      h: rng() * 6,
      wait: rng() * 4,
      scare: 0,
      t: rng() * 9,
    };
  });
  return {
    update(dt, time, bike, onCluck) {
      const { pos, speed } = bike.state;
      flock.forEach((c, i) => {
        const dx = c.x - pos.x;
        const dz = c.z - pos.z;
        const d = Math.hypot(dx, dz) || 0.01;
        if (d < 4.5 && Math.abs(speed) > 1) {
          if (c.scare <= 0) {
            onCluck();
          }
          c.scare = 1.2;
          c.tx = c.x + (dx / d) * 6 + (rng() - 0.5) * 3;
          c.tz = c.z + (dz / d) * 6 + (rng() - 0.5) * 3;
        }
        c.scare -= dt;
        c.wait -= dt;
        const gx = c.tx - c.x;
        const gz = c.tz - c.z;
        const g = Math.hypot(gx, gz);
        const v = c.scare > 0 ? 6.5 : c.wait < 0 ? 0.9 : 0;
        if (g > 0.2 && v) {
          c.x += (gx / g) * v * dt;
          c.z += (gz / g) * v * dt;
          c.h += angleDiff(c.h, Math.atan2(gx, gz)) * (1 - Math.exp(-9 * dt));
        } else if (c.wait < 0) {
          c.wait = 1 + rng() * 4;
          c.tx = c.hx + (rng() - 0.5) * 6;
          c.tz = c.hz + (rng() - 0.5) * 4;
        }
        c.t += dt * (v ? 14 : 3);
        const hop = c.scare > 0 ? Math.abs(Math.sin(c.t)) * 0.75 : 0;
        const peck = v ? 0 : Math.max(0, Math.sin(c.t)) * 0.5;
        hens.put(
          i,
          c.x,
          Math.max(-0.1, landHeight(c.x, c.z)) + hop,
          c.z,
          c.h,
          peck,
          v ? Math.sin(c.t) * 0.13 : 0,
          1.15,
        );
      });
      hens.done();
      for (let i = 0; i < DUCKS; i++) {
        const line = i % 6;
        if (i < 6) {
          const a = time * 0.16 - line * 0.17;
          ducks.put(
            i,
            LOTUS.x + Math.cos(a) * 7.4,
            WATER_Y - 0.1 + Math.sin(time * 2 + i) * 0.02,
            LOTUS.z + Math.sin(a) * 4.9,
            -a,
            0,
            0,
            line ? 0.8 : 1.15,
          );
        } else {
          const away = i < 12 ? 1 : -1;
          const x =
            (i < 12 ? -58 : 20) + Math.sin(time * 0.05 + i * 0.01) * 14 - line * 0.85 * away;
          ducks.put(
            i,
            x,
            WATER_Y - 0.1 + Math.sin(time * 2 + i) * 0.02,
            riverZ(x) + 2,
            Math.cos(time * 0.05) > 0 ? Math.PI / 2 : -Math.PI / 2,
            0,
            0,
            line ? 0.8 : 1.15,
          );
        }
      }
      ducks.done();
    },
  };
};

/** Things with wings: egrets in flocks high up, butterflies close to the ground. */
const createWings = (scene, shared, rng) => {
  const make = (count, scale, tint) => {
    const g = new THREE.BufferGeometry();
    // A butterfly is two flat wings; a bird also has a body, a neck and bent wings
    const v = (tint
      ? [
          [0, 0, 0.5, 1, 0, 0.6, 0, 0, -0.1],
          [0, 0, 0.1, 0.7, 0, -0.7, 0, 0, -0.4],
        ]
      : [
          [0, 0, 1.15, 0.09, 0, 0.25, 0, 0.07, 0.2],
          [0, 0.07, 0.2, 0.09, 0, 0.25, 0.05, 0, -0.75],
          [0, 0, 0.32, 0.62, 0.05, 0.4, 0, 0, -0.18],
          [0.62, 0.05, 0.4, 0.62, 0.05, 0.02, 0, 0, -0.18],
          [0.62, 0.05, 0.4, 1.35, 0, -0.02, 0.62, 0.05, 0.02],
        ]
    ).flatMap(([ax, ay, az, bx, by, bz, cx, cy, cz]) => [
      [ax, ay, az],
      [bx, by, bz],
      [cx, cy, cz],
      [-ax, ay, az],
      [-cx, cy, cz],
      [-bx, by, bz],
    ]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map(() => [0, 1, 0]).flat(), 3));
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    m.onBeforeCompile = shader => {
      shader.uniforms.uTime = shared.time;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
float beat = sin(uTime * ${
            tint ? '15.0' : '6.0'
          } + instanceMatrix[3].y * 9.0 + float(gl_InstanceID)) * ${tint ? '1.1' : '0.55'};
transformed.y += beat * abs(position.x);`,
        );
    };
    const mesh = new THREE.InstancedMesh(g, m, count);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      mesh.setColorAt(i, c.set(tint ? tint[i % tint.length] : '#ffffff'));
    }
    mesh.castShadow = !tint;
    mesh.frustumCulled = false;
    mesh.userData.scale = scale;
    scene.add(mesh);
    return mesh;
  };
  const egrets = make(36, 0.75);
  const flies = make(30, 0.16, ['#fbbc2a', '#ffffff', '#ff8fb4', '#7fc4ff']);
  const o = new THREE.Object3D();
  const seeds = Array.from({ length: 36 }, () => [rng(), rng(), rng()]);
  const flocks = [
    [-20, 20, 30],
    [30, -60, 34],
    [-60, -100, 30],
    [140, -20, 36],
  ];
  return {
    update(time, focus) {
      for (let i = 0; i < 36; i++) {
        const [cx, cz, r] = flocks[i % 4];
        const k = Math.floor(i / 4);
        const a = time * 0.13 * (i % 2 ? 1 : -1) + (i % 4) * 2 - k * 0.055 * (i % 2 ? 1 : -1);
        const wide = r + (k % 2 ? k : -k) * 0.55;
        o.position.set(
          cx + Math.cos(a) * wide,
          12.5 + (i % 4) * 1.5 + Math.sin(time * 0.6 + i) * 0.5 + (i % 4 === 2 ? 12 : 0),
          cz + Math.sin(a) * wide,
        );
        o.rotation.set(0, -a + (i % 2 ? 0 : Math.PI), 0);
        o.scale.setScalar(egrets.userData.scale);
        o.updateMatrix();
        egrets.setMatrixAt(i, o.matrix);
      }
      egrets.instanceMatrix.needsUpdate = true;
      const S = 46;
      for (let i = 0; i < 30; i++) {
        const [p, q, w] = seeds[i];
        const x =
          ((((p * S + Math.sin(time * 0.35 + i) * 2 - focus.x) % S) + S) % S) - S / 2 + focus.x;
        const z =
          ((((q * S + Math.cos(time * 0.29 + i * 2) * 2 - focus.z) % S) + S) % S) - S / 2 + focus.z;
        const land = landHeight(x, z);
        o.position.set(x, land + 0.9 + w * 0.8 + Math.sin(time * 2.3 + i) * 0.3, z);
        o.rotation.set(-0.5, time * 0.5 + i, 0);
        o.scale.setScalar(land > -0.1 ? flies.userData.scale * (1 - shared.night.value * 0.9) : 0);
        o.updateMatrix();
        flies.setMatrixAt(i, o.matrix);
      }
      flies.instanceMatrix.needsUpdate = true;
    },
  };
};

/** Rain, fireflies and drifting petals: a box of particles that travels with the view. */
const createAir = (scene, shared, small) => {
  const layer = (count, o) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
        3,
      ),
    );
    const seeds = new Float32Array(count * 4).map(() => Math.random());
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
    g.instanceCount = count;
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: shared.time,
        uFocus: { value: new THREE.Vector3() },
        uRight: shared.cameraRight,
        uAmount: { value: 0 },
        uReveal: { value: reveal },
      },
      vertexShader: `attribute vec4 aSeed; uniform float uTime, uAmount; uniform vec3 uFocus; uniform vec2 uRight;
varying vec2 vP; varying vec4 vS; ${REVEAL_VERT}
void main(){
  vP = position.xy; vS = aSeed;
  vec3 box = vec3(${o.box.map(n => n.toFixed(1)).join(', ')});
  vec3 p = aSeed.xyz * box + vec3(${o.drift
    .map(n => n.toFixed(2))
    .join(', ')}) * uTime * (0.8 + aSeed.w * 0.4);
  ${o.wander || ''}
  p = mod(p - uFocus, box) - box * 0.5;
  p += uFocus + vec3(0.0, box.y * 0.5 - 0.5, 0.0);
  vec3 right = vec3(uRight.x, 0.0, uRight.y);
  ${o.shape}
  vSeen = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `uniform float uTime, uAmount; varying vec2 vP; varying vec4 vS; ${REVEAL_FRAG}
void main(){ ${o.paint} ${REVEAL_CUT} }`,
    });
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5;
    scene.add(mesh);
    return mesh;
  };
  const rain = layer(small ? 900 : 2600, {
    box: [74, 26, 74],
    drift: [-3, -36, 1.5],
    shape: 'p += right * position.x * 0.035 + vec3(0.09, -1.0, -0.04) * -position.y * 1.5;',
    paint: 'gl_FragColor = vec4(vec3(0.86, 0.93, 1.0), 0.42 * uAmount * (0.4 + vS.w * 0.6));',
  });
  const flies = layer(small ? 70 : 170, {
    box: [64, 4, 64],
    drift: [0, 0, 0],
    add: true,
    wander:
      'p += vec3(sin(uTime * 0.5 + aSeed.w * 40.0), sin(uTime * 0.8 + aSeed.x * 30.0) * 0.4, cos(uTime * 0.4 + aSeed.y * 40.0)) * 1.6;',
    shape: 'p += right * position.x * 0.5 + vec3(0.0, 1.0, 0.0) * position.y * 0.5;',
    paint:
      'float d = length(vP) * 2.0; float blink = pow(0.5 + 0.5 * sin(uTime * 1.8 + vS.w * 50.0), 3.0); float a = pow(max(0.0, 1.0 - d), 2.5) * blink * uAmount; gl_FragColor = vec4(vec3(1.5, 1.9, 0.5) * a * 2.2, 1.0);',
  });
  const petals = layer(small ? 60 : 170, {
    box: [66, 13, 66],
    drift: [1.5, -0.75, 0.7],
    wander:
      'p.x += sin(uTime * 1.3 + aSeed.w * 30.0) * 0.8; p.z += cos(uTime + aSeed.w * 40.0) * 0.6;',
    shape:
      'float t = uTime * 2.2 + aSeed.w * 60.0; vec3 up = normalize(vec3(sin(t) * 0.7, 1.0, cos(t * 0.8) * 0.7)); p += (right * position.x * cos(t) + up * position.y) * 0.24;',
    paint:
      'if (length(vP * vec2(1.5, 1.0)) > 0.5) discard; gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.58), vec3(0.98, 0.72, 0.28), step(0.6, vS.w)) * (0.65 + vP.y * 0.4), uAmount); \n#include <colorspace_fragment>\n',
  });
  return {
    update(focus) {
      const wet = shared.wet.value;
      const dark = Math.max(0, (shared.night.value - 0.5) * 2) * (1 - wet);
      [
        [rain, wet],
        [flies, dark],
        [petals, 1 - Math.max(wet, dark * 0.6)],
      ].forEach(([mesh, amount]) => {
        mesh.visible = amount > 0.02;
        mesh.material.uniforms.uAmount.value = amount;
        mesh.material.uniforms.uFocus.value.copy(focus);
      });
    },
  };
};

/** Paper lanterns: some float down the river at night, others can be let go into the sky. */
const createLanterns = (scene, materials, shared, rng) => {
  const COUNT = 44;
  const b = new Builder();
  b.box('#ffb347', 0.5, 0.5, 0.5, 0, 0, 0, { glow: true, ao: 1 });
  const paper = new THREE.InstancedMesh(b.geometry('glow'), materials.glow, COUNT);
  paper.frustumCulled = false;
  const s = new Builder();
  s.cyl('#ff9a4a', 0.55, 0.42, 1.1, 0, -0.5, 0, { glow: true, ao: 0.75 });
  const balloon = new THREE.InstancedMesh(s.geometry('glow'), materials.glow, 48);
  balloon.frustumCulled = false;
  scene.add(paper, balloon);
  const c = new THREE.Color();
  const seeds = Array.from({ length: COUNT }, (_, i) => {
    paper.setColorAt(i, c.set(['#ffffff', '#ffc9d6', '#fff0b0', '#c9ffe6'][i % 4]));
    return [rng(), rng()];
  });
  const sky = Array.from({ length: 48 }, () => ({ life: 0 }));
  const o = new THREE.Object3D();
  return {
    release(x, y, z) {
      sky.forEach((l, i) =>
        Object.assign(l, {
          life: 16 + rng() * 5,
          wait: i * 0.09,
          x: x + (rng() - 0.5) * 11,
          y,
          z: z + (rng() - 0.5) * 7,
          v: 1.5 + rng() * 0.9,
        }),
      );
    },
    update(dt, time) {
      const on = clamp((shared.night.value - 0.45) * 3) * (1 - shared.wet.value);
      for (let i = 0; i < COUNT; i++) {
        const x = ((seeds[i][0] * 150 + time * 0.55) % 150) - 72;
        o.position.set(
          x,
          WATER_Y + 0.02 + Math.sin(time * 1.4 + i) * 0.04,
          riverZ(x) + (seeds[i][1] - 0.5) * 9,
        );
        o.rotation.set(0, time * 0.1 + i, 0);
        o.scale.setScalar(on);
        o.updateMatrix();
        paper.setMatrixAt(i, o.matrix);
      }
      paper.instanceMatrix.needsUpdate = true;
      sky.forEach((l, i) => {
        if (l.life > 0) {
          if (l.wait > 0) {
            l.wait -= dt;
          } else {
            l.life -= dt;
            l.y += l.v * dt;
            l.x += Math.sin(time * 0.5 + i) * 0.4 * dt + 0.35 * dt;
          }
        }
        o.position.set(l.x || 0, l.y || 0, l.z || 0);
        o.rotation.set(Math.sin(time + i) * 0.08, i, 0);
        o.scale.setScalar(l.life > 0 && !(l.wait > 0) ? Math.min(1, l.life / 3) : 0);
        o.updateMatrix();
        balloon.setMatrixAt(i, o.matrix);
      });
      balloon.instanceMatrix.needsUpdate = true;
    },
  };
};

const createTrain = (scene, materials) => {
  const LENGTH = 9;
  const CARS = 7;
  const b = new Builder();
  for (let i = 0; i < CARS; i++) {
    b.at(-i * (LENGTH + 0.7), 0, 0, 0, () => {
      const loco = i === 0;
      const hex = loco ? '#cf3a24' : '#2f6fb8';
      b.box('#2a2f3b', LENGTH - 0.6, 0.5, 1.7, 0, 0.35, 0);
      b.box(hex, LENGTH, 2.1, 2.3, 0, 0.8, 0, { round: 0.22, ao: 0.85 });
      b.box('#fff3dc', LENGTH + 0.02, 0.3, 2.34, 0, 1.15, 0, { ao: 1 });
      b.box('#d9dfe5', LENGTH - 0.3, 0.28, 1.9, 0, 2.85, 0, { round: 0.1, ao: 1 });
      for (let k = 0; k < (loco ? 2 : 6); k++) {
        [1, -1].forEach(s =>
          b.box(
            '#ffe2a0',
            loco ? 1.3 : 0.8,
            0.72,
            0.06,
            loco ? 2.6 - k * 5 : -3.4 + k * 1.36,
            1.72,
            s * 1.15,
            { glow: true, ao: 1 },
          ),
        );
      }
      if (loco) {
        b.box('#ffe2a0', 0.08, 0.75, 1.5, LENGTH / 2, 1.8, 0, { glow: true, ao: 1 });
        b.box('#fbbc2a', 0.14, 0.4, 2.2, LENGTH / 2 + 0.02, 0.85, 0, { ao: 1 });
        [0.7, -0.7].forEach(z =>
          b.ball('#fff6cf', 0.2, LENGTH / 2 + 0.02, 1.35, z, { glow: true }),
        );
      }
      [-3, -2, 2, 3].forEach(x =>
        [0.8, -0.8].forEach(z =>
          b.cyl('#1d2230', 0.36, 0.36, 0.16, x, 0.4, z, { rx: Math.PI / 2, seg: 12 }),
        ),
      );
    });
  }
  const group = b.build(materials);
  group.position.set(-900, 0, RAIL_Z);
  scene.add(group);
  const arms = [];
  [-46, 46].forEach(x =>
    [1, -1].forEach(s => {
      const a = new Builder();
      for (let i = 0; i < 6; i++) {
        a.box(i % 2 ? '#ffffff' : '#e2452f', 0.8, 0.13, 0.1, s * (0.4 + i * 0.8), 0, 0, { ao: 1 });
      }
      const arm = a.build(materials);
      arm.position.set(x - s * 3.1, 1.05, RAIL_Z + s * 3.1);
      scene.add(arm);
      arms.push({ arm, s });
    }),
  );
  const START = -330;
  const END = 420;
  const SPEED = 27;
  let head = START;
  let wait = 9;
  let lift = 1;
  const train = {
    gate: false,
    from: -999,
    to: -999,
    update(dt) {
      if (wait > 0) {
        wait -= dt;
        head = START;
      } else {
        head += SPEED * dt;
        if (head > END) {
          wait = 12;
        }
      }
      const tail = head - CARS * (LENGTH + 0.7);
      train.to = head + LENGTH / 2;
      train.from = tail + LENGTH / 2;
      group.visible = wait <= 0;
      group.position.x = head;
      train.gate = wait <= 0 && head > -125 && tail < 50;
      lift = damp(lift, train.gate ? 0 : 1, 3.5, dt);
      arms.forEach(({ arm, s }) => (arm.rotation.z = lift * 1.25 * s));
    },
  };
  return train;
};

const createLion = (scene, materials) => {
  const make = fn => {
    const b = new Builder();
    fn(b);
    const g = b.build(materials);
    scene.add(g);
    return g;
  };
  const head = make(b => {
    b.ball('#e2452f', 0.72, 0, 0, 0, { s: [1.1, 0.9, 1] });
    b.box('#fff3dc', 1.15, 0.22, 0.6, 0, -0.52, 0.42, { round: 0.08, ao: 1 });
    b.box('#fbbc2a', 1.2, 0.18, 0.7, 0, -0.18, 0.5, { round: 0.06, ao: 1 });
    [1, -1].forEach(s => {
      b.ball('#ffffff', 0.25, s * 0.36, 0.26, 0.6);
      b.ball('#16203a', 0.13, s * 0.37, 0.28, 0.8);
      b.ball('#fbbc2a', 0.23, s * 0.75, 0.5, 0, { s: [0.5, 1, 1] });
      b.torus('#ffffff', 0.27, 0.07, s * 0.36, 0.26, 0.58);
    });
    b.ball('#5be2d4', 0.17, 0, 0.72, 0.4);
    b.ball('#fbbc2a', 0.14, 0, 0.05, 0.78);
  });
  const parts = Array.from({ length: 6 }, (_, i) =>
    make(b => {
      b.ball(i % 2 ? '#fbbc2a' : '#e2452f', 0.6, 0, 0, 0, { s: [1, 0.72, 0.8] });
      b.box('#fff3dc', 1.26, 0.12, 0.7, 0, -0.42, 0, { round: 0.04, ao: 1 });
      if (i === 0 || i === 5) {
        [1, -1].forEach(s => b.cyl('#fbbc2a', 0.11, 0.13, 0.85, s * 0.22, -1.25, 0));
      }
    }),
  );
  return {
    update(time) {
      const place = (t, up) => {
        const a = t * 0.7;
        const r = 3.6 + Math.sin(t * 0.9) * 0.7;
        return [FAIR.x + 3 + Math.cos(a) * r, 1.3 + up, FAIR.z + 1.4 + Math.sin(a) * r * 0.6, -a];
      };
      const leap = Math.max(0, Math.sin(time * 1.15)) * 0.8;
      const [x, y, z, h] = place(time, leap + Math.abs(Math.sin(time * 4.6)) * 0.22);
      head.position.set(x, y + 0.25, z);
      head.rotation.set(
        Math.sin(time * 4.6) * 0.25,
        h + Math.sin(time * 2.3) * 0.35,
        Math.sin(time * 3.1) * 0.2,
      );
      parts.forEach((part, i) => {
        const [px, py, pz, ph] = place(
          time - 0.16 - i * 0.13,
          Math.max(0, Math.sin(time * 1.15 - i * 0.12)) * 0.55,
        );
        part.position.set(px, py + Math.sin(time * 9 - i) * 0.07, pz);
        part.rotation.y = ph;
      });
    },
  };
};

const createMist = (scene, shared) => {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uRight: shared.cameraRight,
      uSky: shared.sky,
      uTime: shared.time,
      uNight: shared.night,
      uReveal: { value: reveal },
    },
    vertexShader: `uniform vec2 uRight; uniform float uTime; varying vec2 vUv; ${REVEAL_VERT}
void main(){ vUv = uv; vec4 c = instanceMatrix[3]; float s = instanceMatrix[0][0]; float id = float(gl_InstanceID);
vec3 p = c.xyz + vec3(sin(uTime * 0.07 + id) * 5.0, sin(uTime * 0.2 + id) * 0.4, cos(uTime * 0.05 + id) * 2.0);
p += vec3(uRight.x, 0.0, uRight.y) * position.x * s * 2.3 + vec3(0.0, 0.85, 0.0) * position.y * s;
vSeen = p;
gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform vec3 uSky; uniform float uNight; ${REVEAL_FRAG}
void main(){ vec2 p = vUv * 2.0 - 1.0; float a = 0.0; for (int i = 0; i < 5; i++) { float k = float(i) - 2.0; a = max(a, 1.0 - length((p - vec2(k * 0.27, -abs(k) * 0.13)) * vec2(2.0, 1.5 + abs(k) * 0.3))); }
gl_FragColor = vec4(mix(vec3(1.0), uSky, 0.35 + uNight * 0.5), smoothstep(0.0, 0.8, a) * 0.5);
${REVEAL_CUT}
#include <colorspace_fragment>
}`,
  });
  const spots = [
    [-76, 9, -104, 7],
    [-62, 12, -134, 8],
    [-30, 13, -139, 7],
    [-14, 10, -122, 8],
    [-66, 6.5, -80, 5.5],
    [-18, 7, -87, 6],
    [68, 9, -128, 7],
    [26, 8, -132, 7],
    [-45, 17.5, -126, 6],
  ];
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, spots.length);
  spots.forEach(([x, y, z, s], i) =>
    mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(s, s, s).setPosition(x, y, z)),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
};

/** Everybody and everything that moves on its own. */
export const createLife = async (scene, materials, shared, { small, on }) => {
  const rng = makeRng(88);
  const traffic = createTraffic(scene, materials.solid, rng, small ? 11 : 25);
  await rest();
  const people = createPeople(scene, materials.solid, rng, small ? 30 : 74);
  await rest();
  const fowl = createFowl(scene, materials.solid, rng);
  await rest();
  const wings = createWings(scene, shared, rng);
  await rest();
  const air = createAir(scene, shared, small);
  await rest();
  const lanterns = createLanterns(scene, materials, shared, rng);
  await rest();
  const train = createTrain(scene, materials);
  await rest();
  const lion = createLion(scene, materials);
  createMist(scene, shared);
  return {
    train,
    traffic: traffic.riders,
    release: lanterns.release,
    update(dt, bike, focus) {
      const time = shared.time.value;
      train.update(dt);
      traffic.update(dt, bike, train.gate, on.honk);
      people.update(dt, bike, on.yelp);
      fowl.update(dt, time, bike, on.cluck);
      wings.update(time, focus);
      air.update(focus);
      lanterns.update(dt, time);
      lion.update(time);
    },
  };
};
