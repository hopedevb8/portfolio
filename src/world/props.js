import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Builder } from './builder';
import { PITCH, WATER_Y, landHeight } from './layout';
import { LOOSE_KINDS } from './loose';
import { clamp } from './util';

const LAND = 1;
const THING = 2;
const BIKE = 4;
const BIKE_MASS = 9;
const SLOPES = 28;
const FAR = 85; // past this the camera can't see things being put back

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
export const createProps = (scene, materials, list, letters, colliders, on) => {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -22, 0) });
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
  // Away from the flat, each thing that moves gets a piece of ground of its own, tilted like the land
  const slopes = Array.from({ length: SLOPES }, () => {
    const body = new CANNON.Body({
      mass: 0,
      shape: new CANNON.Plane(),
      collisionFilterGroup: LAND,
      collisionFilterMask: THING,
    });
    body.owner = null;
    world.addBody(body);
    return body;
  });
  // Nearly everything is asleep, so only what's awake looks around for something to touch
  const standsOn = (land, body) =>
    land.owner === undefined ? !(land === ground && body.tilted) : land.owner === body;
  world.broadphase = new CANNON.NaiveBroadphase();
  world.broadphase.collisionPairs = (_, first, second) => {
    const { bodies } = world;
    const awake = bodies.filter(
      a => a === rider || (a.mass > 0 && a.sleepState !== CANNON.Body.SLEEPING),
    );
    awake.forEach(a => {
      if (a.aabbNeedsUpdate) {
        a.updateAABB();
      }
      bodies.forEach(b => {
        const active = b === rider || (b.mass > 0 && b.sleepState !== CANNON.Body.SLEEPING);
        if (
          a === b ||
          (active && a.index > b.index) ||
          !(a.collisionFilterGroup & b.collisionFilterMask) ||
          !(b.collisionFilterGroup & a.collisionFilterMask) ||
          !standsOn(b, a)
        ) {
          return;
        }
        if (b.aabbNeedsUpdate) {
          b.updateAABB();
        }
        if (a.aabb.overlaps(b.aabb)) {
          first.push(a);
          second.push(b);
        }
      });
    });
  };
  const zAxis = new CANNON.Vec3(0, 0, 1);
  const normal = new CANNON.Vec3();
  const release = body => {
    if (body.slope) {
      body.slope.owner = null;
      body.slope = null;
    }
  };
  /** Puts the right kind of ground under a body: flat, tilted or none at all over water. */
  const support = body => {
    const { x, z } = body.position;
    const h = landHeight(x, z);
    const wet = h < -0.7;
    body.collisionFilterMask = wet ? THING | BIKE : LAND | THING | BIKE;
    body.tilted = !wet && Math.abs(h) > 0.02;
    if (!body.tilted) {
      release(body);
    } else {
      body.slope = body.slope || slopes.find(s => !s.owner) || null;
      if (body.slope) {
        const e = 0.7;
        normal.set(
          landHeight(x - e, z) - landHeight(x + e, z),
          e * 2,
          landHeight(x, z - e) - landHeight(x, z + e),
        );
        normal.normalize();
        body.slope.owner = body;
        body.slope.position.set(x, h, z);
        body.slope.quaternion.setFromVectors(zAxis, normal);
        body.slope.aabbNeedsUpdate = true;
      } else {
        body.sleep(); // too much rolling at once: this one waits
      }
    }
    return wet;
  };
  colliders.forEach(c => {
    const foot = Math.max(0, landHeight(c.x, c.z));
    const h = clamp((c.h || 50) - foot, 0.2, 6) / 2;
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
    body.position.set(c.x, foot + h, c.z);
    world.addBody(body);
  });

  const rider = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.KINEMATIC,
    allowSleep: false, // or it would nod off at a stop and pass through things afterwards
    collisionFilterGroup: BIKE,
    collisionFilterMask: THING,
  });
  rider.addShape(new CANNON.Box(new CANNON.Vec3(0.42, 0.8, 1.15)), new CANNON.Vec3(0, 0.85, 0));
  world.addBody(rider);

  const dummy = new THREE.Object3D();
  // Letters of the name each have a shape of their own; everything else shares one per kind
  const kinds = { ...KINDS, ...LOOSE_KINDS };
  list.filter(item => item.def).forEach(item => (kinds[item.kind] = item.def));
  letters.forEach((letter, i) => {
    kinds[`letter${i}`] = {
      mass: 1.6,
      shape: () => new CANNON.Box(new CANNON.Vec3(...letter.half)),
      y: letter.half[1],
      build: b => b.add(letter.geometry, '#fff1e4', 0, 0, 0, { ao: 0.86 }),
    };
    list.push({ kind: `letter${i}`, x: letter.x, z: letter.z });
  });
  let shove = 1;
  const groups = Object.keys(kinds)
    .map(kind => {
      const mine = list.filter(item => item.kind === kind);
      if (!mine.length) {
        return null;
      }
      const def = kinds[kind];
      const fromFoot = !!(def.parts || def.round);
      const b = new Builder();
      b.at(0, fromFoot ? -def.y : 0, 0, 0, () => def.build(b));
      const meshes = ['solid', 'glow']
        .filter(name => b.parts[name].length)
        .map(name => {
          const mesh = new THREE.InstancedMesh(b.geometry(name), materials[name], mine.length);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.frustumCulled = mine.length === 1;
          scene.add(mesh);
          return mesh;
        });
      const bodies = mine.map((item, i) => {
        const s = item.s || 1;
        const mass = def.mass * s * s;
        const body = new CANNON.Body({
          mass,
          collisionFilterGroup: THING,
          linearDamping: kind === 'ball' ? 0.25 : 0.12,
          angularDamping: kind === 'ball' ? 0.25 : fromFoot ? 0.35 : 0.2,
          sleepSpeedLimit: 0.25,
          sleepTimeLimit: 0.5,
        });
        if (def.parts) {
          def.parts.forEach(([hx, hy, hz, x, y, z]) =>
            body.addShape(
              new CANNON.Box(new CANNON.Vec3(hx * s, hy * s, hz * s)),
              new CANNON.Vec3(x * s, (y - def.y) * s, z * s),
            ),
          );
        } else {
          body.addShape(def.round ? new CANNON.Sphere(def.round) : def.shape());
        }
        const land = landHeight(item.x, item.z);
        body.tilted = land > -0.7 && Math.abs(land) > 0.02;
        const foot = body.tilted ? land : 0;
        body.position.set(item.x, foot + def.y * s + (item.y || 0), item.z);
        body.item = item;
        body.scale = s;
        body.weighty = mass >= 1.4 && fromFoot;
        body.home = { position: body.position.clone(), quaternion: null };
        body.quaternion.setFromEuler(0, item.ry || 0, 0);
        body.home.quaternion = body.quaternion.clone();
        body.addEventListener('collide', e => {
          const power = Math.abs(e.contact.getImpactVelocityAlongNormal());
          if (e.body === rider) {
            // Shoving something heavy costs speed: both leave at the speed they'd share
            if (power > 1 && !(body.shoved > 0)) {
              shove *= BIKE_MASS / (BIKE_MASS + mass);
              body.shoved = 0.4;
              if (body.weighty) {
                // Hit low down, it tips away from the bike; the harder the hit the further it goes
                const dx = body.position.x - rider.position.x;
                const dz = body.position.z - rider.position.z;
                const tip = (Math.min(power, 22) * 0.3) / (Math.hypot(dx, dz) || 1);
                body.angularVelocity.x += dz * tip;
                body.angularVelocity.z -= dx * tip;
              }
            }
          }
          if (e.body === rider || kind === 'pin') {
            on.hit(power, kind, mass);
          } else if (body.weighty && e.body.mass === 0 && power > 3) {
            on.fall(power, body.position, mass);
          }
        });
        body.sleep();
        world.addBody(body);
        meshes[0].setColorAt(i, new THREE.Color(item.color || '#ffffff'));
        if (item.group) {
          // Lettering that belongs to it, placed from the foot up
          body.board = new THREE.Group();
          item.group.position.y = -def.y;
          body.board.add(item.group);
          scene.add(body.board);
        }
        return body;
      });
      return { meshes, bodies, kind, fromFoot };
    })
    .filter(Boolean);

  // cannon-es measures a body when it is made, which is before it was put in its place
  world.bodies.forEach(body => (body.aabbNeedsUpdate = true));

  const ballBody = groups.find(g => g.kind === 'ball')?.bodies[0];
  const resetBall = () => {
    ballBody.velocity.setZero();
    ballBody.angularVelocity.setZero();
    ballBody.position.set(PITCH.x, 3, PITCH.z);
    ballBody.aabbNeedsUpdate = true;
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

  const bulb = new THREE.Vector3();
  const sync = force =>
    groups.forEach(({ meshes, bodies }) => {
      let moved = force;
      bodies.forEach((body, i) => {
        const asleep = body.sleepState === CANNON.Body.SLEEPING;
        if (asleep) {
          release(body);
        }
        if (asleep && !force && !body.stale) {
          return;
        }
        body.stale = false;
        moved = true;
        const { item } = body;
        const wet = !asleep && support(body);
        if (wet && body.position.y < WATER_Y + 0.3) {
          // Bob on the river instead of sinking
          body.velocity.y += (WATER_Y + 0.25 - body.position.y) * 1.6 - body.velocity.y * 0.12;
          body.velocity.x *= 0.98;
          body.velocity.z *= 0.98;
        }
        dummy.position.copy(body.position);
        dummy.quaternion.copy(body.quaternion);
        dummy.scale.setScalar(body.scale);
        dummy.updateMatrix();
        meshes.forEach(mesh => mesh.setMatrixAt(i, dummy.matrix));
        if (body.board) {
          body.board.position.copy(dummy.position);
          body.board.quaternion.copy(dummy.quaternion);
        }
        if (item.light && !force) {
          bulb.set(...item.bulb);
          bulb.y -= kinds[item.kind].y;
          bulb.applyMatrix4(dummy.matrix);
          const ground = Math.max(0, landHeight(bulb.x, bulb.z));
          on.light(item.light, bulb.x, bulb.y, bulb.z, ground);
        }
      });
      if (moved) {
        meshes.forEach(mesh => {
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.frustumCulled) {
            mesh.computeBoundingSphere();
          }
        });
      }
    });
  sync(true);

  const putBack = body => {
    body.velocity.setZero();
    body.angularVelocity.setZero();
    body.position.copy(body.home.position);
    body.quaternion.copy(body.home.quaternion);
    body.sleep();
    body.stale = true;
    body.aabbNeedsUpdate = true;
  };
  const loose = groups
    .filter(g => !['ball', 'pin', 'bowl'].includes(g.kind))
    .reduce((all, g) => all.concat(g.bodies), []);
  let round = 0;
  /** While nobody is looking, somebody tidies up. Checks a few things per frame. */
  const tidyFar = pos => {
    for (let n = 0; n < 12; n++) {
      round = (round + 1) % loose.length;
      const body = loose[round];
      const { position: p, home } = body;
      if (
        body.position.distanceTo(home.position) > 0.3 &&
        Math.hypot(p.x - pos.x, p.z - pos.z) > FAR &&
        Math.hypot(home.position.x - pos.x, home.position.z - pos.z) > FAR
      ) {
        putBack(body);
      }
    }
  };

  /** Keeps heavy things from being ridden through, and nothing from being shot into the sky. */
  const settleHits = bike => {
    const { pos, vel } = bike.state;
    if (shove < 1) {
      vel.x *= shove;
      vel.z *= shove;
      bike.state.nodV -= (1 - shove) * 9;
      shove = 1;
    }
    const top = Math.max(5, Math.hypot(vel.x, vel.z) * 1.25);
    world.contacts.forEach(c => {
      const flip = c.bi === rider ? 1 : c.bj === rider ? -1 : 0;
      const body = flip === 1 ? c.bj : c.bi;
      if (!flip || !body.weighty) {
        return;
      }
      const v = body.velocity;
      const speed = Math.hypot(v.x, v.z);
      if (speed > top) {
        v.x *= top / speed;
        v.z *= top / speed;
      }
      v.y = Math.min(v.y, body.mass > 5 ? 0.8 : 4.5); // the heavy ones topple, they don't hop
      const depth =
        (c.bi.position.x + c.ri.x - c.bj.position.x - c.rj.x) * c.ni.x +
        (c.bi.position.y + c.ri.y - c.bj.position.y - c.rj.y) * c.ni.y +
        (c.bi.position.z + c.ri.z - c.bj.position.z - c.rj.z) * c.ni.z;
      if (depth > 0.04 && Math.abs(c.ni.y) < 0.6) {
        const back = (Math.min(depth, 0.5) * body.mass) / (body.mass + BIKE_MASS) / 2;
        pos.x -= c.ni.x * flip * back;
        pos.z -= c.ni.z * flip * back;
      }
    });
  };

  return {
    /** Everything that can be knocked about, for tests. */
    groups,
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
        .forEach(g => g.bodies.forEach(putBack));
      told = false;
      settle = 0;
    },
    /** Stands everything in town up again. */
    tidy() {
      loose.filter(body => body.position.distanceTo(body.home.position) > 0.05).forEach(putBack);
    },
    update(dt, bike) {
      const { pos, vel, heading } = bike.state;
      rider.position.set(pos.x, pos.y, pos.z);
      rider.velocity.set(vel.x, 0, vel.z);
      rider.quaternion.setFromEuler(0, heading, 0);
      rider.aabbNeedsUpdate = true;
      groups.forEach(g =>
        g.bodies.forEach(body => {
          if (body.shoved > 0) {
            body.shoved -= dt;
          }
          if (
            !g.fromFoot &&
            body.sleepState === CANNON.Body.SLEEPING &&
            Math.hypot(body.position.x - pos.x, body.position.z - pos.z) < 3
          ) {
            body.wakeUp();
          }
        }),
      );
      world.step(1 / 60, dt, 3);
      settleHits(bike);
      sync(false);
      tidyFar(pos);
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
