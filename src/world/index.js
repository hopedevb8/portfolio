import * as THREE from 'three';
import { createAudio } from './audio';
import { createBike, parcelMesh } from './bike';
import { createMaterials } from './builder';
import { createFx } from './fx';
import { TREAT_COUNT, createRace, createTreats } from './games';
import {
  DRAGON,
  FAIR,
  RAIL_Z,
  COVERED,
  GOLDEN,
  LONG_BIEN,
  START,
  VIEWS,
  WATER_Y,
  WORLD_D,
  WORLD_W,
  WORLD_X0,
  WORLD_Z0,
  groundHeight,
  landHeight,
  toU,
  toV,
} from './layout';
import { createLens } from './lens';
import { letterGeometries } from './letters';
import { createLife } from './life';
import { createMood, skyInVietnam } from './mood';
import { built, due, rest } from './pace';
import { createProps } from './props';
import { createMachines } from './regions';
import { ALL, reveal, teachReveal } from './reveal';
import { createShown } from './shown';
import { SignAtlas } from './signs';
import { createGrass, createTerrain, createWater } from './terrain';
import { createTown } from './town';
import { clamp, damp, lerp, smoothstep } from './util';

// The round patch of paving the bike waits on, which is all there is to see at first
const PATCH = 5.7;

// Places whose prompt does something in the world instead of opening a panel
const THINGS_TO_DO = ['bell', 'lantern', 'bowling', 'race'];

const KEYS = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'boost',
  ShiftRight: 'boost',
  Space: 'brake',
};

/**
 * Starts the town on a canvas.
 * `getData` promises { name, role, projects, jobs, skills }; it is asked once the land is there.
 * `on` receives what happens in the world.
 */
export const createWorld = async ({
  canvas,
  getData,
  delivered = [],
  treats = [],
  small,
  reduced,
  on,
}) => {
  teachReveal();
  reveal.z = 0;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: small,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 2, 460);
  const shared = {
    time: { value: 0 },
    night: { value: 0 },
    wet: { value: 0 },
    sky: { value: new THREE.Color() },
    sun: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3(0, 1, 0) },
    focus: { value: new THREE.Vector2() },
    bike: { value: new THREE.Vector3() },
    // What the last knock set quivering: how far it leans now, and where it stands and how wide it is
    bump: { value: new THREE.Vector2() },
    bumpAt: { value: new THREE.Vector4() },
    cameraRight: { value: new THREE.Vector2(1, 0) },
  };

  await rest();
  const terrain = await createTerrain(shared, small);
  scene.add(terrain.mesh);
  const water = createWater(terrain.heightMap, shared);
  scene.add(water.mesh);
  const grass = createGrass(terrain, shared, small ? 26000 : 105000, small);
  scene.add(grass.group);
  await rest();

  const materials = createMaterials(shared);
  const signs = new SignAtlas(small ? 1 : 1.4);
  const data = await getData();
  await rest();
  const town = await createTown(scene, materials, signs, shared, terrain, data, small);
  const fixedSigns = await signs.build(shared);
  const letters = await letterGeometries(data.name.toUpperCase(), 2.3, 1.1);
  letters.forEach(letter => (letter.z = 44.2));
  fixedSigns.forEach(g => {
    const mesh = new THREE.Mesh(g, signs.material);
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  await rest();
  const mood = createMood(scene, water, shared, small ? 2048 : 4096);
  let sky = skyInVietnam();
  mood.set(sky, true);
  await rest();
  const audio = createAudio();
  const fx = createFx(scene);
  await rest();
  const bike = await createBike(scene, renderer, materials, town.colliders);
  await rest();
  const props = await createProps(scene, materials, town.props, letters, town.colliders, {
    hit: (power, kind, mass) => {
      if (power <= 1) {
        return;
      }
      if (kind === 'lamp') {
        audio.clang(power);
      } else if (mass > 1.8) {
        audio.thud(power * 0.8);
      }
      audio.clack(power * (kind === 'crate' ? 2 : 1.2));
    },
    fall: (power, p, mass) => {
      const { pos } = bike.state;
      if (Math.hypot(p.x - pos.x, p.z - pos.z) < 40) {
        audio.thud(power * 0.5);
        for (let i = 0; i < Math.min(10, 2 + mass); i++) {
          fx.dust({ x: p.x, y: Math.max(0, landHeight(p.x, p.z)), z: p.z }, '#e6cfa6');
        }
      }
    },
    light: town.moveLight,
  });

  await rest();
  const machines = await createMachines(scene, materials);
  await rest();
  const life = await createLife(scene, materials, shared, {
    small,
    on: {
      honk: () => audio.beep(),
      yelp: () => audio.yelp(),
      cluck: () => audio.cluck(),
    },
  });
  // Other riders push back. Added after the props, which only need to know about what stands still.
  const others = life.traffic.map(() => ({ x: 0, z: 0, r: 0.6, h: 0 }));
  town.colliders.push(...others);
  await rest();
  const found = new Set(treats);
  const food = createTreats(scene, materials, found, (x, y, z) => {
    fx.confetti(x, y, z);
    audio.munch();
    on.treat([...found], TREAT_COUNT);
  });
  await rest();
  const race = createRace(scene, materials, {
    onTick: state => on.race(state),
    onPass: () => audio.munch(),
    onDone: time => {
      on.race(null);
      on.finish(time);
      finale = 4;
      audio.finale();
    },
  });
  const flame = new THREE.PointLight('#ff8a3a', 0, 30, 1.6);
  flame.position.set(town.mouth.x + 4, town.mouth.y + 1, town.mouth.z + 1.5);
  scene.add(flame);

  const projects = data.projects.slice(0, 12);
  const done = new Set(delivered.filter(key => projects.some(p => p.key === key)));
  const remaining = () => projects.map((p, i) => i).filter(i => !done.has(projects[i].key));
  const reload = () => bike.setParcels(remaining());
  await rest();
  reload();
  await rest();

  let quiver = null;
  bike.events.hit = (power, what) => {
    audio.thud(power);
    if (what && what.sway) {
      const { x, z } = bike.state.pos;
      const away = Math.hypot(what.x - x, what.z - z) || 1;
      const y = landHeight(what.x, what.z);
      quiver = {
        t: 0,
        x: ((what.x - x) / away) * clamp(power * 0.07, 0.15, 0.9),
        z: ((what.z - z) / away) * clamp(power * 0.07, 0.15, 0.9),
      };
      shared.bumpAt.value.set(what.x, y, what.z, what.sway);
      if (what.sway > 2 && power > 3) {
        fx.leaves(what.x, y + 4.2, what.z, Math.min(26, 6 + power));
      }
    }
  };
  // The fence round the mausoleum: it warns, and warns again only if you stay against it
  let warned = 0;
  bike.events.ward = (x, z, power) => {
    if (warned > 0 && !(power > 3 && warned < 0.9)) {
      return;
    }
    warned = 1.5;
    town.ward(x, bike.state.pos.y + 0.8, z, power);
    audio.ward();
    on.ward();
  };
  const updateQuiver = dt => {
    warned -= dt;
    if (quiver) {
      quiver.t += dt;
      const now = Math.exp(-quiver.t * 2.4) * Math.sin(quiver.t * 15);
      shared.bump.value.set(quiver.x * now, quiver.z * now);
      if (quiver.t > 2.2) {
        quiver = null;
        shared.bump.value.set(0, 0);
      }
    }
  };
  bike.events.land = drop => {
    audio.thud(drop);
    for (let i = 0; i < 8; i++) {
      fx.dust(bike.state.pos, '#e6cfa6');
    }
  };
  props.onPins = (hit, all, p) => {
    if (hit === all) {
      fx.confetti(p.x, 1.5, p.z);
      audio.deliver();
    }
    on.pins(hit, all);
  };
  props.onGoal = p => {
    fx.confetti(p.x, 1.5, p.z + 1);
    audio.deliver();
    on.goal();
  };

  // Input
  const held = {};
  let stick = null;
  let boostButton = false;
  let ready = false;
  let eager = false;
  let playing = false;
  let sound = true;
  let sinking = 0;
  let place = null;
  let shots = [];
  let finale = 0;

  // Where to put the bike back after a swim
  let trail = 0;
  let lastGood = [START.x, START.z, START.h];
  let safe = lastGood;

  // Camera
  const focus = new THREE.Vector3(START.x, 0, START.z);
  const sight = new THREE.Vector3();
  // `away`, `pull` and `tilt` are how the camera makes room for a sight nearby
  const look = {
    az: 0.42,
    zoom: 1,
    wide: 1, // how much further back than usual the rider has asked to be
    wantWide: 1,
    intro: reduced ? 1 : 0,
    shift: 0,
    wantShift: 0,
    away: 1,
    pull: 0,
    tilt: 0.76,
  };
  let width = 1;
  let height = 1;

  const put = (x, z, h) => {
    bike.place(x, z, h);
    focus.set(x, Math.max(0, groundHeight(x, z)), z);
    lastGood = [x, z, h];
    safe = lastGood;
    trail = 0;
  };
  put(START.x, START.z, START.h);

  /** The first move: the rest of the world opens up around the bike. */
  const begin = () => {
    if (!ready) {
      eager = true; // asked for before the town was done, so it comes as soon as it is
      return;
    }
    if (playing) {
      return;
    }
    playing = true;
    distant.show();
    unveil();
    if (sound) {
      audio.start();
    }
    on.begin();
  };

  const interact = () => {
    if (!playing || !place) {
      return;
    }
    if (THINGS_TO_DO.includes(place.type)) {
      if (place.type === 'bell') {
        machines.ring();
        audio.bell();
      } else if (place.type === 'lantern') {
        life.release(FAIR.x, 1.5, FAIR.z + 3);
        audio.deliver();
      } else if (place.type === 'bowling') {
        props.reset('pin', 'bowl');
      } else {
        put(place.x, place.z, place.h);
        race.start();
        audio.horn();
      }
      on.act(place);
      return;
    }
    if (place.type === 'project' && !done.has(place.id)) {
      done.add(place.id);
      const from = bike.take(place.index);
      const mesh = parcelMesh(place.index, materials);
      mesh.scale.setScalar(1.45);
      mesh.position.copy(from);
      scene.add(mesh);
      shots.push({ mesh, from, to: new THREE.Vector3(place.door.x, 0.08, place.door.z), t: 0 });
      on.deliver(place.id, [...done]);
      if (!remaining().length) {
        finale = 7;
        audio.finale();
      }
    }
    on.open(place);
  };

  const respawn = () => {
    put(START.x, START.z, START.h);
    props.tidy();
    if (race.running) {
      race.stop();
      on.race(null);
    }
  };

  const onKey = event => {
    if (event.target.closest?.('input, textarea, select')) {
      return;
    }
    const down = event.type === 'keydown';
    const key = KEYS[event.code];
    const shortcut = event.metaKey || event.ctrlKey || event.altKey;
    audio.wake();
    if (key) {
      held[key] = down && !shortcut;
      if (down && !shortcut && ['up', 'down', 'left', 'right'].includes(key)) {
        begin();
      }
      if (playing && !event.target.closest?.('button, a')) {
        event.preventDefault();
      } else if (playing && event.code !== 'Space') {
        event.preventDefault();
      }
      return;
    }
    if (!down || event.repeat || !playing || shortcut) {
      return;
    }
    if (event.code === 'KeyE' || (event.code === 'Enter' && !event.target.closest?.('button, a'))) {
      interact();
    } else if (event.code === 'KeyH') {
      audio.horn();
    } else if (event.code === 'KeyR') {
      respawn();
    }
  };
  const release = () => Object.keys(held).forEach(k => (held[k] = false));
  const onWheel = event => {
    event.preventDefault();
    look.zoom = clamp(look.zoom * Math.exp(event.deltaY * 0.0012), 0.55, 1.7);
  };
  let drag = null;
  const onDown = event => {
    drag = { x: event.clientX, az: look.az };
    begin();
  };
  const onMove = event => {
    if (drag && playing) {
      look.az = drag.az - (event.clientX - drag.x) * 0.006;
    }
  };
  const onUp = () => {
    drag = null;
    audio.wake();
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', release);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  const lens = small ? null : createLens(renderer);
  // As sharp as the screen, up to a point: on a very large one nobody sees the difference
  const MOST = small ? 1.6e6 : 4.4e6;
  const ratio = Math.min(
    window.devicePixelRatio || 1,
    2,
    Math.max(1, Math.sqrt(MOST / (canvas.clientWidth * canvas.clientHeight || 1))),
  );
  const shown = createShown(camera, shared);
  const resize = () => {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    if (lens) {
      lens.resize(width, height, ratio);
    }
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const eye = new THREE.Vector3();
  const aimAt = new THREE.Vector3();
  let distance = 40;
  const moveCamera = dt => {
    const { pos, vel, speed } = bike.state;
    // Closest sight, and how much of a say it has in where we look
    let view = null;
    let pull = 0;
    VIEWS.forEach(v => {
      const w = 1 - smoothstep(v.reach * 0.55, v.reach, Math.hypot(pos.x - v.x, pos.z - v.z));
      if (w > pull) {
        pull = w;
        view = v;
      }
    });
    const room = camera.aspect < 1 ? 0.45 : 1;
    look.away = damp(look.away, view ? 1 + (view.zoom - 1) * pull * room : 1, 2, dt);
    look.tilt = damp(look.tilt, view ? lerp(0.76, view.tilt, pull) : 0.76, 2, dt);
    look.pull = damp(look.pull, pull * 0.5, 2, dt);
    if (view) {
      const rate = look.pull < 0.02 ? 1e3 : 2; // nobody is looking there yet
      sight.set(...view.to.map((n, i) => damp(sight.getComponent(i), n, rate, dt)));
    }
    look.wide = damp(look.wide, look.wantWide, 3.2, dt);
    const k = playing ? 5 : 30;
    focus.x = damp(focus.x, pos.x + vel.x * 0.32, k, dt);
    focus.z = damp(focus.z, pos.z + vel.z * 0.32, k, dt);
    focus.y = damp(focus.y, Math.max(0, pos.y), 4, dt);
    if (playing) {
      look.intro = Math.min(1, look.intro + dt / 1.9);
    }
    const t = look.intro * look.intro * (3 - 2 * look.intro);
    const tall = clamp(1.25 / camera.aspect, 1, 1.75);
    // Far enough back there is no need to make room for a sight
    const wide = Math.max(look.wide, 1 + (look.wide - 1) * 0.6 + (look.away - 1));
    distance = lerp(
      27 * clamp(1.5 / camera.aspect, 1, 1.75),
      Math.min(150, (37 + clamp(Math.abs(speed) / 23) * 6) * look.zoom * wide * tall),
      t,
    );
    const elevation = lerp(0.5, look.tilt + (look.wide - 1) * 0.05, t);
    const az = lerp(look.az + 0.75, look.az, t);
    look.shift = damp(look.shift, look.wantShift, 5, dt);
    eye
      .set(
        Math.sin(az) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(az) * Math.cos(elevation),
      )
      .multiplyScalar(distance);
    aimAt.set(focus.x, focus.y + lerp(1.5, 0.6, t), focus.z - 3.4 * t);
    aimAt.lerp(sight, look.pull * t);
    camera.position.copy(aimAt).add(eye);
    camera.lookAt(aimAt);
    const side = lerp(camera.aspect < 1 ? 0 : -0.17, look.shift, t);
    const lift = lerp(0, camera.aspect < 1 ? Math.abs(look.shift) * 1.1 : 0, t);
    camera.setViewOffset(width, height, side * width, lift * height, width, height);
    shared.cameraRight.value.set(Math.cos(az), -Math.sin(az));
    shared.focus.value.set(focus.x - Math.sin(az) * 5, focus.z - Math.cos(az) * 5);
    return az;
  };

  // Things that answer to where the bike is: the dragon, the train, chimneys and what you hear
  const clock = { smoke: 0, fire: 0, beat: 0, hit: 0 };
  const surroundings = (dt, time) => {
    const { pos, vel } = bike.state;
    const atDragon = Math.abs(pos.x - DRAGON.x) < 32 && Math.abs(pos.z - DRAGON.z) < 24;
    const breathing = atDragon && time % 6 < 2.4;
    if (breathing) {
      clock.fire -= dt;
      if (clock.fire < 0) {
        clock.fire = 0.03;
        fx.fire(town.mouth.x, town.mouth.y, town.mouth.z);
      }
      if (Math.random() < dt * 5) {
        audio.fire();
      }
    }
    flame.intensity = damp(flame.intensity, breathing ? 90 + Math.random() * 50 : 0, 9, dt);

    clock.smoke -= dt;
    if (clock.smoke < 0 && pos.z < -36) {
      clock.smoke = 0.4;
      [
        [-14, 6.2, -72.6],
        [20.4, 6.2, -71.8],
        [32.6, 6.2, -75],
      ].forEach(p => fx.smoke(...p));
    }

    const { train } = life;
    const gap = Math.max(0, train.from - pos.x, pos.x - train.to) + Math.abs(pos.z - RAIL_Z);
    clock.hit -= dt;
    if (gap < 1.9 && pos.y < 3 && clock.hit < 0) {
      clock.hit = 1.5;
      const side = Math.sign(pos.z - RAIL_Z) || 1;
      vel.set(12, 15, side * 9);
      bike.state.grounded = false;
      pos.y += 0.3;
      audio.thud(16);
      fx.confetti(pos.x, 2, pos.z);
      on.train();
    }
    if (train.gate && !clock.gate && Math.abs(pos.z - RAIL_Z) < 45) {
      audio.toot(1);
    }
    clock.gate = train.gate;

    const toFair = Math.hypot(pos.x - FAIR.x, pos.z - FAIR.z);
    clock.beat -= dt;
    if (toFair < 38 && clock.beat < 0) {
      clock.step = ((clock.step || 0) + 1) % 8;
      clock.beat = 0.2;
      if ([0, 3, 4, 6, 7].includes(clock.step)) {
        audio.drum(0.55 * (1 - toFair / 38), clock.step % 4 !== 0);
      }
    }
    audio.around({
      rain: shared.wet.value,
      wind: clamp(pos.y / 14) + 0.12,
      train: train.to > -300 ? clamp(1 - gap / 60) : 0,
    });
  };

  // The patch pops up, waits, then grows until nothing is hidden
  let popped = reduced ? 1 : 0;
  let opened = 0;
  const updateReveal = dt => {
    const { pos } = bike.state;
    if (playing) {
      opened = reduced ? 1 : Math.min(1, opened + dt / 2.7);
      reveal.x = pos.x;
      reveal.y = pos.z;
      reveal.z = opened === 1 ? ALL : PATCH + 190 * opened * opened * opened;
      reveal.w = 0.09 + opened * 0.5;
    } else {
      popped = Math.min(1, popped + dt / 1.1);
      const back = popped - 1;
      reveal.x = START.x;
      reveal.y = START.z;
      reveal.z = PATCH * (1 + 2.7 * back * back * back + 1.7 * back * back);
    }
  };

  const input = { throttle: 0, steer: 0, boost: false, brake: false, aim: null };
  const step = dt => {
    shared.time.value += dt;
    const az = look.az;
    input.throttle = playing ? (held.up ? 1 : 0) - (held.down ? 1 : 0) : 0;
    input.steer = playing ? (held.left ? 1 : 0) - (held.right ? 1 : 0) : 0;
    input.boost = held.boost || boostButton;
    input.brake = playing && held.brake;
    input.aim = null;
    if (playing && stick) {
      const x = Math.cos(az) * stick.x - Math.sin(az) * stick.y;
      const z = -Math.sin(az) * stick.x - Math.cos(az) * stick.y;
      input.aim = { heading: Math.atan2(x, z), power: Math.min(1, Math.hypot(stick.x, stick.y)) };
    }
    const s = bike.state;
    if (sinking > 0) {
      sinking -= dt;
      s.pos.y = Math.max(-3, s.pos.y - 3 * dt);
      bike.root.position.y = s.pos.y;
      if (sinking <= 0) {
        put(...safe);
      }
    } else {
      bike.update(dt, input, clamp((shared.night.value - 0.3) * 1.5));
      if (s.grounded && landHeight(s.pos.x, s.pos.z) > -0.02 && Math.abs(s.speed) > 1) {
        trail += dt;
        if (trail > 0.7) {
          trail = 0;
          safe = lastGood;
          lastGood = [s.pos.x, s.pos.z, s.heading];
        }
      }
      if (s.pos.y < WATER_Y + 0.12 && groundHeight(s.pos.x, s.pos.z) < WATER_Y + 0.1) {
        sinking = 1.1;
        fx.splash(s.pos);
        audio.splash();
        on.splash();
      }
    }
    shared.bike.value.copy(s.pos);
    updateReveal(dt);

    const fast = Math.abs(s.speed);
    if (s.grounded && sinking <= 0 && fast > 5 && Math.random() < fast / 42) {
      const tail = {
        x: s.pos.x - bike.forward.x * 1.1,
        y: s.pos.y,
        z: s.pos.z - bike.forward.z * 1.1,
      };
      const [road, paddy] = terrain.sampleMask(s.pos.x, s.pos.z);
      const country = (s.pos.z > 12 && Math.abs(s.pos.x) < 95) || s.pos.z < -54;
      fx.dust(
        tail,
        paddy > 0.6 ? '#cfeee6' : road > 0.5 ? (country ? '#d98a50' : '#aab4c6') : '#a9c95f',
      );
    }
    if (playing) {
      props.update(dt, bike); // nothing out there moves until somebody rides into it
    }
    updateQuiver(dt);
    const time = shared.time.value;
    town.update(time, dt);
    machines.update(time, dt);
    life.update(dt, bike, focus);
    life.traffic.forEach((r, i) => {
      others[i].x = r.x;
      others[i].z = r.z;
      others[i].h = r.y + 2;
    });
    food.update(time, s.pos);
    race.update(dt, time, s.pos);
    surroundings(dt, time);
    shots = shots.filter(shot => {
      shot.t = Math.min(1, shot.t + dt / 0.75);
      shot.mesh.position.lerpVectors(shot.from, shot.to, shot.t);
      shot.mesh.position.y += Math.sin(shot.t * Math.PI) * 2.6;
      shot.mesh.rotation.y = shot.t * Math.PI * 2;
      if (shot.t === 1) {
        fx.confetti(shot.to.x, 0.6, shot.to.z);
        audio.deliver();
        return false;
      }
      return true;
    });
    if (finale > 0) {
      const beat = Math.floor(finale * 2.2);
      finale -= dt;
      if (Math.floor(finale * 2.2) !== beat) {
        fx.firework(
          s.pos.x + (Math.random() - 0.5) * 18,
          7 + Math.random() * 5,
          s.pos.z - 6 + (Math.random() - 0.5) * 10,
        );
        audio.boom();
      }
    }
    fx.update(dt);

    let near = null;
    let best = Infinity;
    if (playing && sinking <= 0) {
      town.places.forEach(p => {
        const dx = Math.abs(s.pos.x - p.x);
        const dz = Math.abs(s.pos.z - p.z);
        if (dx < p.hw && dz < p.hd && dx < best) {
          best = dx;
          near = p;
        }
      });
    }
    if (near !== place) {
      place = near;
      on.near(near);
    }
    audio.engine(s.speed, input.aim ? input.aim.power : input.throttle, !playing || sinking > 0);
  };

  let frame = 0;
  let last = performance.now();
  let slow = 0;
  let counted = 0;
  // What to give up when frames come late, least missed first
  const savings = [() => grass.thin(0.6)];

  // While the bike waits on its patch nothing further off can be seen. Those parts stay out of
  // the picture, each sent to the graphics card in turn so that setting off goes smoothly.
  const distant = {
    near: [], // parts that show on the patch, or cast a shadow on it
    waiting: [],
    all: [],
    now: [],
    async hide() {
      const models = [];
      scene.updateMatrixWorld();
      scene.traverse(o => {
        if (o.isMesh && o.visible && o.frustumCulled && !(o.isInstancedMesh && !o.boundingSphere)) {
          models.push(o);
        }
      });
      const at = new THREE.Vector3();
      for (const o of models) {
        if (!o.isInstancedMesh && !o.geometry.boundingSphere) {
          o.geometry.computeBoundingSphere();
        }
        const ball = o.isInstancedMesh ? o.boundingSphere : o.geometry.boundingSphere;
        at.copy(ball.center).applyMatrix4(o.matrixWorld);
        const gap = Math.hypot(at.x - START.x, at.z - START.z) - ball.radius;
        (gap > PATCH + 16 ? this.all : this.near).push(o);
        o.visible = false;
        if (due()) {
          await rest();
        }
      }
      this.waiting = [...this.all];
    },
    ready() {
      this.now.forEach(o => {
        o.visible = false;
        o.frustumCulled = true;
      });
      this.now = [];
      let room = 12000; // corners in one frame
      while (this.near.length && room > 0) {
        const o = this.near.pop();
        room -= o.geometry.attributes.position.count;
        o.visible = true;
      }
      while (this.waiting.length && room > 0) {
        const o = this.waiting.pop();
        room -= o.geometry.attributes.position.count;
        o.visible = true;
        o.frustumCulled = false;
        this.now.push(o);
      }
    },
    show() {
      [...this.near, ...this.all].forEach(o => (o.visible = true));
      this.now.forEach(o => (o.frustumCulled = true));
      Object.assign(this, { near: [], all: [], waiting: [], now: [] });
    },
  };
  const draw = () => {
    shown.update(playing ? null : { x: START.x, z: START.z, r: PATCH + 16 });
    grass.update(shown.sees);
    if (lens) {
      lens.render(scene, camera);
    } else {
      renderer.render(scene, camera);
    }
  };
  const loop = now => {
    frame = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    last = now;
    const dt = Math.min(raw, 1 / 20);
    step(dt);
    moveCamera(dt);
    mood.update(dt, focus, distance);
    if (lens) {
      lens.tint.copy(mood.now.tint);
    }
    if (!playing) {
      distant.ready();
    } else if (opened === 1 && twins.length) {
      takeOver();
    }
    draw();
    // The picture stays as sharp as it began, however slow the machine: other things give way
    if (opened === 1 && raw < 0.25) {
      counted += 1;
      slow += raw;
      if (counted === 90) {
        const average = slow / counted;
        counted = 0;
        slow = 0;
        // A phone saving its battery shows 30 a second and is not slow
        if (average > 1 / 28) {
          const ease = savings.shift();
          if (ease) {
            ease();
          }
        }
      }
    }
  };

  // The card builds its shaders on the side. Asking about one before it's done would hold up the
  // page, so start them all, then look in until they are.
  // Shadows are drawn with materials of their own, which `compile` doesn't look at
  const prepareShadows = async () => {
    const { BackSide, DoubleSide, FrontSide } = THREE;
    const seen = new Set();
    const pairs = [];
    scene.traverse(o => {
      if (!o.castShadow || !o.material) {
        return;
      }
      const own = o.customDepthMaterial;
      const side = { [FrontSide]: BackSide, [BackSide]: FrontSide, [DoubleSide]: DoubleSide }[
        o.material.side
      ];
      const id = `${own ? own.uuid : ''}${side}${!!o.isInstancedMesh}${!!o.instanceColor}`;
      if (!seen.has(id)) {
        seen.add(id);
        pairs.push([
          o,
          own || new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }),
          side,
        ]);
      }
    });
    const film = new THREE.WebGLRenderTarget(4, 4);
    const { fog } = scene;
    for (const [model, material, side] of pairs) {
      await rest();
      const usual = model.material;
      material.side = side;
      model.material = material;
      scene.fog = null;
      renderer.setRenderTarget(film);
      renderer.compile(model, camera, scene);
      renderer.setRenderTarget(null);
      scene.fog = fog;
      model.material = usual;
    }
    film.dispose();
  };
  /** One model for every shader that the scene needs. */
  const samples = () => {
    const seen = new Set();
    const models = [];
    scene.traverse(o => {
      const id = o.material && `${o.material.uuid}${!!o.isInstancedMesh}${!!o.instanceColor}`;
      if (id && !seen.has(id)) {
        seen.add(id);
        models.push(o);
      }
    });
    return models;
  };
  const compile = model => {
    renderer.setRenderTarget(lens ? lens.film : null);
    renderer.compile(model, camera, scene);
    renderer.setRenderTarget(null);
  };
  // Shaders that no longer ask how much of the world shows (see reveal.js). Twins of the materials
  // have them built on the side; the real ones take them over in turn once everything shows.
  let gone = false;
  let twins = [];
  const used = []; // kept, so that no shader is thrown away before its new owner has asked for it
  const unveil = async () => {
    const made = new Map();
    for (const model of samples()) {
      await rest();
      if (gone) {
        return;
      }
      const { material } = model;
      if (!made.has(material)) {
        const twin = material.clone();
        twin.onBeforeCompile = material.onBeforeCompile;
        twin.defines = { ...material.defines, OPEN: '' };
        made.set(material, twin);
      }
      model.material = made.get(material);
      compile(model);
      model.material = material;
    }
    await built(renderer);
    twins = Array.from(made);
  };
  const takeOver = () => {
    const [material, twin] = twins.pop();
    material.defines = twin.defines;
    material.needsUpdate = true;
    used.push(twin);
  };
  const prepare = async () => {
    renderer.debug.checkShaderErrors = window.location.hash === '#debug';
    const models = samples();
    for (const model of models) {
      await rest();
      compile(model);
    }
    await prepareShadows();
    if (lens) {
      await rest();
      lens.compile();
    }
    // The large pictures go over one at a time as well
    for (const texture of [terrain.mask, terrain.heightMap, signs.material.map]) {
      await rest();
      renderer.initTexture(texture);
    }
    await built(renderer);
  };
  const onVisible = () => {
    audio.pause(document.hidden);
    last = performance.now();
  };
  document.addEventListener('visibilitychange', onVisible);
  moveCamera(1);
  mood.update(1, focus, distance);
  await prepare();
  step(1 / 60); // puts the bike and everybody else in place, so it's clear who is near
  moveCamera(1);
  await rest();
  await shown.learn(scene);
  await distant.hide();
  // The first picture once without its shadows, so the two don't come in one go
  renderer.shadowMap.autoUpdate = false;
  await rest();
  draw();
  renderer.shadowMap.autoUpdate = true;
  await rest();
  last = performance.now();
  frame = requestAnimationFrame(loop);
  ready = true;
  if (eager) {
    begin();
  }

  return {
    places: town.places,
    sky: () => sky,
    treats: TREAT_COUNT,
    setSound(value) {
      sound = value;
      audio.start();
      audio.mute(!value);
    },
    setSky(value) {
      sky = value;
      mood.set(value, reduced);
    },
    setStick(value) {
      stick = value;
      if (value) {
        begin();
      }
    },
    setBoost(value) {
      boostButton = value;
    },
    /** How far back the camera stays: 1 is the usual distance. */
    setView(value) {
      look.wantWide = value;
      grass.spread(value);
      mood.spread(value);
    },
    /** Slides the view aside so an open panel doesn't cover the bike. */
    setPanel(open) {
      look.wantShift = open ? 0.17 : 0;
      if (open) {
        release();
      }
    },
    interact,
    horn: () => audio.horn(),
    respawn,
    goTo(id) {
      begin();
      const p = town.places.find(item => item.id === id);
      if (p) {
        const at = p.spawn || p;
        put(at.x, at.z, p.h);
      }
    },
    reload() {
      done.clear();
      reload();
    },
    where: () => ({
      x: bike.state.pos.x,
      z: bike.state.pos.z,
      u: toU(bike.state.pos.x),
      v: toV(bike.state.pos.z),
      h: bike.state.heading,
    }),
    mapRatio: WORLD_D / WORLD_W,
    spot: ({ x, z }) => ({ u: toU(x), v: toV(z) }),
    drawMap(target) {
      const W = 820;
      const H = Math.round((W * WORLD_D) / WORLD_W);
      target.width = W;
      target.height = H;
      const ctx = target.getContext('2d');
      const image = ctx.createImageData(W, H);
      for (let j = 0; j < H; j++) {
        for (let i = 0; i < W; i++) {
          const x = WORLD_X0 + ((i + 0.5) / W) * WORLD_W;
          const z = WORLD_Z0 + ((j + 0.5) / H) * WORLD_D;
          const h = landHeight(x, z);
          const [r, g, p] = terrain.sampleMask(x, z);
          let c = [134, 184, 82];
          if (h < WATER_Y) {
            c = h < -1.6 ? [58, 158, 160] : [110, 205, 190];
          } else if (h < -0.15) {
            c = [240, 215, 160];
          } else if (r > 0.5) {
            c =
              (z > 12 && z < 56 && Math.abs(x) < 95) || z < -54 || (z > 190 && x < -36)
                ? [205, 124, 72]
                : [104, 116, 140];
          } else if (g > 0.5) {
            c = [206, 204, 84];
          } else if (p > 0.5) {
            c = [236, 214, 172];
          }
          if (h > 0.2) {
            // Light from the north-west, so the hills stand up
            const lit = 1 + clamp((h - landHeight(x - 1.5, z - 1.5)) * 0.28, -0.3, 0.22);
            c = c.map(v => v * lit);
          }
          image.data.set([...c, 255], (j * W + i) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
      const X = x => toU(x) * W;
      const Zed = z => toV(z) * H;
      const k = W / WORLD_W;
      ctx.fillStyle = '#4a4f5c';
      ctx.fillRect(0, Zed(RAIL_Z) - 1, W, 2);
      ctx.fillStyle = '#b47e49';
      ctx.fillRect(X(-2.8), Zed(2.4), 5.6 * k, 19.2 * k);
      ctx.fillRect(X(-108), Zed(-8.8), 34 * k, 5.6 * k);
      ctx.fillStyle = '#f5b921';
      ctx.fillRect(X(76), Zed(-9.5), 40 * k, 7 * k);
      const span = b =>
        ctx.fillRect(X(b.x - b.width / 2), Zed(b.z - b.half), b.width * k, b.half * 2 * k);
      span(GOLDEN);
      ctx.fillStyle = '#7d6a60';
      span(LONG_BIEN);
      ctx.fillStyle = '#a53c25';
      ctx.fillRect(X(COVERED.x - COVERED.half), Zed(COVERED.z - 2.4), 11.2 * k, 4.8 * k);
      ctx.fillStyle = '#c9563a';
      town.colliders
        .filter(c => c.hx > 2 && c.hz > 2 && !c.ward)
        .forEach(c => ctx.fillRect(X(c.x - c.hx), Zed(c.z - c.hz), c.hx * 2 * k, c.hz * 2 * k));
    },
    // Lets a test advance time without waiting for frames
    debug: {
      step,
      scene,
      life,
      race,
      props,
      shared,
      bike,
      held,
      camera,
      look,
      renderer,
      draw,
      moveCamera,
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', release);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('visibilitychange', onVisible);
      audio.dispose();
      scene.traverse(o => {
        if (o.geometry) {
          o.geometry.dispose();
        }
      });
      if (lens) {
        lens.dispose();
      }
      renderer.dispose();
    },
  };
};
