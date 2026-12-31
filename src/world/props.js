import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Builder } from './builder';
import { PITCH, WATER_Y, landHeight } from './layout';

const LAND = 1;
const THING = 2;
const BIKE = 4;

const KINDS = {
  stool: {
    mass: 0.5,
    shape: () => new CANNON.Box(new CANNON.Vec3(0.3, 0.32, 0.3)),
    y: 0.32,
    build: b => {
      b.box('#ffffff', 0.62, 0.09, 0.62, 0, 0.23, 0, { round: 0.03, ao: 1 });
      [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ].forEach(([x, z]) => b.box('#ececec', 0.1, 0.56, 0.1, x * 0.22, -0.32, z * 0.22));
      b.box('#e4e4e4', 0.5, 0.05, 0.06, 0, -0.1, 0.22);
      b.box('#e4e4e4', 0.5, 0.05, 0.06, 0, -0.1, -0.22);
    },
  },
  cone: {
    mass: 0.6,
    shape: () => new CANNON.Box(new CANNON.Vec3(0.26, 0.38, 0.26)),
    y: 0.38,
    build: b => {
      b.box('#d9482b', 0.62, 0.07, 0.62, 0, -0.38, 0);
      b.cyl('#f2603a', 0.05, 0.24, 0.72, 0, -0.32, 0, { ao: 1 });
      b.cyl('#fff6e4', 0.125, 0.175, 0.18, 0, -0.06, 0, { ao: 1 });
    },
  },
  crate: {
    mass: 1.1,
    shape: () => new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)),
    y: 0.5,
    build: b => {
      b.box('#c98d4f', 0.92, 0.92, 0.92, 0, -0.46, 0, { ao: 1 });
      [-1, 1].forEach(s => {
        [-1, 1].forEach(t => {
          b.box('#a66f38', 0.12, 1, 0.12, s * 0.44, -0.5, t * 0.44, { ao: 1 });
          b.box('#a66f38', 1, 0.12, 0.12, 0, s * 0.44 - 0.06, t * 0.44);
          b.box('#a66f38', 0.12, 0.12, 1, s * 0.44, t * 0.44 - 0.06, 0);
        });
      });
    },
  },
  melon: {
    mass: 0.7,
    shape: () => new CANNON.Sphere(0.34),
    y: 0.34,
    build: b => {
      b.ball('#3f8f3a', 0.34, 0, 0, 0, { s: [1, 0.92, 1] });
      for (let i = 0; i < 6; i++) {
        b.torus('#1f5f2c', 0.333, 0.018, 0, 0, 0, {
          ry: (i / 6) * Math.PI,
          s: [1, 0.93, 1],
          rings: 4,
        });
      }
    },
  },
  pin: {
    mass: 0.42,
    shape: () => new CANNON.Box(new CANNON.Vec3(0.24, 0.72, 0.24)),
    y: 0.76,
    build: b => {
      b.cyl('#ffffff', 0.2, 0.3, 0.45, 0, -0.72, 0, { ao: 1 });
      b.cyl('#ffffff', 0.15, 0.2, 0.4, 0, -0.27, 0, { ao: 1 });
      b.cyl('#e2452f', 0.155, 0.17, 0.14, 0, -0.04, 0, { ao: 1 });
      b.ball('#ffffff', 0.21, 0, 0.46, 0, { s: [1, 1.2, 1] });
      b.cyl('#ffffff', 0.14, 0.15, 0.3, 0, 0.1, 0, { ao: 1 });
    },
  },
  bowl: {
    mass: 5,
    shape: () => new CANNON.Sphere(0.85),
    y: 0.9,
    build: b => {
      b.ball('#2b3f8f', 0.85, 0, 0, 0, { seg: 26, rings: 18 });
      b.torus('#5be2d4', 0.845, 0.03, 0, 0, 0, { rx: 1.1 });
      [
        [-0.15, 0.1],
        [0.15, 0.1],
        [0, -0.18],
      ].forEach(([x, y]) => b.ball('#0f1838', 0.1, x, y, 0.8, { seg: 8, rings: 6 }));
    },
  },
  beachball: {
    mass: 0.16,
    shape: () => new CANNON.Sphere(0.5),
    y: 0.5,
    build: b => {
      const hexes = ['#ffffff', '#e2452f', '#ffffff', '#2f73d0', '#ffffff', '#fbbc2a'];
      hexes.forEach((hex, i) =>
        b.add(
          new THREE.SphereGeometry(0.5, 4, 12, (i / 6) * Math.PI * 2, Math.PI / 3),
          hex,
          0,
          0,
          0,
          { ao: 1 },
        ),
      );
    },
  },
  ball: {
    mass: 0.32,
    shape: () => new CANNON.Sphere(0.75),
    y: 0.75,
    build: b => {
      b.add(new THREE.IcosahedronGeometry(0.75, 3), '#ffffff', 0, 0, 0, { ao: 1 });
      const ico = new THREE.IcosahedronGeometry(0.72, 0).attributes.position;
      const seen = new Set();
      for (let i = 0; i < ico.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(ico, i);
        const key = v
          .toArray()
          .map(n => n.toFixed(2))
          .join();
        if (!seen.has(key)) {
          seen.add(key);
          b.ball('#16203a', 0.24, v.x * 0.86, v.y * 0.86, v.z * 0.86, { seg: 8, rings: 6 });
        }
      }
    },
  },
};

/** Loose things that can be knocked about. Instanced for drawing, cannon-es for motion. */
export const createProps = (scene, materials, list, letters, colliders, onHit) => {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0) });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = true;
  world.solver.iterations = 8;
  world.defaultContactMaterial.friction = 0.42;
  world.defaultContactMaterial.restitution = 0.3;

  const ground = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
    collisionFilterGroup: LAND,
    collisionFilterMask: THING,
  });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);
  colliders.forEach(c => {
    const h = Math.min(c.h || 6, 6) / 2;
    const body = new CANNON.Body({
      mass: 0,
      collisionFilterGroup: LAND,
      collisionFilterMask: THING,
    });
    body.addShape(
      c.r
        ? new CANNON.Cylinder(c.r, c.r, h * 2, 10)
        : new CANNON.Box(new CANNON.Vec3(c.hx, h, c.hz)),
    );
    body.position.set(c.x, h, c.z);
    world.addBody(body);
  });

  const rider = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.KINEMATIC,
    collisionFilterGroup: BIKE,
    collisionFilterMask: THING,
  });
  rider.addShape(new CANNON.Box(new CANNON.Vec3(0.42, 0.8, 1.15)), new CANNON.Vec3(0, 0.85, 0));
  world.addBody(rider);

  const dummy = new THREE.Object3D();
  // Letters of the name each have a shape of their own; everything else shares one per kind
  const kinds = { ...KINDS };
  letters.forEach((letter, i) => {
    kinds[`letter${i}`] = {
      mass: 1.6,
      shape: () => new CANNON.Box(new CANNON.Vec3(...letter.half)),
      y: letter.half[1],
      build: b => b.add(letter.geometry, '#fff1e4', 0, 0, 0, { ao: 0.86 }),
    };
    list.push({ kind: `letter${i}`, x: letter.x, z: letter.z });
  });
  const groups = Object.keys(kinds)
    .map(kind => {
      const mine = list.filter(item => item.kind === kind);
      if (!mine.length) {
        return null;
      }
      const b = new Builder();
      kinds[kind].build(b);
      const mesh = new THREE.InstancedMesh(b.geometry(), materials.solid, mine.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const bodies = mine.map((item, i) => {
        const body = new CANNON.Body({
          mass: kinds[kind].mass,
          shape: kinds[kind].shape(),
          collisionFilterGroup: THING,
          linearDamping: kind === 'ball' ? 0.25 : 0.12,
          angularDamping: kind === 'ball' ? 0.25 : 0.2,
          sleepSpeedLimit: 0.25,
          sleepTimeLimit: 0.5,
        });
        body.position.set(item.x, kinds[kind].y + (item.y || 0), item.z);
        body.home = { position: body.position.clone(), quaternion: null };
        body.quaternion.setFromEuler(0, item.ry || 0, 0);
        body.home.quaternion = body.quaternion.clone();
        body.addEventListener('collide', e => {
          if (e.body === rider || kind === 'pin') {
            onHit(Math.abs(e.contact.getImpactVelocityAlongNormal()), kind);
          }
        });
        body.sleep();
        world.addBody(body);
        mesh.setColorAt(i, new THREE.Color(item.color || '#ffffff'));
        return body;
      });
      scene.add(mesh);
      return { mesh, bodies, kind };
    })
    .filter(Boolean);

  const ballBody = groups.find(g => g.kind === 'ball')?.bodies[0];
  const resetBall = () => {
    ballBody.velocity.setZero();
    ballBody.angularVelocity.setZero();
    ballBody.position.set(PITCH.x, 3, PITCH.z);
    ballBody.wakeUp();
  };
  const pins = groups.find(g => g.kind === 'pin')?.bodies || [];
  const bowl = groups.find(g => g.kind === 'bowl')?.bodies[0];
  const up = new CANNON.Vec3(0, 1, 0);
  const tilted = new CANNON.Vec3();
  const down = () =>
    pins.filter(body => {
      body.quaternion.vmult(up, tilted);
      return tilted.y < 0.8 || body.position.distanceTo(body.home.position) > 0.9;
    }).length;
  let settle = 0;
  let told = false;
  let onPins = () => {};
  let goalWait = 0;
  let onGoal = () => {};

  const sync = force =>
    groups.forEach(({ mesh, bodies }) => {
      let moved = force;
      bodies.forEach((body, i) => {
        if (!force && body.sleepState === CANNON.Body.SLEEPING) {
          return;
        }
        moved = true;
        const wet = landHeight(body.position.x, body.position.z) < -0.7;
        body.collisionFilterMask = wet ? THING | BIKE : LAND | THING | BIKE;
        if (wet && body.position.y < WATER_Y + 0.3) {
          // Bob on the river instead of sinking
          body.velocity.y += (WATER_Y + 0.25 - body.position.y) * 1.6 - body.velocity.y * 0.12;
          body.velocity.x *= 0.98;
          body.velocity.z *= 0.98;
        }
        dummy.position.copy(body.position);
        dummy.quaternion.copy(body.quaternion);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      if (moved) {
        mesh.instanceMatrix.needsUpdate = true;
      }
    });
  sync(true);

  return {
    set onGoal(fn) {
      onGoal = fn;
    },
    set onPins(fn) {
      onPins = fn;
    },
    /** Puts things of one kind, or everything whose kind starts that way, back where they began. */
    reset(...names) {
      groups
        .filter(g => names.some(name => g.kind.startsWith(name)))
        .forEach(g =>
          g.bodies.forEach(body => {
            body.velocity.setZero();
            body.angularVelocity.setZero();
            body.position.copy(body.home.position);
            body.quaternion.copy(body.home.quaternion);
            body.wakeUp();
          }),
        );
      told = false;
      settle = 0;
    },
    update(dt, bike) {
      const { pos, vel, heading } = bike.state;
      rider.position.set(pos.x, pos.y, pos.z);
      rider.velocity.set(vel.x, 0, vel.z);
      rider.quaternion.setFromEuler(0, heading, 0);
      groups.forEach(g =>
        g.bodies.forEach(body => {
          if (
            body.sleepState === CANNON.Body.SLEEPING &&
            Math.hypot(body.position.x - pos.x, body.position.z - pos.z) < 3
          ) {
            body.wakeUp();
          }
        }),
      );
      world.step(1 / 60, dt, 3);
      sync(false);
      if (bowl && !told) {
        const hit = down();
        settle = hit ? settle + dt : 0;
        if (settle > 2.2) {
          told = true;
          onPins(hit, pins.length, bowl.position);
        }
      }
      if (ballBody) {
        const p = ballBody.position;
        const line = PITCH.z - PITCH.d / 2 + 0.7;
        if (goalWait > 0) {
          goalWait -= dt;
          if (goalWait <= 0) {
            resetBall();
          }
        } else if (
          Math.abs(p.x - PITCH.x) < 2.5 &&
          p.z < line - 0.4 &&
          p.z > line - 2.6 &&
          p.y < 2.8
        ) {
          goalWait = 2.4;
          onGoal(p);
        } else if (landHeight(p.x, p.z) < -1 && p.y < 0) {
          goalWait = 2;
        }
      }
    },
  };
};
