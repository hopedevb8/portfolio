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
  landHeight,
  toU,
  toV,
} from './layout';
import { GLSL_NOISE, clamp, makeRng } from './util';

const PX = 10; // mask pixels per world unit
const MASK_W = WORLD_W * PX;
const MASK_H = WORLD_D * PX;

/**
 * Paints a top-down mask: R = road, G = rice paddy, B = pavement.
 * Edges are drawn as a soft ramp so the shader can threshold them and stay crisp at any zoom.
 */
const paintMask = () => {
  const canvas = document.createElement('canvas');
  canvas.width = MASK_W;
  canvas.height = MASK_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, MASK_W, MASK_H);
  ctx.globalCompositeOperation = 'lighten';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const X = x => (x + WORLD_W / 2) * PX;
  const Z = z => (z + WORLD_D / 2) * PX;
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

  ROADS.forEach(({ w, pts }) =>
    soft((grow, v) => {
      ctx.strokeStyle = channel('r', v);
      ctx.lineWidth = (w + grow) * PX;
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
    }),
  );
  PADDIES.forEach(p => rect('g', p.x, p.z, p.w, p.d));
  [...LOTS, ...FILLERS].forEach(l => rect('b', l.x, l.front - 3, 9.4, 10.4, 0.4));
  circle('b', START.x, START.z, 5.6);
  circle('b', CAFE.x, CAFE.z, 6);
  circle('b', DOCK.x, DOCK.z + 4, 3.6);
  rect('b', POST.x, POST.z - 1.5, 17, 10, 1);
  circle('r', -66, 38, 4.4);
  rect('b', PITCH.x, PITCH.z, PITCH.w, PITCH.d, 1.4);
  return { canvas, data: ctx.getImageData(0, 0, MASK_W, MASK_H).data };
};

export const createTerrain = () => {
  const { canvas, data } = paintMask();
  const mask = new THREE.CanvasTexture(canvas);
  mask.flipY = false;
  mask.colorSpace = THREE.NoColorSpace;
  mask.anisotropy = 4;

  // Height baked to a texture, so water and grass can read it on the GPU
  const HW = 512;
  const HH = 368;
  const heights = new Uint8Array(HW * HH);
  for (let j = 0; j < HH; j++) {
    for (let i = 0; i < HW; i++) {
      const h = landHeight(((i + 0.5) / HW - 0.5) * WORLD_W, ((j + 0.5) / HH - 0.5) * WORLD_D);
      heights[j * HW + i] = Math.round(clamp((h + 2.6) / 2.6) * 255);
    }
  }
  const heightMap = new THREE.DataTexture(heights, HW, HH, THREE.RedFormat);
  heightMap.minFilter = THREE.LinearFilter;
  heightMap.magFilter = THREE.LinearFilter;
  heightMap.unpackAlignment = 1;
  heightMap.needsUpdate = true;

  const sampleMask = (x, z) => {
    const i = Math.floor(toU(x) * (MASK_W - 1));
    const j = Math.floor(toV(z) * (MASK_H - 1));
    const o = (j * MASK_W + i) * 4;
    return [data[o] / 255, data[o + 1] / 255, data[o + 2] / 255];
  };

  const geometry = new THREE.PlaneGeometry(WORLD_W, WORLD_D, 250, 180);
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, landHeight(pos.getX(i), pos.getZ(i)));
  }
  geometry.computeVertexNormals();

  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = shader => {
    shader.uniforms.uMask = { value: mask };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vW;
uniform sampler2D uMask;
${GLSL_NOISE}
vec3 hex(int c){ vec3 s = vec3(float((c >> 16) & 255), float((c >> 8) & 255), float(c & 255)) / 255.0; return pow(s, vec3(2.2)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `
vec2 muv = vec2(vW.x / ${WORLD_W}.0 + 0.5, vW.z / ${WORLD_D}.0 + 0.5);
vec3 m = texture2D(uMask, muv).rgb;
float n1 = vnoise(vW.xz * 0.22);
float n2 = vnoise(vW.xz * 1.9);
float n3 = vnoise(vW.xz * 7.0);
float wob = (n2 - 0.5) * 0.16;
float country = step(12.0, vW.z);
vec3 col = mix(hex(0x6fa83c), hex(0x93bf46), n1 * 0.75 + n2 * 0.25);
// beach
float sand = 1.0 - smoothstep(-0.42, -0.06, vW.y + wob * 0.5);
col = mix(col, mix(hex(0xe9c98d), hex(0xf4deb0), n2), sand);
col = mix(col, hex(0xb9935f), smoothstep(-0.62, -0.95, vW.y));
// pavement, tiled
vec2 tile = abs(fract(vW.xz * 0.8) - 0.5);
float line = smoothstep(0.455, 0.485, max(tile.x, tile.y));
vec3 pave = mix(hex(0xe6cfa6), hex(0xdcbf93), hash21(floor(vW.xz * 0.8)) * 0.8);
pave = mix(pave, hex(0xc4a27a), line * 0.7);
float isPitch = step(${(PITCH.x - PITCH.w / 2 - 1).toFixed(1)}, vW.x) * step(vW.z, -9.0);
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
// roads: laterite in the country, asphalt with a kerb in town
float edge = m.r + wob * country;
vec3 dirt = mix(hex(0xc76f3d), hex(0xd98a50), n2 * 0.7 + n3 * 0.3);
vec3 tar = mix(hex(0x69748a), hex(0x747f94), n2 * 0.5 + n3 * 0.5);
float kerb = smoothstep(0.24, 0.3, edge) * (1.0 - country);
col = mix(col, hex(0xf2e2c0), kerb);
col = mix(col, mix(tar, dirt, country), smoothstep(0.46, 0.54, edge));
// centre dashes on the two streets
float onA = min(abs(vW.z + 6.0), abs(vW.z + 32.0));
float dash = (1.0 - smoothstep(0.07, 0.12, onA)) * step(0.5, fract(vW.x * 0.22)) * step(abs(vW.x), 43.0) * step(3.2, abs(vW.x) + step(vW.z, -34.0));
col = mix(col, hex(0xfbeecb), dash * step(0.9, m.r));
diffuseColor.rgb = col;`,
      );
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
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
    uFogNear: { value: 60 },
    uFogFar: { value: 140 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 vW; varying float vD;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec3 vW; varying float vD;
uniform float uTime, uFogNear, uFogFar; uniform sampler2D uHeight;
uniform vec3 uShallow, uDeep, uFoam, uFogColor;
${GLSL_NOISE}
void main(){
  vec2 uv = vec2(vW.x / ${WORLD_W}.0 + 0.5, vW.z / ${WORLD_D}.0 + 0.5);
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  float h = mix(-2.6, texture2D(uHeight, clamp(uv, 0.0, 1.0)).r * 2.6 - 2.6, inside.x * inside.y);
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
  col = mix(col, uFoam, foam);
  col = mix(col, uFogColor, smoothstep(uFogNear, uFogFar, vD));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 420), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = WATER_Y;
  return { mesh, uniforms };
};

/** A patch of blades that follows the camera; each blade wraps around when it leaves the patch. */
export const createGrass = (terrain, shared, count) => {
  const SIZE = 74;
  const rng = makeRng(7);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0]), 3),
  );
  geometry.setAttribute(
    'normal',
    new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3),
  );
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) {
    seeds[i] = rng();
  }
  geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;

  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      uMask: { value: terrain.mask },
      uHeight: { value: terrain.heightMap },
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
uniform sampler2D uMask, uHeight; uniform float uTime; uniform vec2 uFocus, uRight; uniform vec3 uBike;
varying float vTip; varying float vRice; varying float vTone;
${GLSL_NOISE}`,
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace(
        '#include <begin_vertex>',
        `
vec2 at = mod(aSeed.xy * ${SIZE}.0 - uFocus, ${SIZE}.0) - ${SIZE / 2}.0;
vec2 fade2 = smoothstep(${SIZE / 2}.0, ${SIZE / 2 - 7}.0, abs(at));
at += uFocus;
vec2 guv = vec2(at.x / ${WORLD_W}.0 + 0.5, at.y / ${WORLD_D}.0 + 0.5);
vec3 gm = texture2D(uMask, guv).rgb;
float gh = texture2D(uHeight, guv).r;
float rice = smoothstep(0.7, 0.85, gm.g);
float bare = max(max(gm.r, gm.b), gm.g * (1.0 - rice));
float patchy = vnoise(at * 0.16);
float s = (1.0 - smoothstep(0.05, 0.4, bare)) * smoothstep(0.955, 0.995, gh) * fade2.x * fade2.y;
float tall = mix(mix(0.28, 0.72, patchy) * (0.65 + aSeed.z * 0.6), 0.85 + aSeed.z * 0.3, rice);
float lean = (aSeed.w - 0.5) * 0.5;
float gust = vnoise(at * 0.09 + vec2(uTime * 0.55, uTime * 0.2));
vec2 bend = vec2(0.75, 0.35) * (gust - 0.35) * 0.55 + uRight * lean;
vec2 away = at - uBike.xz;
float press = (1.0 - smoothstep(0.5, 1.9, length(away))) * step(uBike.y, 0.8);
bend += normalize(away + 0.001) * press * 1.1;
float k = position.y;
vec3 transformed = vec3(at.x, gh * 2.6 - 2.6, at.y);
transformed.xz += uRight * position.x * mix(0.3, 0.17, rice) * s;
transformed.xz += bend * k * tall * s;
transformed.y += k * tall * s * (1.0 - press * 0.6);
vTip = k; vRice = rice; vTone = vnoise(at * 0.22) * 0.75 + aSeed.w * 0.35;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vTip; varying float vRice; varying float vTone;',
      )
      // Blades are lit as if they were the ground, whichever way they face
      .replace(
        '#include <normal_fragment_begin>',
        'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;',
      )
      .replace(
        '#include <color_fragment>',
        `
vec3 root = mix(vec3(0.115, 0.32, 0.055), vec3(0.24, 0.45, 0.065), vTone);
vec3 tip = mix(vec3(0.35, 0.62, 0.09), vec3(0.66, 0.78, 0.13), vTone);
root = mix(root, vec3(0.12, 0.36, 0.1), vRice);
tip = mix(tip, mix(vec3(0.5, 0.78, 0.12), vec3(0.9, 0.78, 0.16), vTone), vRice);
diffuseColor.rgb = mix(root, tip, vTip);`,
      );
  };
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  return mesh;
};
