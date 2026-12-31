import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLSL_NOISE } from './util';

const color = new THREE.Color();
const euler = new THREE.Euler();
const quat = new THREE.Quaternion();
const vec = new THREE.Vector3();
const scl = new THREE.Vector3();

/**
 * Collects coloured primitives and merges them, so a whole street is one draw call.
 * `glow` parts go to a second mesh whose colour lights up at night.
 */
export class Builder {
  constructor() {
    this.parts = { solid: [], glow: [], leaf: [] };
    this.stack = [new THREE.Matrix4()];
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

  add(geometry, hex, x = 0, y = 0, z = 0, o = {}) {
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
    for (let i = 0; i < p.count; i++) {
      const t = height > 0 ? (p.getY(i) - min.y) / height : 1;
      color.set(hex).multiplyScalar(foot + (1 - foot) * Math.min(1, t * 1.6));
      color.toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    quat.setFromEuler(euler.set(o.rx || 0, o.ry || 0, o.rz || 0));
    const s = o.s || 1;
    scl.set(...(Array.isArray(s) ? s : [s, s, s]));
    const m = new THREE.Matrix4().compose(vec.set(x, y, z), quat, scl);
    g = g.applyMatrix4(this.top.clone().multiply(m));
    this.parts[o.kind || (o.glow ? 'glow' : 'solid')].push(g);
    return this;
  }

  // For box, cyl and cone, y is the bottom; for ball and torus, the centre.
  box(hex, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    const g = o.round
      ? new RoundedBoxGeometry(w, h, d, 2, o.round)
      : new THREE.BoxGeometry(w, h, d);
    if (o.rx || o.rz) {
      return this.add(g, hex, x, y, z, o); // tilted parts turn about their own centre
    }
    return this.add(g, hex, x, y + h / 2, z, o);
  }

  cyl(hex, rTop, rBottom, h, x = 0, y = 0, z = 0, o = {}) {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, o.seg || 14, 1, !!o.open);
    if (o.rx || o.rz) {
      return this.add(g, hex, x, y, z, o);
    }
    return this.add(g, hex, x, y + h / 2, z, o);
  }

  ball(hex, r, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.seg || 14, o.rings || 10), hex, x, y, z, o);
  }

  torus(hex, r, tube, x = 0, y = 0, z = 0, o = {}) {
    return this.add(
      new THREE.TorusGeometry(r, tube, o.rings || 8, o.seg || 22, o.arc || Math.PI * 2),
      hex,
      x,
      y,
      z,
      o,
    );
  }

  tube(hex, points, r, o = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return this.add(
      new THREE.TubeGeometry(curve, o.seg || points.length * 4, r, o.sides || 6),
      hex,
      0,
      0,
      0,
      { ao: 1, ...o },
    );
  }

  /** `points` is a flat outline in x/y, extruded along z and centred on it. */
  extrude(hex, points, depth, x = 0, y = 0, z = 0, o = {}) {
    const shape =
      points instanceof THREE.Shape
        ? points
        : new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: !!o.bevel,
      bevelSize: o.bevel || 0,
      bevelThickness: o.bevel || 0,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.translate(0, 0, -depth / 2);
    return this.add(g, hex, x, y, z, o);
  }

  geometry(kind = 'solid') {
    const list = this.parts[kind];
    return list.length ? mergeGeometries(list, false) : null;
  }

  /** Everything added so far as a group with one mesh per material. */
  build(materials, cell = 0) {
    const group = new THREE.Group();
    if (cell) {
      // Cut into squares of the map, so the camera and the sun skip what they can't see
      const cells = new Map();
      Object.keys(this.parts).forEach(kind =>
        this.parts[kind].forEach(g => {
          g.computeBoundingBox();
          const { min, max } = g.boundingBox;
          const key = `${Math.floor((min.x + max.x) / 2 / cell)},${Math.floor(
            (min.z + max.z) / 2 / cell,
          )}`;
          if (!cells.has(key)) {
            cells.set(key, new Builder());
          }
          cells.get(key).parts[kind].push(g);
        }),
      );
      cells.forEach(part => group.add(...part.build(materials).children));
      return group;
    }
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
      .replace('#include <common>', '#include <common>\nvarying vec3 vRaw;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRaw = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRaw;\n${GLSL_NOISE}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float stain = vnoise(vec2(vRaw.x + vRaw.z, vRaw.y * 0.45) * 1.6);
float grain = vnoise(vec2(vRaw.x - vRaw.z, vRaw.y) * 9.0);
diffuseColor.rgb *= 0.88 + stain * 0.16 + grain * 0.07;`,
      );
  };
  const glow = new THREE.MeshLambertMaterial({ vertexColors: true });
  glow.onBeforeCompile = shader => {
    shakes(shader, shared);
    shader.uniforms.uNight = shared.night;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace(
        '#include <color_fragment>',
        'diffuseColor.rgb = mix(mix(vec3(0.05, 0.13, 0.17), vColor, 0.45), vColor, uNight);',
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
