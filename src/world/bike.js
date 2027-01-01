import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Builder } from './builder';
import { groundHeight } from './layout';
import { built, rest } from './pace';
import { angleDiff, clamp, damp, lerp } from './util';

const SCALE = 1.45;
const KRAFT = ['#dba968', '#e6bb80', '#cf9852'];
const MINT = '#3fcfc0';
const CREAM = '#fdf9ee';
const INK = '#16203a';
const STEEL = '#c3ccd5';
const GREY = '#6d788a';
export const PARCEL_H = 0.2;

// The outlines are the ones from the homepage drawing, mapped from its pixels to metres
const Z = x => (266 - x) / 226;
const Y = y => (610 - y) / 226;
const outline = path => {
  const shape = new THREE.Shape();
  const n = path.match(/[MLCZ]|-?\d+(\.\d+)?/g);
  let i = 0;
  let cmd = 'M';
  const pt = () => [Z(Number(n[i++])), Y(Number(n[i++]))];
  while (i < n.length) {
    if (/[A-Z]/.test(n[i])) {
      cmd = n[i++];
      if (cmd === 'Z') {
        shape.closePath();
      }
      continue;
    }
    if (cmd === 'M') {
      shape.moveTo(...pt());
      cmd = 'L';
    } else if (cmd === 'L') {
      shape.lineTo(...pt());
    } else {
      shape.bezierCurveTo(...pt(), ...pt(), ...pt());
    }
  }
  return shape;
};
const SIDE = { ry: -Math.PI / 2, ao: 1 };
const panel = (b, color, path, width, bevel = 0.02) =>
  b.extrude(color, outline(path), width - bevel * 2, 0, 0, 0, { ...SIDE, bevel });

const wheel = materials => {
  const b = new Builder();
  const flat = { ry: Math.PI / 2, ao: 1 };
  b.torus(INK, 0.2, 0.045, 0, 0, 0, { ...flat, seg: 28 });
  b.torus('#e8eef0', 0.155, 0.014, 0, 0, 0, { ...flat, seg: 28 });
  b.cyl(GREY, 0.045, 0.045, 0.11, 0, 0, 0, { rz: Math.PI / 2, ao: 1 });
  for (let i = 0; i < 9; i++) {
    b.cyl('#aab4c0', 0.005, 0.005, 0.31, 0, 0, 0, { rx: (i / 9) * Math.PI + 0.001, seg: 4, ao: 1 });
  }
  return b.build(materials);
};

const fender = (b, color, z, from, to) => {
  const shape = new THREE.Shape();
  shape.absarc(z, 0.239, 0.31, from, to, false);
  shape.absarc(z, 0.239, 0.275, to, from, true);
  b.extrude(color, shape, 0.13, 0, 0, 0, SIDE);
};

const buildFrame = materials => {
  const b = new Builder();
  const rear = Z(404);
  fender(b, '#2fb9aa', rear, 0.5, 2.9);
  b.tube(
    STEEL,
    [
      [-0.13, Y(560), Z(262)],
      [-0.16, Y(580), Z(300)],
      [-0.17, Y(577), Z(372)],
      [-0.17, Y(566), Z(470)],
    ],
    0.028,
  );
  b.tube(
    '#a9b4c0',
    [
      [-0.17, Y(577), Z(372)],
      [-0.17, Y(566), Z(470)],
    ],
    0.042,
  );
  b.box(GREY, 0.2, 0.2, 0.36, 0, Y(572), Z(268), { round: 0.04, ao: 1 });
  b.cyl(STEEL, 0.07, 0.07, 0.25, 0, Y(548), Z(286), { rz: Math.PI / 2, ao: 1 });
  [0.09, -0.09].forEach(x =>
    b.tube(
      '#4b566b',
      [
        [x, Y(548), Z(300)],
        [x, Y(556), Z(404)],
      ],
      0.03,
    ),
  );
  panel(
    b,
    MINT,
    'M176 420 C186 486 206 512 246 514 C268 514 274 500 282 480 L446 474 C466 474 474 484 468 500 C452 508 432 510 414 512 C386 516 362 530 346 548 L262 540 C206 536 172 506 160 430 Z',
    0.26,
    0.04,
  );
  panel(
    b,
    CREAM,
    'M152 404 C168 398 184 400 188 414 C194 462 206 500 240 526 C248 534 242 544 230 542 C184 534 152 486 146 424 C145 414 146 407 152 404 Z',
    0.5,
    0.02,
  );
  panel(
    b,
    INK,
    'M262 462 C262 446 276 442 296 444 L352 446 L352 482 L282 482 C268 482 262 474 262 462 Z',
    0.3,
    0.04,
  );
  [0.17, -0.17].forEach(x => {
    b.tube(
      INK,
      [
        [x, Y(452), Z(330)],
        [x, Y(452), Z(480)],
      ],
      0.016,
    );
    b.tube(
      INK,
      [
        [x, Y(452), Z(440)],
        [x * 0.7, Y(500), Z(425)],
      ],
      0.014,
    );
  });
  [340, 375, 410, 445, 478].forEach(x =>
    b.tube(
      INK,
      [
        [-0.17, Y(452), Z(x)],
        [0.17, Y(452), Z(x)],
      ],
      0.014,
    ),
  );
  b.box('#ff5a3c', 0.16, 0.07, 0.05, 0, Y(495), Z(474), { glow: true });
  b.box('#ffffff', 0.2, 0.13, 0.015, 0, Y(530), Z(484), { ao: 1 });
  [0.2, -0.2].forEach(x => b.box(INK, 0.12, 0.03, 0.1, x, Y(574), Z(236)));

  // The rider: white shirt, glasses, mint helmet
  const hip = Z(306);
  b.add(new THREE.CapsuleGeometry(0.15, 0.3, 4, 12), '#f4f6fb', 0, 1.02, hip + 0.04, {
    rx: 0.2,
    ao: 0.86,
    s: [1.1, 1, 0.82],
  });
  b.cyl('#e9b48d', 0.05, 0.055, 0.12, 0, 1.24, hip + 0.09);
  b.ball('#efbd97', 0.125, 0, 1.4, hip + 0.12, { s: [0.95, 1.1, 1] });
  b.ball('#1c1a22', 0.132, 0, 1.42, hip + 0.095, { s: [1, 1.05, 0.95] });
  b.add(
    new THREE.SphereGeometry(0.165, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    '#5be2d4',
    0,
    1.42,
    hip + 0.1,
    { rx: -0.12, ao: 1 },
  );
  b.box(INK, 0.28, 0.02, 0.1, 0, 1.45, hip + 0.25, { rx: 0.2 });
  [0.052, -0.052].forEach(x =>
    b.torus(INK, 0.036, 0.007, x, 1.405, hip + 0.245, { seg: 14, rings: 5 }),
  );
  [1, -1].forEach(s => {
    b.tube(
      '#f4f6fb',
      [
        [s * 0.16, 1.17, hip + 0.05],
        [s * 0.25, 1.02, hip + 0.18],
        [s * 0.27, 1.05, hip + 0.32],
      ],
      0.05,
    );
    b.tube(
      '#efbd97',
      [
        [s * 0.27, 1.05, hip + 0.32],
        [s * 0.28, 1.08, hip + 0.42],
      ],
      0.036,
    );
    b.tube(
      '#33538f',
      [
        [s * 0.09, 0.8, hip],
        [s * 0.16, 0.76, hip + 0.32],
        [s * 0.18, 0.5, hip + 0.32],
        [s * 0.18, 0.28, hip + 0.28],
      ],
      0.07,
    );
    b.box('#ffffff', 0.1, 0.08, 0.2, s * 0.18, 0.18, hip + 0.32, { round: 0.03, ao: 1 });
  });
  return b.build(materials);
};

const buildFront = materials => {
  const b = new Builder();
  [0.075, -0.075].forEach(x =>
    b.tube(
      '#4b566b',
      [
        [x, Y(418), Z(168)],
        [x, Y(556), Z(128)],
      ],
      0.022,
    ),
  );
  fender(b, MINT, Z(128), 0.35, 2.7);
  panel(
    b,
    MINT,
    'M136 372 C150 356 186 356 194 376 L190 408 C176 414 154 414 142 408 Z',
    0.22,
    0.03,
  );
  b.cyl(STEEL, 0.09, 0.09, 0.05, 0, Y(389), Z(136), { rx: Math.PI / 2, ao: 1 });
  b.cyl('#ffe9a8', 0.07, 0.07, 0.07, 0, Y(389), Z(134), { rx: Math.PI / 2, glow: true });
  [1, -1].forEach(s => {
    b.tube(
      STEEL,
      [
        [0, Y(370), Z(176)],
        [s * 0.16, Y(362), Z(186)],
        [s * 0.3, Y(368), Z(214)],
      ],
      0.014,
    );
    b.tube(
      INK,
      [
        [s * 0.22, Y(364), Z(196)],
        [s * 0.33, Y(369), Z(220)],
      ],
      0.024,
    );
    b.tube(
      '#4b566b',
      [
        [s * 0.2, Y(364), Z(192)],
        [s * 0.26, Y(322), Z(184)],
      ],
      0.008,
    );
    b.ball(INK, 0.055, s * 0.26, Y(314), Z(184), { s: [1, 1.1, 0.4] });
    b.ball('#f59a2f', 0.03, s * 0.13, Y(415), Z(150));
  });
  return b.build(materials);
};

/** A parcel's size depends only on its place in the list, like the drawing on the homepage. */
export const parcelMesh = (index, materials) => {
  const b = new Builder();
  const w = 0.5 + ((index * 37) % 23) / 90;
  const d = 0.4 + ((index * 17) % 13) / 90;
  b.box(KRAFT[index % 3], w, PARCEL_H - 0.012, d, 0, 0, 0, { round: 0.018, ao: 1 });
  b.box('#f1dcae', 0.07, PARCEL_H - 0.004, d + 0.006, 0, -0.002, 0, { ao: 1 });
  b.box('#ffffff', 0.15, 0.004, 0.11, w * 0.28, PARCEL_H - 0.01, 0.05, { ao: 1 });
  return b.build(materials);
};

export const createBike = async (scene, renderer, materials, colliders) => {
  const root = new THREE.Group();
  const tilt = new THREE.Group(); // leans about the tyres
  const model = new THREE.Group();
  model.scale.setScalar(SCALE);
  root.add(tilt);
  tilt.add(model);
  // Paint and chrome, so the bike shines where everything around it is matt
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  // Its shaders first, for the kind of picture they will be drawn on
  const plate = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const { toneMapping } = renderer;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(plate);
  renderer.compile(studio, new THREE.PerspectiveCamera());
  // The generator has two more of its own, which it would otherwise build and wait for in one go
  const backdrop = new THREE.Mesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false }),
  );
  renderer.compile(backdrop, new THREE.PerspectiveCamera());
  pmrem._setSize(256);
  pmrem._allocateTargets().dispose();
  pmrem._compileMaterial(pmrem._blurMaterial);
  renderer.setRenderTarget(null);
  renderer.toneMapping = toneMapping;
  await built(renderer);
  const room = pmrem.fromScene(studio, 0.03).texture;
  plate.dispose();
  pmrem.dispose();
  await rest();
  const gloss = {
    ...materials,
    solid: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.08,
      envMap: room,
    }),
  };
  model.add(buildFrame(gloss));
  await rest();

  const front = new THREE.Group();
  const PIVOT = Z(150);
  front.position.z = PIVOT;
  const frontBody = buildFront(gloss);
  frontBody.position.z = -PIVOT;
  front.add(frontBody);
  await rest();
  const wheels = [wheel(gloss), wheel(gloss)];
  await rest();
  wheels[0].position.set(0, 0.239, Z(128) - PIVOT);
  front.add(wheels[0]);
  wheels[1].position.set(0, 0.239, Z(404));
  model.add(front, wheels[1]);

  const lamp = new THREE.SpotLight('#ffe2a0', 0, 26, 0.5, 0.7, 1.2);
  lamp.position.set(0, 1.5, 0.9);
  lamp.target.position.set(0, 0, 9);
  root.add(lamp, lamp.target);
  scene.add(root);

  const stack = new THREE.Group();
  stack.position.set(0, Y(449), Z(404));
  model.add(stack);
  let parcels = [];

  const s = {
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    heading: Math.PI,
    speed: 0,
    steer: 0,
    lean: 0,
    pitch: 0,
    grounded: true,
    boosting: false,
    sway: 0,
    swayV: 0,
    nod: 0,
    nodV: 0,
  };
  const forward = new THREE.Vector3();
  const events = { hit: () => {}, land: () => {}, ward: () => {} };

  const collide = () => {
    let hit = 0;
    let what = null;
    let ward = null;
    [0.75, -0.75].forEach(offset => {
      const px = s.pos.x + forward.x * offset;
      const pz = s.pos.z + forward.z * offset;
      const R = 0.5;
      colliders.forEach(c => {
        if (s.pos.y > (c.h || 50)) {
          return;
        }
        let nx;
        let nz;
        let depth;
        if (c.r) {
          nx = px - c.x;
          nz = pz - c.z;
          const d = Math.hypot(nx, nz) || 1e-4;
          depth = c.r + R - d;
          nx /= d;
          nz /= d;
        } else {
          const dx = px - c.x;
          const dz = pz - c.z;
          if (Math.abs(dx) > c.hx + R || Math.abs(dz) > c.hz + R) {
            return;
          }
          const cx = clamp(dx, -c.hx, c.hx);
          const cz = clamp(dz, -c.hz, c.hz);
          nx = dx - cx;
          nz = dz - cz;
          const d = Math.hypot(nx, nz);
          if (d > 1e-4) {
            depth = R - d;
            nx /= d;
            nz /= d;
          } else {
            const ox = c.hx - Math.abs(dx);
            const oz = c.hz - Math.abs(dz);
            depth = Math.min(ox, oz) + R;
            nx = ox < oz ? Math.sign(dx) : 0;
            nz = ox < oz ? 0 : Math.sign(dz);
          }
        }
        if (depth > 0) {
          s.pos.x += nx * depth;
          s.pos.z += nz * depth;
          const into = s.vel.x * nx + s.vel.z * nz;
          if (c.ward) {
            ward = { x: px - nx * R, z: pz - nz * R, into: Math.max(0, -into) };
          }
          if (into < 0) {
            const give = c.ward ? 1.8 : 1.35; // a net throws you back
            s.vel.x -= nx * into * give;
            s.vel.z -= nz * into * give;
            if (-into > hit) {
              hit = -into;
              what = c;
            }
          }
        }
      });
    });
    if (ward) {
      events.ward(ward.x, ward.z, ward.into);
    } else if (hit > 1.5) {
      s.nodV -= hit * 0.3;
      events.hit(hit, what);
    }
  };

  const step = (dt, input) => {
    forward.set(Math.sin(s.heading), 0, Math.cos(s.heading));
    const right = { x: -forward.z, z: forward.x };
    let vf = s.vel.x * forward.x + s.vel.z * forward.z;
    let vl = s.vel.x * right.x + s.vel.z * right.z;
    const before = vf;

    let { throttle, steer } = input;
    if (input.aim) {
      // Touch: point the stick where you want to go
      const diff = angleDiff(s.heading, input.aim.heading);
      steer = clamp(diff * 2.2, -1, 1);
      throttle = input.aim.power * (Math.abs(diff) > 2 ? 0.45 : 1);
    }
    s.boosting = input.boost && throttle > 0;
    if (s.grounded) {
      const top = s.boosting ? 23 : 13.5;
      if (throttle > 0) {
        vf += throttle * (s.boosting ? 30 : 19) * dt * clamp(1.15 - vf / top, -0.4, 1);
      } else if (throttle < 0) {
        vf = vf > 0.4 ? vf - 34 * dt : Math.max(-5, vf - 12 * dt);
      }
      vf *= Math.exp(-(throttle ? 0.12 : 1.25) * dt);
      if (input.brake) {
        vf *= Math.exp(-2.4 * dt);
      }
      vl *= Math.exp(-(input.brake ? 1.5 : 7.5) * dt);
    }
    s.steer = damp(s.steer, steer, 9, dt);
    const grip = clamp(vf / 4.5, -1, 1) * (1 - 0.42 * clamp(Math.abs(vf) / 23));
    s.heading += s.steer * grip * (input.brake ? 3.3 : 2.5) * (s.grounded ? 1 : 0.35) * dt;
    s.vel.x = forward.x * vf + right.x * vl;
    s.vel.z = forward.z * vf + right.z * vl;
    s.speed = vf;

    const oldX = s.pos.x;
    const oldZ = s.pos.z;
    s.pos.x += s.vel.x * dt;
    s.pos.z += s.vel.z * dt;
    collide();

    const ground = groundHeight(s.pos.x, s.pos.z);
    if (ground - s.pos.y > 0.55) {
      // The sheer end of a ramp or the side of the bridge
      s.pos.x = oldX;
      s.pos.z = oldZ;
      s.vel.x *= -0.35;
      s.vel.z *= -0.35;
    } else {
      s.vel.y -= 24 * dt;
      s.pos.y += s.vel.y * dt;
      if (s.pos.y <= ground) {
        const drop = -s.vel.y;
        if (!s.grounded && drop > 4) {
          events.land(drop);
          s.nodV -= drop * 0.35;
        }
        const climb = (ground - s.pos.y) / dt + s.vel.y;
        s.pos.y = ground;
        // Keep the climb rate, so the lip of a ramp throws the bike
        s.vel.y = clamp(
          s.grounded ? Math.max(climb, (ground - groundHeight(oldX, oldZ)) / dt) : 0,
          -14,
          11,
        );
        s.grounded = true;
      } else if (s.pos.y - ground > 0.12) {
        s.grounded = false;
      } else if (s.grounded) {
        s.pos.y = ground;
      }
    }

    // The pile lags behind whatever the bike does
    // Hills pull
    if (s.grounded) {
      const rise =
        groundHeight(s.pos.x + forward.x * 0.7, s.pos.z + forward.z * 0.7) -
        groundHeight(s.pos.x - forward.x * 0.7, s.pos.z - forward.z * 0.7);
      const pull = clamp(rise / 1.4, -0.8, 0.8) * 8 * dt;
      s.vel.x -= forward.x * pull;
      s.vel.z -= forward.z * pull;
    }
    const push = -s.steer * vf * 0.012;
    s.swayV += ((push - s.sway) * 60 - s.swayV * 4.2) * dt;
    s.sway += s.swayV * dt;
    const surge = clamp((vf - before) / dt, -40, 40) * -0.0016;
    s.nodV += ((surge - s.nod) * 70 - s.nodV * 5) * dt;
    s.nod += s.nodV * dt;
  };

  const layoutStack = () => {
    let x = 0;
    let y = 0;
    let z = 0;
    let ax = 0;
    let az = 0;
    parcels.forEach(({ mesh, index }) => {
      ax += clamp(s.nod, -0.09, 0.09) * 0.8;
      az += clamp(s.sway, -0.12, 0.12) * 0.55;
      mesh.position.set(x + (((index * 29) % 11) - 5) * 0.008, y, z);
      mesh.rotation.set(ax, (((index * 13) % 7) - 3) * 0.045, az);
      x -= Math.sin(az) * PARCEL_H;
      z += Math.sin(ax) * PARCEL_H;
      y += Math.cos(ax) * Math.cos(az) * PARCEL_H;
    });
  };

  return {
    state: s,
    events,
    root,
    forward,
    setParcels(indices) {
      parcels.forEach(p => stack.remove(p.mesh));
      parcels = indices.map(index => {
        const mesh = parcelMesh(index, materials);
        stack.add(mesh);
        return { mesh, index };
      });
      layoutStack();
    },
    /** Takes one parcel off the pile and returns where it was. */
    take(index) {
      const at = parcels.findIndex(p => p.index === index);
      const from = new THREE.Vector3(s.pos.x, 2.5, s.pos.z);
      if (at >= 0) {
        parcels[at].mesh.getWorldPosition(from);
        stack.remove(parcels[at].mesh);
        parcels.splice(at, 1);
        s.swayV += 0.5;
      }
      return from;
    },
    place(x, z, heading) {
      s.pos.set(x, groundHeight(x, z), z);
      s.vel.set(0, 0, 0);
      s.heading = heading;
      s.speed = 0;
      s.steer = 0;
      s.grounded = true;
    },
    update(dt, input, night) {
      const n = Math.max(1, Math.ceil(dt / (1 / 120)));
      for (let i = 0; i < n; i++) {
        step(dt / n, input);
      }
      const fx = Math.sin(s.heading);
      const fz = Math.cos(s.heading);
      const ahead = Math.max(groundHeight(s.pos.x + fx * 0.85, s.pos.z + fz * 0.85), s.pos.y - 0.6);
      const behind = Math.max(
        groundHeight(s.pos.x - fx * 0.85, s.pos.z - fz * 0.85),
        s.pos.y - 0.6,
      );
      const slope = s.grounded
        ? -Math.atan2(clamp(ahead - behind, -1.2, 1.2), 1.7)
        : clamp(s.vel.y * -0.035, -0.4, 0.4);
      s.pitch = damp(s.pitch, slope - (s.boosting && s.grounded && s.speed < 11 ? 0.13 : 0), 9, dt);
      s.lean = damp(s.lean, -s.steer * clamp(s.speed / 13, -0.3, 1) * 0.52, 8, dt);
      root.position.copy(s.pos);
      root.rotation.y = s.heading;
      tilt.rotation.set(s.pitch, 0, s.lean);
      front.rotation.y = s.steer * lerp(0.5, 0.2, clamp(Math.abs(s.speed) / 16));
      wheels.forEach(w => (w.rotation.x += (s.speed * dt) / (0.24 * SCALE)));
      lamp.intensity = night * 120;
      gloss.solid.envMapIntensity = 0.75 - night * 0.5;
      layoutStack();
    },
  };
};
