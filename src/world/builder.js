import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { due, rest } from './pace';
import {
  SURFACES,
  SURFACE_COLOR,
  SURFACE_FRAG,
  SURFACE_NORMAL,
  SURFACE_VERT,
  SURFACE_VERT_MAIN,
  layOut,
} from './surfaces';
import { GLSL_NOISE } from './util';

const color = new THREE.Color();
const euler = new THREE.Euler();
const quat = new THREE.Quaternion();
const vec = new THREE.Vector3();
const scl = new THREE.Vector3();

const paints = new Map();
/** A colour as the three numbers light is counted in, worked out once for each. */
const paint = hex => {
  if (!paints.has(hex)) {
    paints.set(hex, color.set(hex).toArray());
  }
  return paints.get(hex);
};

/**
 * Collects coloured primitives and merges them, so a whole street is one draw call.
 * `glow` parts go to a second mesh whose colour lights up at night.
 */
export class Builder {
  constructor() {
    this.made = { solid: [], glow: [], leaf: [] };
    this.orders = []; // parts asked for and not made yet
    this.stack = [new THREE.Matrix4()];
    this.skin = {};
    this.count = 0;
  }

  /** While `fn` runs, a part painted in one of these colours is made of what the map says. */
  wear(map, fn) {
    const was = this.skin;
    this.skin = { ...was, ...map };
    fn(this);
    this.skin = was;
    return this;
  }

  /** Runs `fn` with everything it adds placed relative to x, y, z. */
  at(x, y, z, ry, fn, s = 1) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
      new THREE.Vector3(s, s, s),
    );
    this.stack.push(this.top.clone().multiply(m));
    fn(this);
    this.stack.pop();
    return this;
  }

  get top() {
    return this.stack[this.stack.length - 1];
  }

  /** Asks for a part. `geometry` may be a function that makes one, so that the work comes later. */
  add(geometry, hex, x = 0, y = 0, z = 0, o = {}) {
    const kind = o.kind || (o.glow ? 'glow' : 'solid');
    const order = { geometry, hex, x, y, z, o, kind, top: this.top };
    if (kind === 'solid') {
      this.count += 1;
      order.surface = SURFACES[o.surf || this.skin[hex]] || 0;
      order.seed = (this.count * 37) % 251;
    }
    this.orders.push(order);
    return this;
  }

  make({ geometry: source, hex, x, y, z, o, kind, top, surface, seed }) {
    const geometry = typeof source === 'function' ? source() : source;
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    Object.keys(g.attributes).forEach(name => {
      if (name !== 'position' && name !== 'normal') {
        g.deleteAttribute(name);
      }
    });
    if (o.flat) {
      g.computeVertexNormals();
    }
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    const height = max.y - min.y;
    // A little darkening towards the foot of tall parts grounds them
    const foot = o.ao === undefined ? (height > 1.4 ? 0.8 : 1) : o.ao;
    const p = g.attributes.position;
    const colors = new Float32Array(p.count * 3);
    const [red, green, blue] = paint(hex);
    for (let i = 0; i < p.count; i++) {
      const t = height > 0 ? (p.getY(i) - min.y) / height : 1;
      const light = foot + (1 - foot) * Math.min(1, t * 1.6);
      colors[i * 3] = red * light;
      colors[i * 3 + 1] = green * light;
      colors[i * 3 + 2] = blue * light;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    quat.setFromEuler(euler.set(o.rx || 0, o.ry || 0, o.rz || 0));
    const s = o.s || 1;
    const sizes = Array.isArray(s) ? s : [s, s, s];
    scl.set(...sizes);
    if (kind === 'solid') {
      g.setAttribute('aSurf', layOut(g, surface, o, sizes, seed));
    }
    const m = new THREE.Matrix4().compose(vec.set(x, y, z), quat, scl);
    g = g.applyMatrix4(m.premultiply(top));
    this.made[kind].push(g);
  }

  /** Every part so far, made. */
  get parts() {
    const { orders } = this;
    this.orders = [];
    orders.forEach(order => this.make(order));
    return this.made;
  }

  /** Makes what was asked for without holding up the page. */
  async bake() {
    const { orders } = this;
    this.orders = [];
    for (let i = 0; i < orders.length; i++) {
      this.make(orders[i]);
      if (due()) {
        await rest();
      }
    }
  }

  // For box, cyl and cone, y is the bottom; for ball and torus, the centre.
  box(hex, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    const g = () =>
      o.round ? new RoundedBoxGeometry(w, h, d, 2, o.round) : new THREE.BoxGeometry(w, h, d);
    if (o.rx || o.rz) {
      return this.add(g, hex, x, y, z, o); // tilted parts turn about their own centre
    }
    return this.add(g, hex, x, y + h / 2, z, o);
  }

  cyl(hex, rTop, rBottom, h, x = 0, y = 0, z = 0, options = {}) {
    const o = { wrap: Math.max(rTop, rBottom), ...options };
    const g = () => new THREE.CylinderGeometry(rTop, rBottom, h, o.seg || 14, 1, !!o.open);
    if (o.rx || o.rz) {
      return this.add(g, hex, x, y, z, o);
    }
    return this.add(g, hex, x, y + h / 2, z, o);
  }

  ball(hex, r, x = 0, y = 0, z = 0, o = {}) {
    const g = () => new THREE.SphereGeometry(r, o.seg || 14, o.rings || 10);
    return this.add(g, hex, x, y, z, o);
  }

  torus(hex, r, tube, x = 0, y = 0, z = 0, o = {}) {
    return this.add(
      () => new THREE.TorusGeometry(r, tube, o.rings || 8, o.seg || 22, o.arc || Math.PI * 2),
      hex,
      x,
      y,
      z,
      o,
    );
  }

  tube(hex, points, r, o = {}) {
    return this.add(
      () => {
        const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
        const seg = o.seg || points.length * 4;
        curve.arcLengthDivisions = Math.max(24, seg * 2); // 200 otherwise, for a blade of bamboo
        return new THREE.TubeGeometry(curve, seg, r, o.sides || 6);
      },
      hex,
      0,
      0,
      0,
      {
        ao: 1,
        along: points[points.length - 1].map((n, i) => n - points[0][i]),
        ...o,
      },
    );
  }

  /** `points` is a flat outline in x/y, extruded along z and centred on it. */
  extrude(hex, points, depth, x = 0, y = 0, z = 0, o = {}) {
    const shape =
      points instanceof THREE.Shape
        ? points
        : new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
    const g = () =>
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: !!o.bevel,
        bevelSize: o.bevel || 0,
        bevelThickness: o.bevel || 0,
        bevelSegments: 2,
        curveSegments: 14,
      }).translate(0, 0, -depth / 2);
    return this.add(g, hex, x, y, z, o);
  }

  geometry(kind = 'solid') {
    const list = this.parts[kind];
    return list.length ? mergeGeometries(list, false) : null;
  }

  /** The same as `build` for something as big as a town, taking its time over it. */
  async raise(materials, cell) {
    await this.bake();
    const group = new THREE.Group();
    // Cut into squares of the map, so the camera and the sun skip what they can't see
    const cells = new Map();
    for (const kind of Object.keys(this.made)) {
      for (const g of this.made[kind]) {
        if (due()) {
          await rest();
        }
        g.computeBoundingBox();
        const { min, max } = g.boundingBox;
        const key = `${Math.floor((min.x + max.x) / 2 / cell)},${Math.floor(
          (min.z + max.z) / 2 / cell,
        )}`;
        if (!cells.has(key)) {
          cells.set(key, new Builder());
        }
        cells.get(key).made[kind].push(g);
      }
    }
    for (const part of Array.from(cells.values())) {
      await rest();
      group.add(...part.build(materials).children);
    }
    for (const mesh of group.children) {
      mesh.userData.fixed = true; // see shown.js
    }
    return group;
  }

  /** Everything added so far as a group with one mesh per material. */
  build(materials) {
    const group = new THREE.Group();
    ['solid', 'glow', 'leaf'].forEach(kind => {
      const g = this.geometry(kind);
      if (g) {
        const mesh = new THREE.Mesh(g, materials[kind]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
    });
    return group;
  }
}

/** Lets a tree or a pole that was just hit quiver, wherever `shared.bump` says it stands. */
export const shakes = (shader, shared) => {
  shader.uniforms.uBump = shared.bump;
  shader.uniforms.uBumpAt = shared.bumpAt;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform vec2 uBump;\nuniform vec4 uBumpAt;')
    .replace(
      '#include <project_vertex>',
      `#include <project_vertex>
if (abs(uBump.x) + abs(uBump.y) > 0.0005) {
  vec4 stands = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    stands = instanceMatrix * stands;
  #endif
  stands = modelMatrix * stands;
  float near = 1.0 - smoothstep(uBumpAt.w * 0.7, uBumpAt.w, distance(stands.xz, uBumpAt.xz));
  float high = max(0.0, stands.y - uBumpAt.y) * 0.2;
  mvPosition.xyz += mat3(viewMatrix) * vec3(uBump.x, 0.0, uBump.y) * near * high * sqrt(high);
  gl_Position = projectionMatrix * mvPosition;
}`,
    );
};

export const createMaterials = shared => {
  const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  // Weathering: paint, plaster and wood are never one flat colour
  solid.onBeforeCompile = shader => {
    shakes(shader, shared);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRaw; ${SURFACE_VERT}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvRaw = position; ${SURFACE_VERT_MAIN}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vRaw;\n${GLSL_NOISE}\n${SURFACE_FRAG}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float stain = vnoise(vec2(vRaw.x + vRaw.z, vRaw.y * 0.45) * 1.6);
float grain = vnoise(vec2(vRaw.x - vRaw.z, vRaw.y) * 9.0);
diffuseColor.rgb *= 0.88 + stain * 0.16 + grain * 0.07;
${SURFACE_COLOR}`,
      )
      .replace('#include <normal_fragment_maps>', SURFACE_NORMAL);
  };
  const glow = new THREE.MeshLambertMaterial({ vertexColors: true });
  glow.onBeforeCompile = shader => {
    shakes(shader, shared);
    shader.uniforms.uNight = shared.night;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPane;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight; varying vec3 vPane;')
      .replace(
        '#include <color_fragment>',
        // By day a window mirrors the sky in slanting bands; by night the lamp behind it shows
        `float band = fract((vPane.x - vPane.z * 0.6 + vPane.y * 0.8) * 0.42);
float shine = smoothstep(0.42, 0.45, band) * (1.0 - smoothstep(0.62, 0.65, band));
shine += smoothstep(0.7, 0.72, band) * (1.0 - smoothstep(0.76, 0.78, band)) * 0.7;
vec3 pane = mix(vec3(0.05, 0.13, 0.17), vColor, 0.45) * (1.0 + shine * 0.3) + vec3(0.03, 0.06, 0.07) * shine;
diffuseColor.rgb = mix(pane, vColor, uNight);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += vColor * uNight * 1.15;',
      );
  };
  const leaf = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  leaf.onBeforeCompile = shader => shakes(shader, shared);
  return { solid, glow, leaf };
};
