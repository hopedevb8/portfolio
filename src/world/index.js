import * as THREE from 'three';
import { createAudio } from './audio';
import { createBike, parcelMesh } from './bike';
import { createMaterials } from './builder';
import { createFx } from './fx';
import { PITCH, START, WATER_Y, WORLD_D, WORLD_W, groundHeight, landHeight } from './layout';
import { createMood, isNightInVietnam } from './mood';
import { createProps } from './props';
import { SignAtlas } from './signs';
import { createGrass, createTerrain, createWater } from './terrain';
import { createTown } from './town';
import { clamp, damp, lerp } from './util';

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

/** Blurs the top and bottom of the frame a little, which makes the town read as a model. */
const createLens = renderer => {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const material = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tScene: { value: target.texture },
      uTexel: { value: new THREE.Vector2() },
      uAmount: { value: 1 },
    },
    vertexShader:
      'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tScene; uniform vec2 uTexel; uniform float uAmount;
void main(){
  float band = smoothstep(0.27, 0.66, abs(vUv.y - 0.46));
  float radius = band * 6.5 * uAmount;
  vec3 sum = texture2D(tScene, vUv).rgb;
  if (radius > 0.4) {
    for (int i = 1; i < 18; i++) {
      float a = float(i) * 2.39996;
      sum += texture2D(tScene, vUv + vec2(cos(a), sin(a)) * sqrt(float(i) / 18.0) * radius * uTexel).rgb;
    }
    sum /= 18.0;
  }
  vec2 c = vUv - 0.5;
  sum *= 1.0 - dot(c, c) * 0.28;
  gl_FragColor = vec4(sum, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const camera = new THREE.Camera();
  return {
    resize(w, h, ratio) {
      target.setSize(Math.round(w * ratio), Math.round(h * ratio));
      material.uniforms.uTexel.value.set(ratio / (w * ratio), ratio / (h * ratio));
    },
    render(world, view) {
      renderer.setRenderTarget(target);
      renderer.render(world, view);
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() {
      target.dispose();
      material.dispose();
    },
  };
};

/**
 * Starts the town on a canvas.
 * `data` is { name, role, projects, jobs, skills }; `on` receives what happens in the world.
 */
export const createWorld = async ({ canvas, data, delivered = [], small, reduced, on }) => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: small,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 260);
  const shared = {
    time: { value: 0 },
    night: { value: 0 },
    focus: { value: new THREE.Vector2() },
    bike: { value: new THREE.Vector3() },
    cameraRight: { value: new THREE.Vector2(1, 0) },
  };

  const terrain = createTerrain();
  scene.add(terrain.mesh);
  const water = createWater(terrain.heightMap, shared);
  scene.add(water.mesh);
  scene.add(createGrass(terrain, shared, small ? 15000 : 42000));

  const materials = createMaterials(shared);
  const signs = new SignAtlas();
  const town = createTown(scene, materials, signs, shared, terrain, data);
  const fixedSigns = await signs.build(shared);
  fixedSigns.forEach(g => {
    const mesh = new THREE.Mesh(g, signs.material);
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  const mood = createMood(scene, water, shared, small ? 1024 : 2048);
  let night = isNightInVietnam();
  mood.set(night, true);
  const audio = createAudio();
  const fx = createFx(scene);
  const bike = createBike(scene, materials, town.colliders);
  const props = createProps(scene, materials, town.props, town.colliders, (power, kind) => {
    if (power > 1) {
      audio.clack(power * (kind === 'crate' ? 2 : 1.2));
    }
  });

  const done = new Set(delivered);
  const projects = data.projects.slice(0, 12);
  const remaining = () => projects.map((p, i) => i).filter(i => !done.has(projects[i].key));
  const reload = () => bike.setParcels(remaining());
  reload();

  bike.events.hit = power => {
    audio.thud(power);
  };
  bike.events.land = drop => {
    audio.thud(drop);
    for (let i = 0; i < 8; i++) {
      fx.dust(bike.state.pos, '#e6cfa6');
    }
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
  let playing = false;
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
  const look = { az: 0.42, zoom: 1, intro: reduced ? 1 : 0, shift: 0, wantShift: 0 };
  let width = 1;
  let height = 1;

  const put = (x, z, h) => {
    bike.place(x, z, h);
    focus.set(x, 0, z);
    lastGood = [x, z, h];
    safe = lastGood;
    trail = 0;
  };
  put(START.x, START.z, START.h);

  const interact = () => {
    if (!playing || !place) {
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

  const respawn = () => put(START.x, START.z, START.h);

  const onKey = event => {
    if (event.target.closest && event.target.closest('input, textarea, select')) {
      return;
    }
    const down = event.type === 'keydown';
    const key = KEYS[event.code];
    if (key) {
      held[key] = down;
      if (playing && !event.target.closest('button, a')) {
        event.preventDefault();
      } else if (playing && event.code !== 'Space') {
        event.preventDefault();
      }
      return;
    }
    if (!down || event.repeat || !playing || event.metaKey || event.ctrlKey) {
      return;
    }
    if (event.code === 'KeyE' || (event.code === 'Enter' && !event.target.closest('button, a'))) {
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
  };
  const onMove = event => {
    if (drag && playing) {
      look.az = drag.az - (event.clientX - drag.x) * 0.006;
    }
  };
  const onUp = () => {
    drag = null;
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', release);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  let lens = small ? null : createLens(renderer);
  let ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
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
    const k = playing ? 5 : 30;
    focus.x = damp(focus.x, pos.x + vel.x * 0.32, k, dt);
    focus.z = damp(focus.z, pos.z + vel.z * 0.32, k, dt);
    focus.y = damp(focus.y, Math.max(0, pos.y) * 0.6, 6, dt);
    if (playing) {
      look.intro = Math.min(1, look.intro + dt / 1.9);
    }
    const t = look.intro * look.intro * (3 - 2 * look.intro);
    const tall = clamp(1.25 / camera.aspect, 1, 1.75);
    distance = lerp(
      15 * clamp(1.5 / camera.aspect, 1, 2.1),
      (37 + clamp(Math.abs(speed) / 23) * 6) * look.zoom * tall,
      t,
    );
    const elevation = lerp(0.3, 0.76, t);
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
    camera.position.copy(aimAt).add(eye);
    camera.lookAt(aimAt);
    const side = lerp(small || camera.aspect < 1 ? 0 : -0.2, look.shift, t);
    const lift = lerp(
      camera.aspect < 1 ? 0.2 : 0,
      camera.aspect < 1 ? Math.abs(look.shift) * 1.1 : 0,
      t,
    );
    camera.setViewOffset(width, height, side * width, lift * height, width, height);
    shared.cameraRight.value.set(Math.cos(az), -Math.sin(az));
    shared.focus.value.set(focus.x - Math.sin(az) * 5, focus.z - Math.cos(az) * 5);
    return az;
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
      bike.update(dt, input, shared.night.value);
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

    const fast = Math.abs(s.speed);
    if (s.grounded && sinking <= 0 && fast > 5 && Math.random() < fast / 42) {
      const tail = {
        x: s.pos.x - bike.forward.x * 1.1,
        y: s.pos.y,
        z: s.pos.z - bike.forward.z * 1.1,
      };
      const [road, paddy] = terrain.sampleMask(s.pos.x, s.pos.z);
      const country = s.pos.z > 12;
      fx.dust(
        tail,
        paddy > 0.6 ? '#cfeee6' : road > 0.5 ? (country ? '#d98a50' : '#aab4c6') : '#a9c95f',
      );
    }
    props.update(dt, bike);
    town.update(shared.time.value);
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
  const draw = () => (lens ? lens.render(scene, camera) : renderer.render(scene, camera));
  const loop = now => {
    frame = requestAnimationFrame(loop);
    const raw = (now - last) / 1000;
    last = now;
    const dt = Math.min(raw, 1 / 20);
    step(dt);
    moveCamera(dt);
    mood.update(dt, focus, distance);
    draw();
    // Trade sharpness for smoothness on slower machines
    if (playing && raw < 0.25) {
      counted += 1;
      slow += raw;
      if (counted === 90) {
        const average = slow / counted;
        counted = 0;
        slow = 0;
        if (average > 1 / 42) {
          if (ratio > 1) {
            ratio = Math.max(1, ratio - 0.35);
            resize();
          } else if (lens) {
            lens.dispose();
            lens = null;
            resize();
          }
        }
      }
    }
  };
  const onVisible = () => {
    audio.pause(document.hidden);
    last = performance.now();
  };
  document.addEventListener('visibilitychange', onVisible);
  moveCamera(1);
  mood.update(1, focus, distance);
  renderer.compile(scene, camera);
  frame = requestAnimationFrame(loop);

  return {
    places: town.places,
    isNight: () => night,
    start(sound) {
      playing = true;
      if (sound) {
        audio.start();
      }
    },
    setSound(value) {
      audio.start();
      audio.mute(!value);
    },
    setNight(value) {
      night = value;
      mood.set(value, reduced);
    },
    setStick(value) {
      stick = value;
    },
    setBoost(value) {
      boostButton = value;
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
    where: () => ({ x: bike.state.pos.x, z: bike.state.pos.z, h: bike.state.heading }),
    drawMap(target) {
      const W = 600;
      const H = Math.round((W * WORLD_D) / WORLD_W);
      target.width = W;
      target.height = H;
      const ctx = target.getContext('2d');
      const image = ctx.createImageData(W, H);
      for (let j = 0; j < H; j++) {
        for (let i = 0; i < W; i++) {
          const x = ((i + 0.5) / W - 0.5) * WORLD_W;
          const z = ((j + 0.5) / H - 0.5) * WORLD_D;
          const h = landHeight(x, z);
          const [r, g, p] = terrain.sampleMask(x, z);
          let c = [150, 196, 92];
          if (h < WATER_Y) {
            c = h < -1.6 ? [58, 158, 160] : [110, 205, 190];
          } else if (h < -0.15) {
            c = [240, 215, 160];
          } else if (r > 0.5) {
            c = z > 12 ? [205, 124, 72] : [104, 116, 140];
          } else if (g > 0.5) {
            c = [190, 208, 90];
          } else if (p > 0.5) {
            c = x > PITCH.x - 9 && z < -9 ? [214, 146, 92] : [236, 214, 172];
          }
          image.data.set([...c, 255], (j * W + i) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
      const X = x => (x / WORLD_W + 0.5) * W;
      const Zed = z => (z / WORLD_D + 0.5) * H;
      ctx.fillStyle = '#b47e49';
      ctx.fillRect(X(-2.8), Zed(2.4), (5.6 / WORLD_W) * W, (19.2 / WORLD_D) * H);
      ctx.fillStyle = '#c9563a';
      town.colliders
        .filter(c => c.hx > 2)
        .forEach(c =>
          ctx.fillRect(
            X(c.x - c.hx),
            Zed(c.z - c.hz),
            ((c.hx * 2) / WORLD_W) * W,
            ((c.hz * 2) / WORLD_D) * H,
          ),
        );
    },
    // Lets a test advance time without waiting for frames
    debug: { step, bike, held, camera, look, renderer, draw, moveCamera },
    dispose() {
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
