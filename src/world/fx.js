import * as THREE from 'three';

const COUNT = 760;
const PARTY = ['#fbbc2a', '#cf3a24', '#5be2d4', '#ffffff', '#ff8fa8'];

/** One pool of little squares for dust, splashes, confetti and fireworks. */
export const createFx = scene => {
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.05),
    new THREE.MeshBasicMaterial({ fog: false }),
    COUNT,
  );
  mesh.frustumCulled = false;
  const parts = Array.from({ length: COUNT }, () => ({
    life: 0,
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
  }));
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  dummy.scale.setScalar(0);
  dummy.updateMatrix();
  parts.forEach((_, i) => {
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, color.set('#fff'));
  });
  scene.add(mesh);
  let next = 0;

  const emit = (x, y, z, vx, vy, vz, hex, life, size, gravity, drag) => {
    const part = parts[next];
    part.p.set(x, y, z);
    part.v.set(vx, vy, vz);
    Object.assign(part, { life, max: life, size, gravity, drag, spin: Math.random() * 9 });
    mesh.setColorAt(next, color.set(hex));
    mesh.instanceColor.needsUpdate = true;
    next = (next + 1) % COUNT;
  };
  const r = n => (Math.random() - 0.5) * n;
  const pick = () => PARTY[Math.floor(Math.random() * PARTY.length)];

  const hot = new THREE.Color();
  return {
    fire(x, y, z) {
      for (let i = 0; i < 5; i++) {
        const k = Math.random();
        emit(
          x,
          y,
          z,
          9 + k * 5,
          0.6 + r(2.4),
          3.4 + r(2.6),
          '#fff',
          0.75 + k * 0.45,
          2.6 + k * 2.6,
          -3.5,
          1,
        );
        hot.set(['#ffd34d', '#ff8a2a', '#ff4a1c'][Math.floor(k * 3)]).multiplyScalar(2.6);
        mesh.setColorAt((next + COUNT - 1) % COUNT, hot);
      }
    },
    smoke: (x, y, z) =>
      emit(
        x + r(0.2),
        y,
        z + r(0.2),
        0.5 + r(0.3),
        1.3,
        r(0.3),
        '#e6e3ea',
        2.6,
        2 + Math.random(),
        -0.1,
        0.2,
      ),
    dust: (p, hex) =>
      emit(
        p.x + r(0.4),
        p.y + 0.12,
        p.z + r(0.4),
        r(1.4),
        0.7 + Math.random(),
        r(1.4),
        hex,
        0.55,
        0.9,
        0,
        2.4,
      ),
    leaves(x, y, z, count) {
      for (let i = 0; i < count; i++) {
        const hex = ['#6fae45', '#8dba3f', '#4f9440', '#d9c24a'][i % 4];
        emit(x + r(3.4), y + r(1.6), z + r(3.4), r(3), r(2), r(3), hex, 2 + r(1), 0.9, 3.2, 1.6);
      }
    },
    splash(p) {
      for (let i = 0; i < 46; i++) {
        emit(
          p.x + r(1),
          -0.8,
          p.z + r(1),
          r(7),
          4 + Math.random() * 6,
          r(7),
          i % 3 ? '#dff8f2' : '#7ad6c8',
          1.1,
          1,
          20,
          0.4,
        );
      }
    },
    confetti(x, y, z) {
      for (let i = 0; i < 60; i++) {
        emit(
          x + r(1),
          y,
          z + r(1),
          r(8),
          5 + Math.random() * 6,
          r(8),
          pick(),
          1.7 + Math.random(),
          0.9,
          11,
          1.4,
        );
      }
    },
    firework(x, y, z) {
      const hex = pick();
      for (let i = 0; i < 54; i++) {
        const a = Math.random() * Math.PI * 2;
        const b = Math.acos(2 * Math.random() - 1);
        const v = 9 + Math.random() * 2;
        emit(
          x,
          y,
          z,
          Math.sin(b) * Math.cos(a) * v,
          Math.cos(b) * v,
          Math.sin(b) * Math.sin(a) * v,
          i % 4 ? hex : '#ffffff',
          1.5,
          1.3,
          4,
          1.5,
        );
      }
    },
    update(dt) {
      parts.forEach((part, i) => {
        if (part.life <= 0) {
          return;
        }
        part.life -= dt;
        part.v.y -= part.gravity * dt;
        part.v.multiplyScalar(Math.exp(-part.drag * dt));
        part.p.addScaledVector(part.v, dt);
        dummy.position.copy(part.p);
        dummy.rotation.set(part.life * part.spin, part.life * part.spin * 0.7, part.spin);
        dummy.scale.setScalar(
          part.life > 0 ? part.size * Math.min(1, (part.life / part.max) * 2) : 0,
        );
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
};
