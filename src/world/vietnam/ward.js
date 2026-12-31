import * as THREE from 'three';
import { WARD, landHeight } from '../layout';

const FLAG_RED = '#da251d';
const FLAG_STAR = '#ffff00';

let cloth = null;
/** The national flag: three wide to two high, the star's reach a fifth of the width. */
const flagTexture = () => {
  if (!cloth) {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = FLAG_RED;
    ctx.fillRect(0, 0, 384, 256);
    ctx.fillStyle = FLAG_STAR;
    ctx.beginPath();
    const R = 384 / 5;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? R * 0.382 : R;
      ctx[i ? 'lineTo' : 'moveTo'](192 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    }
    ctx.fill();
    cloth = new THREE.CanvasTexture(canvas);
    cloth.colorSpace = THREE.SRGBColorSpace;
    cloth.anisotropy = 8;
  }
  return cloth;
};

/** A flag flying from the pole at x, z; `y` is its top edge. Returns what moves it. */
export const createFlag = (scene, shared, { x, y, z, w, blow = 0 }) => {
  const h = (w * 2) / 3;
  const COLS = 20;
  const ROWS = 8;
  const g = new THREE.PlaneGeometry(w, h, COLS, ROWS);
  g.translate(w / 2, -h / 2, 0);
  const rest = g.attributes.position.clone();
  const map = flagTexture();
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshLambertMaterial({
      map,
      emissive: 0xffffff,
      emissiveMap: map,
      side: THREE.DoubleSide,
    }),
  );
  mesh.castShadow = true;
  mesh.position.set(x, y, z);
  mesh.rotation.y = blow;
  scene.add(mesh);
  return time => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [px, py] = [rest.getX(i), rest.getY(i)];
      const t = Math.max(0, px / w); // held at the pole, freer towards the end
      const wave = Math.sin(t * 7.5 - time * 4.6 + py * 0.35);
      p.setXYZ(
        i,
        px * (0.97 - t * 0.03),
        py - t * t * h * 0.1 + Math.sin(t * 5 - time * 3.1) * 0.05 * t * w * 0.3,
        (wave * 0.1 + Math.sin(t * 13 - time * 7) * 0.025) * t ** 0.7 * w,
      );
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    mesh.material.emissiveIntensity = 0.06 + shared.night.value * 0.5;
  };
};

/** How high the fence stands: a little over a rider's hip, so everything behind it is in view. */
const FENCE = 1.2;
const DOWN = 0.12; // the net starts this far off the grass
const MESH = 0.3; // one diamond of the net

/** The four sides of the plot, each a line of points a metre or so apart that follows the ground. */
const sides = () => {
  const { x, z, hx, hz } = WARD;
  const corners = [
    [x - hx, z + hz],
    [x + hx, z + hz],
    [x + hx, z - hz],
    [x - hx, z - hz],
  ];
  return corners.map(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 4];
    const long = Math.hypot(bx - ax, bz - az);
    const n = Math.round(long);
    return Array.from({ length: n + 1 }, (_, k) => {
      const [px, pz] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      return { x: px, y: landHeight(px, pz), z: pz, along: (long * k) / n };
    });
  });
};

/** Posts and rails, and what stops the wheels: the whole plot, however fast you come. */
export const buildFence = (b, colliders) => {
  const WHITE = '#eceeea';
  sides().forEach(line => {
    const last = line.length - 1;
    const gaps = Math.round(last / 2.4);
    for (let i = 0; i < gaps; i++) {
      const p = line[Math.round((i / gaps) * last)];
      b.box(WHITE, 0.13, FENCE + 0.3, 0.13, p.x, p.y - 0.2, p.z, { ao: 0.9 });
      b.ball('#d9a63a', 0.1, p.x, p.y + FENCE + 0.15, p.z, { seg: 8, rings: 6 });
    }
    [FENCE, DOWN].forEach(up =>
      b.tube(
        WHITE,
        line.filter((_, k) => k % 4 === 0 || k === last).map(p => [p.x, p.y + up, p.z]),
        0.04,
        { seg: last, sides: 5 },
      ),
    );
  });
  colliders.push({ ...WARD, ward: true });
};

const netTexture = () => {
  const N = 64;
  const canvas = document.createElement('canvas');
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, N, N);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 7;
  ctx.beginPath();
  [-N, 0, N].forEach(d => {
    ctx.moveTo(d - 8, -8);
    ctx.lineTo(d + N + 8, N + 8);
    ctx.moveTo(d + N + 8, -8);
    ctx.lineTo(d - 8, N + 8);
  });
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
};

/** The net between the posts. Where it is touched it gives, shakes and turns red for a moment. */
export const createNet = scene => {
  const [pos, uv, index] = [[], [], []];
  sides().forEach(line => {
    const from = pos.length / 3;
    line.forEach((p, k) => {
      [DOWN, (DOWN + FENCE) / 2, FENCE].forEach(up => {
        pos.push(p.x, p.y + up, p.z);
        uv.push(p.along / MESH, up / MESH);
      });
      if (k) {
        const m = from + (k - 1) * 3;
        [0, 1].forEach(j =>
          index.push(m + j, m + j + 3, m + j + 1, m + j + 1, m + j + 3, m + j + 4),
        );
      }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();

  const touched = {
    uHit: { value: new THREE.Vector3() },
    uShake: { value: 0 },
    uRed: { value: 0 },
  };
  const material = new THREE.MeshLambertMaterial({
    color: '#f3f5f1',
    alphaMap: netTexture(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, touched);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uHit; uniform float uShake; varying float vNear;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
float gone = distance(position.xz, uHit.xz);
vNear = exp(-gone * gone * 0.16);
transformed -= normal * uShake * exp(-gone * gone * 0.3);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uRed; varying float vNear;')
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.08, 0.05), vNear * uRed);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += vec3(0.9, 0.05, 0.03) * vNear * uRed;',
      );
  };
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  scene.add(mesh);

  let age = 99;
  let force = 0;
  return {
    touch(x, y, z, power) {
      touched.uHit.value.set(x, y, z);
      age = 0;
      force = Math.min(0.55, 0.12 + power * 0.04);
    },
    update(dt) {
      age += dt;
      touched.uShake.value = force * Math.cos(age * 16) * Math.exp(-age * 3.4);
      touched.uRed.value = Math.exp(-age * 1.5);
    },
  };
};
