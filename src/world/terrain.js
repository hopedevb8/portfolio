import * as THREE from 'three';
import {
  CAFE,
  DOCK,
  FILLERS,
  LOTS,
  PADDIES,
  PITCH,
  POST,
  ROADS,
  START,
  WATER_Y,
  WORLD_D,
  WORLD_W,
  WORLD_X0,
  WORLD_Z0,
  BAY,
  BEN_THANH,
  BOWLING,
  CAPE,
  HOI_AN,
  HUE,
  LITERATURE,
  MAUSOLEUM,
  MY_SON,
  ONE_PILLAR,
  SOUTH_AVENUE,
  FAIR,
  GRID_D,
  GRID_W,
  LIGHTHOUSE,
  PAGODA,
  SUMMIT,
  heightGrid,
  RAIL_Z,
  landHeight,
  raiseLand,
  terraceAt,
  toU,
  toV,
} from './layout';
import { due, rest } from './pace';
import { REVEAL_CUT, REVEAL_FRAG, REVEAL_VERT, reveal } from './reveal';
import { GLSL_NOISE, makeRng } from './util';

/**
 * Paints a top-down mask: R = road, G = rice paddy, B = pavement.
 * Edges are drawn as a soft ramp so the shader can threshold them and stay crisp at any zoom.
 */
const paintMask = async PX => {
  const MASK_W = WORLD_W * PX;
  const MASK_H = WORLD_D * PX;
  const canvas = document.createElement('canvas');
  canvas.width = MASK_W;
  canvas.height = MASK_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true, alpha: false });
  ctx.globalCompositeOperation = 'lighten';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const X = x => (x - WORLD_X0) * PX;
  const Z = z => (z - WORLD_Z0) * PX;
  const STEPS = 10;
  const SOFT = 1.2;
  const channel = (c, v) => {
    const n = Math.round(v * 255);
    return `rgb(${c === 'r' ? n : 0},${c === 'g' ? n : 0},${c === 'b' ? n : 0})`;
  };
  const soft = draw => {
    for (let i = 0; i <= STEPS; i++) {
      draw((0.5 - i / STEPS) * SOFT * 2, i / STEPS);
    }
  };
  const rect = (c, x, z, w, d, radius = 0.8) =>
    soft((grow, v) => {
      ctx.fillStyle = channel(c, v);
      const gw = Math.max(0.1, w + grow);
      const gd = Math.max(0.1, d + grow);
      const r = Math.min(radius + 0.6, gw / 2, gd / 2) * PX;
      const [l, t, rr, bb] = [X(x - gw / 2), Z(z - gd / 2), X(x + gw / 2), Z(z + gd / 2)];
      ctx.beginPath();
      ctx.moveTo(l + r, t);
      ctx.arcTo(rr, t, rr, bb, r);
      ctx.arcTo(rr, bb, l, bb, r);
      ctx.arcTo(l, bb, l, t, r);
      ctx.arcTo(l, t, rr, t, r);
      ctx.fill();
    });
  const circle = (c, x, z, radius) =>
    soft((grow, v) => {
      ctx.fillStyle = channel(c, v);
      ctx.beginPath();
      ctx.arc(X(x), Z(z), Math.max(0.1, radius + grow / 2) * PX, 0, Math.PI * 2);
      ctx.fill();
    });

  // The canvas puts off its work until somebody looks, so look now and then
  const settle = async () => {
    ctx.getImageData(0, 0, 1, 1);
    if (due()) {
      await rest();
    }
  };
  const road = async ({ w, pts }) => {
    for (let step = 0; step <= STEPS; step++) {
      ctx.strokeStyle = channel('r', step / STEPS);
      ctx.lineWidth = (w + (0.5 - step / STEPS) * SOFT * 2) * PX;
      ctx.beginPath();
      pts.forEach(([x, z], i) => {
        if (i === 0) {
          ctx.moveTo(X(x), Z(z));
        } else if (i < pts.length - 1) {
          const [nx, nz] = pts[i + 1];
          ctx.quadraticCurveTo(X(x), Z(z), X((x + nx) / 2), Z((z + nz) / 2));
        } else {
          ctx.lineTo(X(x), Z(z));
        }
      });
      ctx.stroke();
      await settle();
    }
  };
  for (const one of ROADS) {
    await road(one);
  }
  for (const p of PADDIES) {
    rect('g', p.x, p.z, p.w, p.d);
    await settle();
  }
  for (const l of [...LOTS, ...FILLERS]) {
    rect('b', l.x, l.front - 3, 9.4, 10.4, 0.4);
    await settle();
  }
  circle('b', START.x, START.z, 5.6);
  circle('b', CAFE.x, CAFE.z, 6);
  circle('b', DOCK.x, DOCK.z + 4, 3.6);
  rect('b', POST.x, POST.z - 1.5, 17, 10, 1);
  circle('r', -66, 38, 4.4);
  rect('b', PITCH.x, PITCH.z, PITCH.w, PITCH.d, 1.4);
  circle('b', FAIR.x, FAIR.z, 19);
  circle('b', -124, -6, 6);
  circle('b', SUMMIT.x, SUMMIT.z, 6.6);
  circle('b', PAGODA.x, PAGODA.z, 8.4);
  circle('b', LIGHTHOUSE.x, LIGHTHOUSE.z, 4);
  circle('b', 151, 7, 6.5);
  await settle();
  // Lawns between paths in front of the mausoleum
  for (let i = 0; i < 7; i++) {
    rect('b', MAUSOLEUM.x - 13.5 + i * 4.5, 103.4, 1.1, 8, 0.2);
  }
  await settle();
  [100, 103.4].forEach(z => rect('b', MAUSOLEUM.x, z, 28, 1.1, 0.2));
  rect('b', MAUSOLEUM.x, 106.6, 30, 2.4, 0.3);
  rect('b', ONE_PILLAR.x, ONE_PILLAR.z + 10.2, 12, 5, 0.5);
  rect('b', LITERATURE.x, LITERATURE.z + 3.5, 13, 17, 0.5);
  circle('b', BAY.x, BAY.z, 9);
  rect('b', HUE.x, HUE.z + 6.5, 28, 15, 0.6);
  await settle();
  rect('b', HOI_AN.x - 1, HOI_AN.z - 1, 42, 9, 0.5);
  rect('b', HOI_AN.x - 1, SOUTH_AVENUE + 3.6, 42, 3, 0.5);
  circle('b', MY_SON.x, MY_SON.z, 8.5);
  rect('b', MY_SON.x, MY_SON.z + 10, 3, 8, 0.4);
  rect('b', BEN_THANH.x, BEN_THANH.z + 1, 30, 21, 0.6);
  circle('b', CAPE.x, CAPE.z, 6.5);
  rect('b', BOWLING.x, BOWLING.z, BOWLING.w + 3, BOWLING.d + 4, 1);

  // Rice on the mountain, painted small and scaled up so its edges stay soft
  const terraces = document.createElement('canvas');
  terraces.width = WORLD_W;
  terraces.height = WORLD_D;
  const small = terraces.getContext('2d');
  const image = small.createImageData(WORLD_W, WORLD_D);
  for (let j = 0; j < WORLD_D; j++) {
    if (due()) {
      await rest();
    }
    for (let i = 0; i < WORLD_W; i++) {
      const o = (j * WORLD_W + i) * 4;
      const near =
        i < 120 || i > 205 || j > 112 ? 0 : terraceAt(WORLD_X0 + i + 0.5, WORLD_Z0 + j + 0.5);
      image.data[o + 1] = near * 255;
      image.data[o + 3] = 255;
    }
  }
  small.putImageData(image, 0, 0);
  // Just the corner with the mountain; the rest is black
  const part = [116, 0, 94, 116];
  ctx.drawImage(terraces, ...part, ...part.map(n => n * PX));
  await settle();
  const data = new Uint8Array(MASK_W * MASK_H * 4);
  const ROWS = 128;
  for (let y = 0; y < MASK_H; y += ROWS) {
    const rows = Math.min(ROWS, MASK_H - y);
    data.set(ctx.getImageData(0, y, MASK_W, rows).data, y * MASK_W * 4);
    await rest();
  }
  return data;
};

/** World position to mask and height map coordinates, for the shaders. */
const UV = (x, z) =>
  `vec2((${x} + ${-WORLD_X0}.0) / ${WORLD_W}.0, (${z} + ${-WORLD_Z0}.0) / ${WORLD_D}.0)`;

// Cloud shadows drifting over the land
const CLOUDS = `float cloudShade(vec2 p, float t){
  float c = vnoise(p * 0.022 + vec2(t * 0.02, t * 0.008)) * 0.65 + vnoise(p * 0.06 + vec2(t * 0.03, 0.0)) * 0.35;
  return smoothstep(0.52, 0.72, c);
}`;

export const createTerrain = async (shared, small) => {
  await raiseLand();
  const PX = small ? 4 : 6; // mask pixels per world unit
  const MASK_W = WORLD_W * PX;
  const MASK_H = WORLD_D * PX;
  const data = await paintMask(PX);
  const mask = new THREE.DataTexture(data, MASK_W, MASK_H);
  mask.minFilter = THREE.LinearMipmapLinearFilter;
  mask.magFilter = THREE.LinearFilter;
  mask.generateMipmaps = true;
  mask.needsUpdate = true;
  mask.anisotropy = 4;

  // The same heights on the GPU, for the water and the grass
  const source = heightGrid();
  const half = new Uint16Array(source.length);
  for (let i = 0; i < source.length; i++) {
    half[i] = THREE.DataUtils.toHalfFloat(source[i]);
    if (i % 4096 === 0 && due()) {
      await rest();
    }
  }
  const heightMap = new THREE.DataTexture(
    half,
    GRID_W,
    GRID_D,
    THREE.RedFormat,
    THREE.HalfFloatType,
  );
  heightMap.minFilter = THREE.LinearFilter;
  heightMap.magFilter = THREE.LinearFilter;
  heightMap.needsUpdate = true;

  const sampleMask = (x, z) => {
    const i = Math.floor(toU(x) * (MASK_W - 1));
    const j = Math.floor(toV(z) * (MASK_H - 1));
    const o = (j * MASK_W + i) * 4;
    return [data[o] / 255, data[o + 1] / 255, data[o + 2] / 255];
  };

  // Tiles, so whatever is off screen costs nothing. The terraced mountain gets a finer mesh.
  const TILES_X = 10;
  const TILES_Z = 10;
  const tileW = WORLD_W / TILES_X;
  const tileD = WORLD_D / TILES_Z;
  const tile = (cx, cz) => {
    const fine = Math.hypot(cx - SUMMIT.x, cz - SUMMIT.z) < 66;
    const g = new THREE.PlaneGeometry(tileW, tileD, fine ? 82 : 41, fine ? 80 : 40);
    g.rotateX(-Math.PI / 2);
    g.translate(cx, 0, cz);
    const pos = g.attributes.position;
    const normal = g.attributes.normal;
    const n = new THREE.Vector3();
    let top = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const h = landHeight(pos.getX(i), pos.getZ(i));
      top = Math.max(top, h);
      pos.setY(i, h);
    }
    if (top <= -2.5) {
      return null; // nothing but deep water
    }
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const e = 0.5;
      n.set(
        landHeight(x - e, z) - landHeight(x + e, z),
        2 * e,
        landHeight(x, z - e) - landHeight(x, z + e),
      );
      n.normalize().toArray(normal.array, i * 3);
    }
    g.computeBoundingSphere();
    return g;
  };

  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = shader => {
    shader.uniforms.uMask = { value: mask };
    shader.uniforms.uTime = shared.time;
    shader.uniforms.uWet = shared.wet;
    shader.uniforms.uSky = shared.sky;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvW = position; vUp = normal.y;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vW; varying float vUp;
uniform sampler2D uMask; uniform float uTime, uWet; uniform vec3 uSky;
${GLSL_NOISE}
${CLOUDS}
vec3 hex(int c){ vec3 s = vec3(float((c >> 16) & 255), float((c >> 8) & 255), float(c & 255)) / 255.0; return pow(s, vec3(2.2)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `
vec2 muv = ${UV('vW.x', 'vW.z')};
vec3 m = texture2D(uMask, muv).rgb;
float n1 = vnoise(vW.xz * 0.22);
float n2 = vnoise(vW.xz * 1.9);
float n3 = vnoise(vW.xz * 7.0);
float px = length(fwidth(vW.xz));
float fine = 1.0 - smoothstep(0.03, 0.12, px);
float n4 = mix(0.5, vnoise(vW.xz * 31.0), fine);
float n5 = mix(0.5, vnoise(vW.xz * vec2(17.0, 19.0) + 5.0), fine);
float wob = (n2 - 0.5) * 0.16;
float country = max(max(step(12.0, vW.z) * step(abs(vW.x), 95.0) * step(vW.z, 56.0), step(vW.z, -54.0)), step(190.0, vW.z) * step(vW.x, -36.0));
float broad = vnoise(vW.xz * 0.05 + 3.0);
vec3 col = mix(hex(0x4f8a2f), hex(0x86b33c), n1 * 0.6 + n2 * 0.4);
col = mix(col, hex(0xa9b24a), smoothstep(0.55, 0.85, broad) * 0.6);
col *= 0.9 + n3 * 0.2;
col *= 0.84 + n4 * 0.2 + n5 * 0.12;
// beach
float sand = 1.0 - smoothstep(-0.42, -0.06, vW.y + wob * 0.5);
col = mix(col, mix(hex(0xe9c98d), hex(0xf4deb0), n2), sand);
col = mix(col, hex(0xb9935f), smoothstep(-0.62, -0.95, vW.y));
col *= mix(1.0, 0.9 + n4 * 0.12 + n5 * 0.08, sand);
col = mix(col, col * 0.82, sand * smoothstep(-0.55, -0.72, vW.y)); // damp sand by the water
// pavement, tiled
vec2 tile = abs(fract(vW.xz * 0.8) - 0.5);
float line = smoothstep(0.455, 0.485, max(tile.x, tile.y));
vec3 pave = mix(hex(0xe6cfa6), hex(0xdcbf93), hash21(floor(vW.xz * 0.8)) * 0.8);
// each slab is four small ones, chipped and swept unevenly
vec2 quarter = abs(fract(vW.xz * 1.6 + 0.0) - 0.5);
float hair = smoothstep(0.5 - max(0.02, px * 1.6), 0.5, max(quarter.x, quarter.y)) * fine;
pave *= 1.0 - hair * 0.14;
pave *= 0.95 + hash21(floor(vW.xz * 1.6) + 3.0) * 0.08 * fine;
pave *= 0.88 + n4 * 0.12 + n5 * 0.06 + n2 * 0.06;
pave = mix(pave, hex(0xb08c66), line * 0.75);
float isPitch = step(vW.x, 75.0) * step(-36.0, vW.z) * step(${(PITCH.x - PITCH.w / 2 - 1).toFixed(
          1,
        )}, vW.x) * step(vW.z, -9.0);
vec2 pq = abs(vW.xz - vec2(${PITCH.x}.0, ${PITCH.z}.0)) - vec2(${(PITCH.w / 2 - 0.7).toFixed(
          2,
        )}, ${(PITCH.d / 2 - 0.7).toFixed(2)});
float chalk = 1.0 - smoothstep(0.08, 0.14, abs(max(pq.x, pq.y)));
chalk = max(chalk, (1.0 - smoothstep(0.08, 0.14, abs(vW.z - ${PITCH.z}.0))) * step(pq.x, 0.0));
chalk = max(chalk, 1.0 - smoothstep(0.08, 0.14, abs(length(vW.xz - vec2(${PITCH.x}.0, ${
          PITCH.z
        }.0)) - 2.4)));
vec3 pitch = mix(mix(hex(0xc87f4a), hex(0xd99460), n2), hex(0xfff3dc), chalk * 0.85);
pave = mix(pave, pitch, isPitch);
col = mix(col, pave, smoothstep(0.42, 0.52, m.b + wob * country * 0.8));
// paddies: an earth bund, then shallow water
float bund = smoothstep(0.2, 0.32, m.g + wob);
float wet = smoothstep(0.62, 0.78, m.g + wob * 0.6);
col = mix(col, hex(0xa9834f), bund);
col = mix(col, mix(hex(0x5d8f5a), hex(0x86b9a0), n1), wet);
// the cut faces between terraces, and any other steep ground
float steep = smoothstep(0.1, 0.32, 1.0 - vUp);
col = mix(col, mix(hex(0x8a6a3c), hex(0x6f8a3a), n2), steep);
// roads: laterite in the country, asphalt with a kerb in town
float edge = m.r + wob * country;
vec3 dirt = mix(hex(0xc76f3d), hex(0xd98a50), n2 * 0.7 + n3 * 0.3);
vec3 tar = mix(hex(0x69748a), hex(0x747f94), n2 * 0.5 + n3 * 0.5);
// chips in the asphalt, darker patches where it was mended, and hairline cracks
tar *= 0.8 + n4 * 0.26 + n5 * 0.14;
tar *= 1.0 - 0.14 * smoothstep(0.66, 0.68, vnoise(vW.xz * 0.31 + 11.0));
float crack = abs(vnoise(vW.xz * 0.9 + n3 * 0.35) - 0.5);
tar *= 1.0 - 0.3 * (1.0 - smoothstep(0.004, 0.012 + px * 0.5, crack)) * fine * step(0.55, vnoise(vW.xz * 0.17));
dirt *= 0.84 + n4 * 0.2 + n5 * 0.12;
float kerb = smoothstep(0.24, 0.3, edge) * (1.0 - country);
col = mix(col, hex(0xf2e2c0), kerb);
col = mix(col, mix(tar, dirt, country), smoothstep(0.46, 0.54, edge));
// centre dashes on the two streets
float onA = min(abs(vW.z + 6.0), abs(vW.z + 32.0));
float dash = (1.0 - smoothstep(0.07, 0.12, onA)) * step(0.5, fract(vW.x * 0.22)) * step(abs(vW.x), 43.0) * step(3.2, abs(vW.x) + step(vW.z, -34.0));
col = mix(col, hex(0xfbeecb), dash * step(0.9, m.r));
// worn verges and wheel tracks
float verge = smoothstep(0.2, 0.42, edge) * (1.0 - smoothstep(0.46, 0.54, edge)) * country;
col = mix(col, hex(0xb58a4c), verge * 0.7);
col = mix(col, col * 0.88, country * smoothstep(0.9, 1.0, m.r) * smoothstep(0.35, 0.65, n2) * 0.6);
col *= 1.0 - cloudShade(vW.xz, uTime) * 0.24;
// rain darkens the ground and fills the hollows
float puddle = smoothstep(0.6, 0.72, n1 * 0.82 + n2 * 0.18) * smoothstep(0.5, 0.6, max(m.r, m.b));
col *= 1.0 - uWet * 0.3;
col = mix(col, uSky * 0.75, uWet * puddle * 0.5);
diffuseColor.rgb = col;`,
      );
  };
  const mesh = new THREE.Group();
  for (let j = 0; j < TILES_Z; j++) {
    for (let i = 0; i < TILES_X; i++) {
      const g = tile(WORLD_X0 + (i + 0.5) * tileW, WORLD_Z0 + (j + 0.5) * tileD);
      if (due()) {
        await rest();
      }
      if (g) {
        const part = new THREE.Mesh(g, material);
        part.receiveShadow = true;
        part.renderOrder = 1; // after what stands on it, which hides a good deal of it
        mesh.add(part);
      }
    }
  }
  return { mesh, mask, heightMap, sampleMask };
};

export const createWater = (heightMap, shared) => {
  const uniforms = {
    uTime: shared.time,
    uHeight: { value: heightMap },
    uShallow: { value: new THREE.Color() },
    uDeep: { value: new THREE.Color() },
    uFoam: { value: new THREE.Color() },
    uFogColor: { value: new THREE.Color() },
    uSky: shared.sky,
    uSun: shared.sun,
    uSunDir: shared.sunDir,
    uWet: shared.wet,
    uFogNear: { value: 60 },
    uFogFar: { value: 140 },
    uReveal: { value: reveal },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 vW; varying float vD; ${REVEAL_VERT}
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vSeen = vW; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec3 vW; varying float vD; ${REVEAL_FRAG}
uniform float uTime, uFogNear, uFogFar; uniform sampler2D uHeight;
uniform vec3 uShallow, uDeep, uFoam, uFogColor, uSky, uSun, uSunDir; uniform float uWet;
${GLSL_NOISE}
void main(){
  vec2 uv = ${UV('vW.x', 'vW.z')};
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  float h = mix(-2.6, texture2D(uHeight, clamp(uv, 0.0, 1.0)).r, inside.x * inside.y);
  float depth = ${WATER_Y} - h;
  float n = vnoise(vW.xz * 0.6 + uTime * 0.12);
  vec3 col = mix(uShallow, uDeep, smoothstep(0.1, 1.6, depth + (n - 0.5) * 0.35));
  // two foam lines lapping the shore
  float lap = depth + (n - 0.5) * 0.3;
  float wave = 0.5 + 0.5 * sin(uTime * 0.7 + vW.x * 0.15);
  float foam = 1.0 - smoothstep(0.1, 0.16, lap);
  foam = max(foam, (1.0 - smoothstep(0.03, 0.07, abs(lap - 0.42 - wave * 0.22))) * step(0.42, vnoise(vW.xz * 0.9 - uTime * 0.1)));
  // long lazy glints
  float g = vnoise(vec2(vW.x * 0.28 + uTime * 0.25, vW.z * 2.1)) * vnoise(vec2(vW.x * 0.11 - uTime * 0.12, vW.z * 0.8 + 7.0));
  foam = max(foam, smoothstep(0.56, 0.6, g) * 0.5);
  // ripples catch the sky at a low angle and the sun on their crests
  vec2 e = vec2(0.35, 0.0);
  vec2 p1 = vW.xz * 0.75 + vec2(uTime * 0.35, uTime * 0.2);
  vec2 p2 = vW.xz * 1.9 - vec2(uTime * 0.25, uTime * 0.45);
  float r0 = vnoise(p1) + vnoise(p2) * 0.45;
  vec3 nrm = normalize(vec3(r0 - vnoise(p1 + e) - vnoise(p2 + e) * 0.45, 1.7, r0 - vnoise(p1 + e.yx) - vnoise(p2 + e.yx) * 0.45));
  vec3 view = normalize(cameraPosition - vW);
  float fres = pow(1.0 - max(dot(nrm, view), 0.0), 3.0);
  col = mix(col, uSky, clamp(fres * 1.5, 0.0, 0.6));
  // the small chop between the big ripples, close up
  float chop = 1.0 - smoothstep(0.03, 0.14, length(fwidth(vW.xz)));
  float c0 = vnoise(vW.xz * vec2(3.1, 5.2) + vec2(uTime * 0.7, -uTime * 0.5));
  float c1 = vnoise(vW.xz * vec2(8.5, 12.0) - vec2(uTime * 0.9, uTime * 0.6));
  float crest = c0 * 0.62 + c1 * 0.38;
  col *= 1.0 + (crest - 0.5) * 0.3 * chop;
  col += uSky * smoothstep(0.66, 0.78, crest) * 0.16 * chop;
  float glint = pow(max(dot(nrm, normalize(view + uSunDir)), 0.0), 260.0);
  col = mix(col, uFoam, foam);
  col += uSun * glint * 1.6;
  // rings where the rain lands
  vec2 cell = floor(vW.xz * 1.3);
  float seed = hash21(cell);
  float age = fract(uTime * 0.9 + seed * 7.0);
  float ring = abs(length(fract(vW.xz * 1.3) - 0.5) - age * 0.45);
  col += (1.0 - smoothstep(0.0, 0.05, ring)) * (1.0 - age) * uWet * 0.22;
  col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, vD));
  gl_FragColor = vec4(col, 1.0);
  ${REVEAL_CUT}
  #include <colorspace_fragment>
}`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1300), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = WATER_Y;
  mesh.renderOrder = 2;
  return { mesh, uniforms };
};

/** A patch of blades that follows the camera; each blade wraps around when it leaves the patch. */
export const createGrass = (terrain, shared, count, small) => {
  const SIZE = small ? 66 : 88;
  const rng = makeRng(7);
  const blade = {
    position: new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0]), 3),
    normal: new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3),
  };
  // Sown in square plots, so that those off the screen can be left out
  const PLOTS = 7;
  const plots = Array.from({ length: PLOTS * PLOTS }, () => []);
  for (let i = 0; i < count; i++) {
    const seed = [rng(), rng(), rng(), rng()];
    plots[Math.floor(seed[0] * PLOTS) + Math.floor(seed[1] * PLOTS) * PLOTS].push(...seed);
  }

  // The patch grows with the view, its blades wider to cover the same share of the ground
  const size = { value: SIZE };
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      uMask: { value: terrain.mask },
      uHeight: { value: terrain.heightMap },
      uSize: size,
      uTime: shared.time,
      uFocus: shared.focus,
      uBike: shared.bike,
      uRight: shared.cameraRight,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec4 aSeed;
uniform sampler2D uMask, uHeight; uniform float uTime, uSize; uniform vec2 uFocus, uRight; uniform vec3 uBike;
varying vec2 vAt; varying float vTip; varying float vRice; varying float vTone;
${GLSL_NOISE}`,
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace(
        '#include <begin_vertex>',
        `
vec2 at = mod(aSeed.xy * uSize - uFocus, uSize) - uSize * 0.5;
vec2 fade2 = smoothstep(uSize * 0.5, uSize * 0.42, abs(at));
float stout = uSize / ${SIZE}.0;
at += uFocus;
vec2 guv = ${UV('at.x', 'at.y')};
vec3 gm = texture2D(uMask, guv).rgb;
float gh = texture2D(uHeight, guv).r;
float rice = smoothstep(0.7, 0.85, gm.g);
float bare = max(max(gm.r, gm.b), gm.g * (1.0 - rice));
float patchy = vnoise(at * 0.16);
float s = (1.0 - smoothstep(0.05, 0.4, bare)) * smoothstep(-0.16, -0.02, gh) * fade2.x * fade2.y * step(1.75, abs(at.y - ${RAIL_Z.toFixed(
          1,
        )}));
float tall = mix(mix(0.26, 1.05, patchy * patchy) * (0.6 + aSeed.z * 0.75), 0.75 + aSeed.z * 0.3, rice);
float lean = (aSeed.w - 0.5) * 0.5;
float gust = vnoise(at * 0.09 + vec2(uTime * 0.55, uTime * 0.2));
vec2 bend = vec2(0.75, 0.35) * (gust - 0.35) * 0.55 + uRight * lean;
vec2 away = at - uBike.xz;
float press = (1.0 - smoothstep(0.5, 1.9, length(away))) * step(abs(uBike.y - gh), 0.9);
bend += normalize(away + 0.001) * press * 1.1;
float k = position.y;
vec3 transformed = vec3(at.x, gh, at.y);
transformed.xz += uRight * position.x * mix(0.27, 0.16, rice) * s * stout;
transformed.xz += bend * k * tall * s;
transformed.y += k * tall * s * (1.0 - press * 0.6);
vAt = at; vTip = k; vRice = rice; vTone = vnoise(at * 0.22) * 0.75 + aSeed.w * 0.35;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vAt; varying float vTip; varying float vRice; varying float vTone; uniform float uTime;
${GLSL_NOISE}
${CLOUDS}`,
      )
      // Blades are lit as if they were the ground, whichever way they face
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
      )
      .replace(
        '#include <color_fragment>',
        `
vec3 root = mix(vec3(0.055, 0.19, 0.03), vec3(0.14, 0.29, 0.035), vTone);
vec3 tip = mix(vec3(0.27, 0.53, 0.07), vec3(0.62, 0.7, 0.13), vTone);
float broad = vnoise(vAt * 0.05 + 3.0);
tip = mix(tip, vec3(0.72, 0.66, 0.18), smoothstep(0.55, 0.85, broad) * 0.55);
root = mix(root, vec3(0.1, 0.27, 0.07), vRice);
tip = mix(tip, mix(vec3(0.45, 0.72, 0.1), vec3(0.95, 0.74, 0.16), smoothstep(0.35, 0.75, vnoise(vAt * 0.06 + 9.0))), vRice);
diffuseColor.rgb = mix(root, tip, vTip * vTip * 0.35 + vTip * 0.65) * (1.0 - cloudShade(vAt, uTime) * 0.24);`,
      );
  };
  const group = new THREE.Group();
  plots.forEach(seeds => {
    const geometry = new THREE.InstancedBufferGeometry();
    Object.entries(blade).forEach(([name, list]) => geometry.setAttribute(name, list));
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(new Float32Array(seeds), 4));
    geometry.instanceCount = seeds.length / 4;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    group.add(mesh);
  });
  // A plot lies where its blades do: in the patch round the focus, wrapped about its edges
  const ground = new Map(); // how high the land lies under a plot: its middle, and half its range
  const lie = (x, z, half) => {
    const key = `${Math.round(x * 2)},${Math.round(z * 2)}`;
    if (!ground.has(key)) {
      if (ground.size > 400) {
        ground.clear();
      }
      const heights = Array.from({ length: 9 }, (_, k) =>
        landHeight(x + ((k % 3) - 1) * half, z + (Math.floor(k / 3) - 1) * half),
      );
      const [low, high] = [Math.min(...heights), Math.max(...heights)];
      ground.set(key, [(low + high) / 2, (high - low) / 2]);
    }
    return ground.get(key);
  };
  return {
    group,
    /** Covers more ground, for a camera further back. */
    spread(k) {
      size.value = SIZE * k;
    },
    thin(share) {
      group.children.forEach(({ geometry: g }) => {
        g.instanceCount = Math.round(g.instanceCount * share);
      });
    },
    update(sees) {
      const all = size.value;
      const half = all / PLOTS / 2;
      const { x: fx, y: fz } = shared.focus.value;
      const near = (v, f) => {
        const at = ((((v * all - f) % all) + all) % all) - all / 2;
        // One that lies across the edge has its other half on the far side
        return Math.abs(at) > all / 2 - half ? [f + at, f + at - Math.sign(at) * all] : [f + at];
      };
      group.children.forEach((mesh, i) => {
        const xs = near(((i % PLOTS) + 0.5) / PLOTS, fx);
        const zs = near((Math.floor(i / PLOTS) + 0.5) / PLOTS, fz);
        mesh.visible = xs.some(x =>
          zs.some(z => {
            const [y, tall] = lie(x, z, half);
            return sees(x, y, z, Math.hypot(half * 1.42, tall) + 2, 0);
          }),
        );
      });
    },
  };
};
