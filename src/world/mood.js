import * as THREE from 'three';
import { damp, lerp } from './util';

const DAY = {
  sun: '#ffeccb',
  sunPower: 2.9,
  sky: '#a9c4ff',
  ground: '#8f86c9',
  skyPower: 2.05,
  fog: '#bfe3dc',
  shallow: '#6fd0bd',
  deep: '#1f8c94',
  foam: '#f4fff8',
};
const NIGHT = {
  sun: '#7f9cff',
  sunPower: 0.95,
  sky: '#3f5fae',
  ground: '#1b2350',
  skyPower: 1.15,
  fog: '#0e1c36',
  shallow: '#1d5c70',
  deep: '#0b2544',
  foam: '#8fc4d6',
};

export const vietnamHour = () =>
  Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(new Date()),
  );

export const isNightInVietnam = () => {
  const hour = vietnamHour();
  return hour >= 18 || hour < 6;
};

/** Sun, sky, fog and water, blended between a day and a night set. */
export const createMood = (scene, water, shared, shadowSize) => {
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  const cam = sun.shadow.camera;
  cam.left = -36;
  cam.right = 36;
  cam.top = 36;
  cam.bottom = -36;
  cam.near = 1;
  cam.far = 130;
  const sky = new THREE.HemisphereLight();
  scene.add(sun, sun.target, sky);
  scene.fog = new THREE.Fog('#fff', 62, 135);
  scene.background = new THREE.Color();
  const offset = new THREE.Vector3(-22, 34, 31);
  const a = new THREE.Color();
  const b = new THREE.Color();
  const mix = (target, key, t) => target.copy(a.set(DAY[key])).lerp(b.set(NIGHT[key]), t);

  let target = 0;
  const apply = () => {
    const t = shared.night.value;
    mix(sun.color, 'sun', t);
    sun.intensity = lerp(DAY.sunPower, NIGHT.sunPower, t);
    mix(sky.color, 'sky', t);
    mix(sky.groundColor, 'ground', t);
    sky.intensity = lerp(DAY.skyPower, NIGHT.skyPower, t);
    mix(scene.fog.color, 'fog', t);
    scene.background.copy(scene.fog.color);
    mix(water.uniforms.uShallow.value, 'shallow', t);
    mix(water.uniforms.uDeep.value, 'deep', t);
    mix(water.uniforms.uFoam.value, 'foam', t);
    water.uniforms.uFogColor.value.copy(scene.fog.color);
    water.uniforms.uFogNear.value = scene.fog.near;
    water.uniforms.uFogFar.value = scene.fog.far;
  };

  return {
    set(night, instant) {
      target = night ? 1 : 0;
      if (instant) {
        shared.night.value = target;
      }
      apply();
    },
    update(dt, focus, distance) {
      if (Math.abs(shared.night.value - target) > 0.001) {
        shared.night.value = damp(shared.night.value, target, 1.6, dt);
      }
      scene.fog.near = distance + 26;
      scene.fog.far = distance + 95;
      apply();
      // Move in whole steps so shadow edges don't crawl while riding
      const x = Math.round(focus.x / 2) * 2;
      const z = Math.round(focus.z / 2) * 2;
      sun.target.position.set(x, 0, z);
      sun.position.copy(sun.target.position).add(offset);
    },
  };
};
