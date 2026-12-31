import * as THREE from 'three';
import { damp } from './util';

/** `lights` is how far lamps and windows are on, `wet` how hard it rains. */
const SKIES = {
  day: {
    sun: '#ffe6bd',
    sky: '#a4bcff',
    ground: '#8a78cc',
    fog: '#bfe3dc',
    shallow: '#6fd0bd',
    deep: '#1a8792',
    foam: '#f4fff8',
    mirror: '#c6ecf4',
    tint: '#ffffff',
    sunPower: 3.3,
    skyPower: 1.75,
    lights: 0,
    wet: 0,
    x: -24,
    y: 33,
    z: 29,
  },
  sunset: {
    sun: '#ffb066',
    sky: '#a9a0f2',
    ground: '#7a5cb4',
    fog: '#f6b48c',
    shallow: '#7dbdb4',
    deep: '#37689b',
    foam: '#ffe9d6',
    mirror: '#ffb489',
    tint: '#fff8f0',
    sunPower: 3.7,
    skyPower: 1.6,
    lights: 0.55,
    wet: 0,
    x: -35,
    y: 21,
    z: 25,
  },
  night: {
    sun: '#86a2ff',
    sky: '#4667bd',
    ground: '#1e2558',
    fog: '#0f1e3a',
    shallow: '#1d5c70',
    deep: '#0b2544',
    foam: '#8fc4d6',
    mirror: '#2b4a86',
    tint: '#f6f6ff',
    sunPower: 1.1,
    skyPower: 1.25,
    lights: 1,
    wet: 0,
    x: -22,
    y: 34,
    z: 31,
  },
  rain: {
    sun: '#d9e2ea',
    sky: '#b4c6dc',
    ground: '#66708f',
    fog: '#9fb6bf',
    shallow: '#6da59d',
    deep: '#2c6b78',
    foam: '#e6f2f0',
    mirror: '#b7cad2',
    tint: '#f2f8ff',
    sunPower: 0.9,
    skyPower: 2,
    lights: 0.5,
    wet: 1,
    x: -14,
    y: 40,
    z: 20,
  },
};
export const SKY_ORDER = ['day', 'sunset', 'night', 'rain'];

export const skyInVietnam = () => {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date()),
  );
  if (hour >= 19 || hour < 5) {
    return 'night';
  }
  return hour >= 17 || hour < 7 ? 'sunset' : 'day';
};

export const createMood = (scene, water, shared, shadowSize) => {
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0007;
  sun.shadow.normalBias = 0.06;
  const cam = sun.shadow.camera;
  Object.assign(cam, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 150 });
  const sky = new THREE.HemisphereLight();
  scene.add(sun, sun.target, sky);
  scene.fog = new THREE.Fog('#fff', 62, 135);
  scene.background = new THREE.Color();

  const parse = set =>
    Object.fromEntries(
      Object.entries(set).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v]),
    );
  const sets = Object.fromEntries(Object.entries(SKIES).map(([k, v]) => [k, parse(v)]));
  const now = parse(SKIES.day);
  let target = sets.day;
  const offset = new THREE.Vector3();

  const blend = (rate, dt) =>
    Object.keys(now).forEach(key => {
      if (now[key].isColor) {
        now[key].lerp(target[key], 1 - Math.exp(-rate * dt));
      } else {
        now[key] = damp(now[key], target[key], rate, dt);
      }
    });

  let step = 2;
  return {
    now,
    /** Shadows reach as far as a camera this many times further back can see. */
    spread(k) {
      const reach = 40 * Math.min(1.5, k);
      Object.assign(cam, { left: -reach, right: reach, top: reach, bottom: -reach });
      Object.assign(cam, { near: 1 - (reach - 40) * 1.6, far: 150 + (reach - 40) * 1.6 });
      cam.updateProjectionMatrix();
      sun.shadow.normalBias = (0.06 * reach) / 40;
      step = k > 1.2 ? 4 : 2;
    },
    set(name, instant) {
      target = sets[name];
      if (instant) {
        blend(1e6, 1);
      }
    },
    update(dt, focus, distance) {
      blend(1.5, dt);
      sun.color.copy(now.sun);
      sun.intensity = now.sunPower;
      sky.color.copy(now.sky);
      sky.groundColor.copy(now.ground);
      sky.intensity = now.skyPower;
      scene.fog.color.copy(now.fog);
      scene.background.copy(now.fog);
      scene.fog.near = distance + 34 - now.wet * 16;
      scene.fog.far = distance + 135 - now.wet * 45;
      const u = water.uniforms;
      u.uShallow.value.copy(now.shallow);
      u.uDeep.value.copy(now.deep);
      u.uFoam.value.copy(now.foam);
      u.uFogColor.value.copy(now.fog);
      u.uFogNear.value = scene.fog.near;
      u.uFogFar.value = scene.fog.far;
      shared.night.value = now.lights;
      shared.wet.value = now.wet;
      shared.sky.value.copy(now.mirror);
      shared.sun.value.copy(now.sun).multiplyScalar(now.sunPower / 3);
      offset.set(now.x, now.y, now.z);
      shared.sunDir.value.copy(offset).normalize();
      // Move in whole steps so shadow edges don't crawl while riding
      const snap = v => Math.round(v / step) * step;
      sun.target.position.set(snap(focus.x), snap(focus.y), snap(focus.z));
      sun.position.copy(sun.target.position).addScaledVector(offset, 1.35);
    },
  };
};
