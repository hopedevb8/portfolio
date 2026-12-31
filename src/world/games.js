import * as THREE from 'three';
import { Builder } from './builder';
import {
  BAY_ARCH,
  BEN_THANH,
  CAPE,
  CLIMB,
  COVERED,
  GOLDEN,
  LONG_BIEN,
  MY_SON,
  SOUTH_AVENUE,
  STREET_A,
  groundHeight,
} from './layout';

// Somewhere you'd only find by riding there
const TREATS = [
  [-7, 38],
  [-29, 41],
  [-40, 10],
  [-64, 40],
  [22, 24],
  [32, 22],
  [60, 38],
  [0, 12],
  [-46, -20],
  [0, -20],
  [38, -32],
  [62, -28],
  [-46, -57],
  [18, -66],
  [-60, -84],
  [-42, -106],
  [54, -90],
  [40, -121],
  [96, STREET_A],
  [140, 20],
  [176, -30],
  [146, -28],
  [-91, STREET_A],
  [-150, -14],
  [LONG_BIEN.x, LONG_BIEN.z],
  [BAY_ARCH.x, BAY_ARCH.z],
  [GOLDEN.x, GOLDEN.z],
  [COVERED.x, COVERED.z],
  [MY_SON.x + 10, SOUTH_AVENUE],
  [BEN_THANH.x - 12, SOUTH_AVENUE + 3.5],
  [CAPE.x - 5, CAPE.z + 1],
];
export const TREAT_COUNT = TREATS.length;

/** Bánh mì hidden around the map. */
export const createTreats = (scene, materials, found, onFind) => {
  const b = new Builder();
  b.add(new THREE.CapsuleGeometry(0.3, 0.95, 5, 12), '#d9913f', 0, 0, 0, {
    rz: Math.PI / 2,
    s: [1, 1, 0.9],
  });
  b.box('#6fae3c', 1.35, 0.1, 0.56, 0, 0.1, 0.12, { rx: 0.35, round: 0.04, ao: 1 });
  b.box('#e2452f', 1.1, 0.07, 0.5, 0, 0.17, 0.14, { rx: 0.35, round: 0.03, ao: 1 });
  [-0.4, -0.12, 0.16, 0.44].forEach(x =>
    b.box('#f3c77f', 0.06, 0.05, 0.4, x, 0.27, -0.05, { ry: 0.5, rx: 0.0001, ao: 1 }),
  );
  const mesh = new THREE.InstancedMesh(b.geometry(), materials.solid, TREATS.length);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  const g = new Builder();
  g.torus('#ffd34d', 0.95, 0.05, 0, 0, 0, { rx: Math.PI / 2, glow: true, ao: 1 });
  const halo = new THREE.InstancedMesh(
    g.geometry('glow'),
    new THREE.MeshBasicMaterial({ color: '#ffd34d' }),
    TREATS.length,
  );
  halo.frustumCulled = false;
  scene.add(mesh, halo);
  const o = new THREE.Object3D();
  const height = TREATS.map(([x, z]) => Math.max(-0.4, groundHeight(x, z)));
  return {
    update(time, pos) {
      TREATS.forEach(([x, z], i) => {
        const gone = found.has(i);
        if (!gone && Math.hypot(pos.x - x, pos.z - z) < 1.9 && Math.abs(pos.y - height[i]) < 3) {
          found.add(i);
          onFind(x, height[i] + 1.2, z, found.size);
        }
        o.position.set(x, height[i] + 1.25 + Math.sin(time * 2 + i) * 0.15, z);
        o.rotation.set(0.35, time * 1.5 + i, 0);
        o.scale.setScalar(gone ? 0 : 1);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        o.position.y = height[i] + 0.12;
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(gone ? 0 : 0.9 + Math.sin(time * 3 + i) * 0.1);
        o.updateMatrix();
        halo.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      halo.instanceMatrix.needsUpdate = true;
    },
  };
};

export const RACE_START = { x: 0, z: STREET_A, h: Math.PI / 2 };
const COURSE = [
  [20, STREET_A],
  [46, -19],
  [46, -44],
  [30, -64],
  [-20, -64],
  ...[3, 8, 13, 18, 23].map(i => CLIMB[i]),
  CLIMB[CLIMB.length - 1],
];

/** From the main street, over the railway and up to Heaven's Gate, against the clock. */
export const createRace = (scene, materials, { onTick, onPass, onDone }) => {
  const arch = tone => {
    const b = new Builder();
    b.torus(tone, 3, 0.2, 0, 0, 0, { arc: Math.PI, glow: true, seg: 30, ao: 1 });
    const mesh = new THREE.Mesh(
      b.geometry('glow'),
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }),
    );
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  };
  const now = arch('#ffd34d');
  const then = arch('#ffffff');
  then.material.opacity = 0.4;
  const p = new Builder();
  p.add(new THREE.ConeGeometry(0.34, 0.95, 4), '#ffd34d', 0, 0, 0, {
    rx: Math.PI / 2,
    s: [1, 1, 0.5],
    ao: 1,
  });
  const pointer = new THREE.Mesh(p.geometry(), new THREE.MeshBasicMaterial({ color: '#ffd34d' }));
  pointer.visible = false;
  scene.add(pointer);
  let at = -1;
  let time = 0;
  let tick = 0;
  const stand = (mesh, i) => {
    mesh.visible = i < COURSE.length;
    if (mesh.visible) {
      const [x, z] = COURSE[i];
      const [px, pz] = i ? COURSE[i - 1] : [RACE_START.x, RACE_START.z];
      mesh.position.set(x, groundHeight(x, z), z);
      mesh.rotation.y = Math.atan2(x - px, z - pz);
    }
  };
  const show = () => {
    stand(now, at);
    stand(then, at + 1);
  };
  const stop = () => {
    at = -1;
    [now, then, pointer].forEach(mesh => (mesh.visible = false));
  };
  return {
    /** Where the next arch stands, or nothing between races. */
    get target() {
      return COURSE[at];
    },
    get running() {
      return at >= 0;
    },
    start() {
      at = 0;
      time = 0;
      tick = 0;
      pointer.visible = true;
      show();
    },
    stop,
    update(dt, clock, pos) {
      if (at < 0) {
        return;
      }
      time += dt;
      tick -= dt;
      const [x, z] = COURSE[at];
      pointer.position.set(pos.x, pos.y + 5.6 + Math.sin(clock * 5) * 0.12, pos.z);
      pointer.rotation.y = Math.atan2(x - pos.x, z - pos.z);
      now.material.opacity = 0.75 + Math.sin(clock * 6) * 0.25;
      if (Math.hypot(pos.x - x, pos.z - z) < 4.2) {
        at += 1;
        if (at === COURSE.length) {
          stop();
          onDone(time);
          return;
        }
        onPass(at);
        show();
        tick = 0;
      }
      if (tick <= 0) {
        tick = 0.1;
        onTick({ time, gate: at, gates: COURSE.length });
      }
    },
  };
};
