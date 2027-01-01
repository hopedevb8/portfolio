import * as THREE from 'three';
import { shakes } from './builder';
import { landHeight } from './layout';
import { due, rest } from './pace';

/** Leaves scattered over a ball, lit as if the ball were solid: soft from far, leafy up close. */
const leafBall = (rng, count) => {
  const position = [];
  const normal = [];
  const color = [];
  const p = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    p.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize();
    const radius = 0.55 + Math.sqrt(rng()) * 0.52;
    u.set(rng() - 0.5, rng() - 0.5, rng() - 0.5)
      .cross(p)
      .normalize();
    v.crossVectors(p, u)
      .addScaledVector(p, (rng() - 0.5) * 1.6)
      .normalize();
    const s = (0.13 + rng() * 0.09) * Math.sqrt(260 / count);
    const c = p.clone().multiplyScalar(radius);
    const q = [
      [-s * 0.8, 0],
      [0, -s * 1.5],
      [s * 0.8, 0],
      [0, s * 1.5],
    ].map(([a, b]) => c.clone().addScaledVector(u, a).addScaledVector(v, b));
    // Darker inside and underneath, a few leaves catching more light
    const shade =
      (0.5 + 0.5 * (p.y * 0.5 + 0.5)) * (0.55 + 0.5 * ((radius - 0.55) / 0.52)) + rng() * 0.16;
    [0, 1, 2, 0, 2, 3].forEach(k => {
      position.push(...q[k].toArray());
      normal.push(p.x, p.y + 0.15, p.z);
      color.push(shade, shade, shade);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return g;
};

export const createFoliage = async (scene, shared, clusters, rng, small) => {
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true });
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = shared.time;
    shakes(shader, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float ph = instanceMatrix[3].x * 0.4 + instanceMatrix[3].z * 0.3;
transformed.x += sin(uTime * 1.3 + ph + position.y * 2.0) * 0.06 + sin(uTime * 4.1 + position.x * 9.0) * 0.012;
transformed.z += cos(uTime * 1.1 + ph + position.x * 2.0) * 0.05;`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
    );
  };
  const geometry = leafBall(rng, small ? 130 : 260);
  // Gathered by where they stand, so that those in the picture come in as few runs as possible
  const CELL = 40;
  const cells = {};
  clusters.forEach(c => {
    const key = `${Math.floor(c.x / CELL)},${Math.floor(c.z / CELL)}`;
    (cells[key] = cells[key] || []).push(c);
  });
  const o = new THREE.Object3D();
  const color = new THREE.Color();
  const mesh = new THREE.InstancedMesh(geometry, material, clusters.length);
  let i = 0;
  for (const list of Object.values(cells)) {
    if (due()) {
      await rest();
    }
    list.forEach(({ x, y, z, r, hex, flat }) => {
      o.position.set(x, y, z);
      o.rotation.set(0, rng() * 6, 0);
      o.scale.set(r, r * (flat || 0.84), r);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      color.set(hex).offsetHSL((rng() - 0.5) * 0.025, 0, (rng() - 0.5) * 0.06);
      mesh.setColorAt(i, color.multiplyScalar(1.45)); // the leaf shading averages well below 1
      i += 1;
    });
  }
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.crowd = true;
  scene.add(mesh);
};

export const palm = (b, x, z, rng) => {
  const y0 = landHeight(x, z);
  const h = 5 + rng() * 2.6;
  const lean = 0.7 + rng() * 1.2;
  const a = rng() * Math.PI * 2;
  const tip = [x + Math.cos(a) * lean, y0 + h, z + Math.sin(a) * lean];
  b.tube(
    '#b48a5c',
    [
      [x, y0 - 0.2, z],
      [x + Math.cos(a) * lean * 0.3, y0 + h * 0.5, z + Math.sin(a) * lean * 0.3],
      tip,
    ],
    0.15,
    { seg: 8, ao: 0.8 },
  );
  for (let i = 0; i < 4; i++) {
    b.ball(
      '#8a6a2f',
      0.17,
      tip[0] + Math.cos(i * 1.6) * 0.24,
      tip[1] - 0.22,
      tip[2] + Math.sin(i * 1.6) * 0.24,
      { seg: 7, rings: 5 },
    );
  }
  const fronds = 10;
  for (let f = 0; f < fronds; f++) {
    const dir = (f / fronds) * Math.PI * 2 + rng() * 0.3;
    const len = 2.5 + rng() * 0.7;
    const rise = 0.5 + rng() * 0.6;
    const segs = 15;
    const pos = [];
    const at = t => [
      Math.cos(dir) * len * t,
      rise * Math.sin(t * 2.1) * 1.1 - t * t * 1.9,
      Math.sin(dir) * len * t,
    ];
    const side = [-Math.sin(dir), 0, Math.cos(dir)];
    for (let i = 0; i < segs; i++) {
      const p0 = at(i / segs);
      const p1 = at((i + 1) / segs);
      // Slim leaflets, longest a third of the way out, hanging a little and pointing forwards
      const t = (i + 0.5) / segs;
      const width = 0.86 * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) ** 0.7 + 0.1;
      const on = 0.16 + t * 0.2;
      [1, -1].forEach(s => {
        const out = [
          p1[0] + side[0] * s * width + Math.cos(dir) * on,
          p1[1] - 0.16 - width * 0.36 - (i % 3) * 0.05,
          p1[2] + side[2] * s * width + Math.sin(dir) * on,
        ];
        pos.push(...(s > 0 ? [...p0, ...out, ...p1] : [...p0, ...p1, ...out]));
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const normals = new Float32Array(pos.length);
    for (let i = 1; i < normals.length; i += 3) {
      normals[i] = 1;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    b.add(g, f % 2 ? '#93c94a' : '#74b440', ...tip, { kind: 'leaf', ao: 0.85 });
    b.tube(
      '#a9b861',
      [0, 0.35, 0.7, 1].map(t => at(t).map((n, k) => n + tip[k])),
      0.025,
      {
        seg: 6,
        sides: 3,
      },
    );
  }
};

export const stone = (b, x, y, z, r, rng, hex) => {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  const seen = {};
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(n => n.toFixed(2)).join();
    seen[key] = seen[key] || 0.78 + rng() * 0.36;
    p.setXYZ(i, p.getX(i) * seen[key], p.getY(i) * seen[key], p.getZ(i) * seen[key]);
  }
  b.add(g, hex, x, y, z, {
    flat: true,
    s: [r, r * (0.6 + rng() * 0.3), r * (0.75 + rng() * 0.4)],
    ry: rng() * 6,
    ao: 0.7,
    surf: 'rock',
  });
};

/** A few stones lying together, each of them loose. */
export const rocks = (props, x, z, size, rng, kinds) => {
  const lay = (dx, dz, s) =>
    props.push({
      kind: `stone${Math.floor(rng() * kinds)}`,
      x: x + dx * size,
      z: z + dz * size,
      ry: rng() * 6,
      s,
    });
  lay(0, 0, size);
  lay(1.45, 0.6, size * 0.55);
  if (rng() > 0.4) {
    lay(-1.05, 1.05, size * 0.38);
  }
};

/** A limestone tower: sheer grooved sides, a leaning uneven crown, undercut by the tide. */
export const karst = (b, clusters, x, z, r, h, rng) => {
  const rings = 8;
  const around = 19;
  const g = new THREE.CylinderGeometry(1, 1, 1, around, rings, false);
  const p = g.attributes.position;
  // Each groove runs the whole way up; no two stones along it are quite alike
  const grooves = Array.from({ length: around }, (_, i) => (i % 3 ? 0.08 : -0.16) + rng() * 0.24);
  const nudge = Array.from({ length: around * (rings + 1) }, () => [rng(), rng(), rng()]);
  const [leanX, leanZ, oval] = [(rng() - 0.5) * 0.3, (rng() - 0.5) * 0.2, 0.82 + rng() * 0.3];
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5;
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const flat = Math.hypot(p.getX(i), p.getZ(i));
    const slot = Math.round(((a + Math.PI) / (Math.PI * 2)) * around) % around;
    const [n0, n1, n2] = nudge[slot + Math.round(t * rings) * around];
    const swell =
      flat *
      r *
      (t < 0.1 ? 0.88 : 1) *
      (0.93 + grooves[slot] + n0 * 0.16 - t * 0.12) *
      (1 - Math.max(0, t - 0.68) ** 1.5 * 2.4);
    const turn = a + (n1 - 0.5) * 0.3 * flat;
    const loose = t > 0 && flat > 0.1 ? (n2 - 0.5) * h * (t > 0.95 ? 0.2 : 0.09) : 0;
    p.setXYZ(
      i,
      Math.cos(turn) * swell * oval + leanX * r * t * t,
      t * h + loose,
      (Math.sin(turn) * swell) / oval + leanZ * r * t * t,
    );
  }
  b.add(g, ['#c6c6a4', '#cfcaa9', '#bcc09f'][Math.floor(rng() * 3)], x, -2, z, {
    flat: true,
    ao: 0.62,
    surf: 'rock',
  });
  // Pale streaks where the rock face has split off
  for (let i = 0; i < 5; i++) {
    const a = rng() * Math.PI * 2;
    const y = h * (0.25 + rng() * 0.3);
    b.box(
      '#dcd8c6',
      0.7 + rng() * 0.9,
      h * (0.12 + rng() * 0.16),
      0.5,
      x + Math.cos(a) * r * 0.93 * oval,
      y,
      z + (Math.sin(a) * r * 0.93) / oval,
      {
        ry: -a + Math.PI / 2,
        ao: 0.9,
      },
    );
  }
  const n = Math.round(4 + r * 1.6);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * r * 0.78;
    clusters.push({
      x: x + Math.cos(a) * d,
      y: h - 2 + rng() * 0.7,
      z: z + Math.sin(a) * d,
      r: 1.2 + rng() * 1.1,
      hex: rng() < 0.5 ? '#4b8f45' : '#6aa543',
    });
  }
  for (let i = 0; i < 4; i++) {
    const a = rng() * Math.PI * 2;
    clusters.push({
      x: x + Math.cos(a) * r * 1.02,
      y: h * (0.3 + rng() * 0.45) - 2,
      z: z + Math.sin(a) * r * 1.02,
      r: 0.7 + rng() * 0.6,
      hex: '#4b8f45',
    });
  }
};

const BLOSSOM = ['#ff8fb4', '#ffa9c4', '#f77aa6'];
const GREENS = ['#5fa23e', '#79b545', '#4b8f45', '#8dba3f'];

export const tree = (b, clusters, x, z, rng, kind) => {
  const y = landHeight(x, z);
  if (kind === 'pine') {
    const h = 3.4 + rng() * 2;
    b.cyl('#77553c', 0.12, 0.24, h * 0.5, x, y - 0.1, z);
    for (let i = 0; i < 4; i++) {
      const t = i / 4;
      clusters.push({
        x,
        y: y + h * (0.35 + t * 0.72),
        z,
        r: 1.45 * (1 - t * 0.72),
        flat: 0.8,
        hex: ['#2f7350', '#3b8557'][i % 2],
      });
    }
    return;
  }
  if (kind === 'bamboo') {
    for (let i = 0; i < 9; i++) {
      const a = rng() * 6.28;
      const d = rng() * 0.8;
      const lean = 0.6 + rng() * 1.1;
      const h = 4 + rng() * 2.2;
      const [px, pz] = [x + Math.cos(a) * d, z + Math.sin(a) * d];
      const tip = [px + Math.cos(a) * lean, y + h, pz + Math.sin(a) * lean];
      b.tube(
        i % 2 ? '#a3bb4a' : '#86a83c',
        [
          [px, y - 0.1, pz],
          [px + Math.cos(a) * lean * 0.25, y + h * 0.55, pz + Math.sin(a) * lean * 0.25],
          tip,
        ],
        0.065,
        { seg: 5, sides: 5 },
      );
      clusters.push({
        x: tip[0],
        y: tip[1] - 0.4,
        z: tip[2],
        r: 0.8 + rng() * 0.3,
        flat: 1.1,
        hex: '#9cc246',
      });
    }
    return;
  }
  if (kind === 'banana') {
    b.cyl('#9fae52', 0.13, 0.2, 1.7, x, y - 0.1, z);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28 + rng();
      const g = new THREE.PlaneGeometry(0.62, 2.1, 2, 5);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = p.getY(k) / 2.1 + 0.5;
        const wide = p.getX(k) * Math.sin(Math.min(1, t * 1.1 + 0.12) * Math.PI) * 1.3;
        p.setXYZ(k, wide, Math.sin(t * 2.3) * 0.95 + Math.abs(wide) * 0.25, t * 1.75);
      }
      g.computeVertexNormals();
      b.add(g, i % 2 ? '#7fbf45' : '#5da63c', x, y + 1.5, z, { ry: a, kind: 'leaf', ao: 0.8 });
    }
    return;
  }
  const flame = kind === 'flame'; // hoa phượng
  const blossom = kind === 'blossom'; // hoa đào
  const h = (blossom ? 1.7 : 2.1) + rng() * 1.2;
  const size = flame ? 1.5 : 1.15 + rng() * 0.5;
  const bark = blossom ? '#5f4350' : '#8a6448';
  const limbs = [
    [0, 1, 0, 1.1],
    [1, 0.55, 0.3, 0.88],
    [-0.9, 0.5, 0.45, 0.86],
    [0.1, 0.42, -0.95, 0.84],
    [0.55, 1.1, -0.4, 0.7],
    [-0.5, 1.05, 0.2, 0.68],
  ];
  b.tube(
    bark,
    [
      [x, y - 0.2, z],
      [x + (rng() - 0.5) * 0.4, y + h * 0.6, z + (rng() - 0.5) * 0.4],
      [x, y + h + 0.3, z],
    ],
    0.2,
    { seg: 6, ao: 0.75 },
  );
  const own = GREENS[Math.floor(rng() * GREENS.length)];
  limbs.forEach(([dx, dy, dz, r], k) => {
    if (k && k < 4) {
      b.tube(
        bark,
        [
          [x, y + h * 0.65, z],
          [x + dx * size * 0.75, y + h + dy * size * 0.7, z + dz * size * 0.75],
        ],
        0.09,
        { seg: 2, sides: 5 },
      );
    }
    clusters.push({
      x: x + dx * size,
      y: y + h + dy * size,
      z: z + dz * size,
      r: size * r,
      hex: flame ? (k === 3 ? '#6aa53a' : '#ee4a2c') : blossom ? BLOSSOM[k % 3] : own,
    });
  });
};

/** Small flowers in drifts, drawn once and never moved. */
export const createFlowers = (scene, material, spots) => {
  const position = [];
  const normal = [];
  const color = [];
  const tri = (a, b, c, hex) => {
    position.push(...a, ...b, ...c);
    const col = new THREE.Color(hex);
    for (let i = 0; i < 3; i++) {
      normal.push(0, 1, 0);
      color.push(col.r, col.g, col.b);
    }
  };
  tri([-0.02, 0, 0], [0.02, 0, 0], [0, 0.5, 0], '#5c8f3a');
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283;
    const p = (r, t, y) => [Math.cos(t) * r, y, Math.sin(t) * r];
    tri([0, 0.5, 0], p(0.2, a + 0.55, 0.57), p(0.2, a - 0.55, 0.57), '#ffffff');
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  const mesh = new THREE.InstancedMesh(g, material, spots.length);
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  spots.forEach(({ x, z, s, hex }, i) => {
    o.position.set(x, landHeight(x, z), z);
    o.rotation.set((s - 1) * 0.5, x * 7, 0);
    o.scale.setScalar(s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(hex));
  });
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.userData.crowd = true;
  scene.add(mesh);
};
