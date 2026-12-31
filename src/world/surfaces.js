import * as THREE from 'three';

/** What a part is made of. The shader draws the joints, grain and wear that go with it. */
export const SURFACES = {
  block: 1,
  brick: 2,
  plaster: 3, // old, and coming away
  wood: 4,
  tile: 5,
  iron: 6,
  rock: 7,
  slab: 8, // polished granite
  paint: 9, // walls that are looked after
  cham: 10, // old bricks laid without mortar
};

const [A, B, C] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [face, across, up, way] = [0, 1, 2, 3].map(() => new THREE.Vector3());
const Y = new THREE.Vector3(0, 1, 0);
const X = new THREE.Vector3(1, 0, 0);

/**
 * Lays each face out flat: two numbers in centimetres (along it, and up it from the foot of the
 * part), what it is made of, and a number of its own. `scale` is the size the part will be drawn at.
 * `o.along` is the way a beam runs, `o.wrap` the radius of a round part whose joints go round it;
 * `o.lay` gives both numbers for every corner, in metres, where the maker knows better.
 */
export const layOut = (g, surface, o, scale, seed) => {
  const p = g.attributes.position;
  const marks = new Int16Array(p.count * 4);
  if (surface) {
    const { min, max } = g.boundingBox;
    const [sx, sy, sz] = scale;
    const size = [(max.x - min.x) * sx, (max.y - min.y) * sy, (max.z - min.z) * sz];
    const runs = surface === SURFACES.wood || surface === SURFACES.iron;
    if (o.along) {
      way.set(...o.along).normalize();
    } else {
      const long = size.indexOf(Math.max(...size));
      way.set(+(long === 0), +(long === 1), +(long === 2));
    }
    const foot = new THREE.Vector3(
      ((min.x + max.x) / 2) * sx,
      runs ? ((min.y + max.y) / 2) * sy : min.y * sy,
      ((min.z + max.z) / 2) * sz,
    );
    const corner = [A, B, C];
    for (let i = 0; i < p.count; i += 3) {
      corner.forEach((v, k) => {
        v.fromBufferAttribute(p, i + k);
        v.set(v.x * sx, v.y * sy, v.z * sz).sub(foot);
      });
      face.crossVectors(across.subVectors(B, A), up.subVectors(C, A)).normalize();
      if (runs && Math.abs(face.dot(way)) < 0.9) {
        up.copy(way).addScaledVector(face, -face.dot(way)).normalize();
        across.crossVectors(up, face);
      } else {
        across.crossVectors(Math.abs(face.y) > 0.95 ? X : Y, face).normalize();
        up.crossVectors(face, across).normalize();
      }
      // The flat ends of a round part have no joints to go round
      const end = o.wrap && !runs && Math.abs(face.y) >= 0.9;
      let first = 0;
      corner.forEach((v, k) => {
        let u = v.dot(across);
        let w = v.dot(up);
        if (o.wrap && !runs && Math.abs(face.y) < 0.9) {
          let a = Math.atan2(v.z, v.x);
          first = k ? first : a;
          a += Math.round((first - a) / (Math.PI * 2)) * Math.PI * 2;
          u = -a * o.wrap;
          w = v.y;
        }
        if (o.lay) {
          [u, w] = o.lay[i + k];
        }
        const n = (i + k) * 4;
        marks[n] = Math.max(-32000, Math.min(32000, u * 100));
        marks[n + 1] = Math.max(-32000, Math.min(32000, w * 100));
        marks[n + 2] = end ? 0 : surface;
        marks[n + 3] = seed;
      });
    }
  }
  return new THREE.BufferAttribute(marks, 4);
};

export const SURFACE_VERT = 'attribute vec4 aSurf; varying vec4 vSurf;';
export const SURFACE_VERT_MAIN = 'vSurf = vec4(aSurf.xy * 0.01, aSurf.zw);';

export const SURFACE_FRAG = `
varying vec4 vSurf;
// How far into a stone this point is (0 in the joint, 1 on the face), and a number for that stone
vec2 laid(vec2 p, vec2 size, float joint, float blur, float seed){
  vec2 c = p / size;
  c.x += 0.5 * mod(floor(c.y), 2.0) + 0.25;
  vec2 edge = (0.5 - abs(fract(c) - 0.5)) * size;
  return vec2(smoothstep(joint * 0.5, joint * 0.5 + max(joint * 0.8, blur), min(edge.x, edge.y)), hash21(floor(c) + seed));
}`;

/** Changes \`diffuseColor\` and leaves how far the surface stands out, in metres, in \`relief\`. */
export const SURFACE_COLOR = `
float relief = 0.0;
{
  float kind = floor(vSurf.z + 0.5);
  float seed = floor(vSurf.w + 0.5);
  vec2 q = vSurf.xy;
  vec2 wide = fwidth(q);
  float px = max(max(wide.x, wide.y), 0.0001); // metres to a pixel here
  float near = 1.0 - smoothstep(0.02, 0.09, px); // the finest grain is only for close up
  vec3 c = diffuseColor.rgb;
  if (kind < 0.5) {
  } else if (kind < 1.5) {
    vec2 b = laid(q, vec2(1.24, 0.62), 0.03, px, seed);
    float k = 1.0 - smoothstep(0.12, 0.4, px);
    float speck = vnoise(q * 34.0) * near;
    c *= mix(1.0, (0.9 + b.y * 0.2) * mix(0.62, 1.0, b.x), k);
    c *= 0.96 + speck * 0.1;
    relief = b.x * 0.022 * k + speck * 0.0016;
  } else if (kind < 2.5 || kind > 9.5) {
    float cham = step(9.5, kind);
    vec2 b = laid(q, vec2(0.46, 0.17), mix(0.024, 0.012, cham), px, seed);
    float k = 1.0 - smoothstep(0.045, 0.13, px);
    vec3 fired = mix(vec3(0.8, 0.78, 0.8), vec3(1.16, 1.12, 1.08), b.y);
    c *= mix(vec3(1.0), mix(fired, sqrt(fired), cham) * mix(mix(0.6, 0.74, cham), 1.0, b.x), k);
    // Lichen and rain have greyed the oldest walls
    float grey = smoothstep(0.5, 0.75, vnoise(q * vec2(1.7, 0.6) + seed) * 0.6 + vnoise(q * 6.0) * 0.4);
    c = mix(c, vec3(dot(c, vec3(0.4, 0.5, 0.1))) * vec3(1.25, 1.12, 0.95), grey * cham * 0.55);
    float worn = smoothstep(0.62, 0.8, vnoise(q * 1.1 + seed) * 0.7 + vnoise(q * 5.0) * 0.3);
    c = mix(c, c * vec3(0.72, 0.76, 0.66), worn * 0.7);
    relief = (b.x * 0.016 + b.y * 0.01) * k * (1.0 - cham * 0.5) + vnoise(q * 26.0) * 0.003 * near;
  } else if (kind > 7.5 && kind < 8.5) {
    // Large polished slabs, one above the other, with hairline joints
    vec2 size = vec2(1.8, 0.62);
    vec2 at = q / size + vec2(0.5, 0.0);
    vec2 edge = (0.5 - abs(fract(at) - 0.5)) * size;
    float k = 1.0 - smoothstep(0.05, 0.2, px);
    float seam = smoothstep(0.004, 0.004 + max(0.008, px), min(edge.x, edge.y));
    float id = hash21(floor(at) + seed);
    float speck = vnoise(q * 60.0) * 0.6 + vnoise(q * 23.0) * 0.4;
    float vein = vnoise(vec2(q.x * 1.3 + id * 9.0, q.y * 3.1));
    c *= mix(1.0, (0.95 + id * 0.1) * mix(0.66, 1.0, seam), k);
    c *= 1.0 + (speck - 0.5) * 0.22 * near + (vein - 0.5) * 0.08;
    relief = seam * 0.006 * k;
  } else if (kind < 3.5 || kind > 8.5) {
    // Rain runs down it, and here and there the top coat has come away
    float run = vnoise(vec2(q.x * 3.2 + seed, q.y * 0.32)) * 0.65 + vnoise(vec2(q.x * 9.0, q.y * 0.7 + seed)) * 0.35;
    float field = vnoise(q * 0.8 + seed * 1.7) * 0.68 + vnoise(q * 3.7 + seed) * 0.24 + vnoise(q * 11.0) * 0.08;
    float old = step(kind, 8.0);
    float gone = old * smoothstep(0.7, 0.7 + max(0.02, px), field);
    c *= 0.88 + run * 0.2;
    c = mix(c, c * vec3(0.8, 0.77, 0.74), gone);
    c *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.7, q.y + run * 0.4)); // damp at the foot
    relief = -old * smoothstep(0.66, 0.76, field) * 0.014 + vnoise(q * 17.0) * 0.0035 * near;
  } else if (kind < 4.5) {
    float board = floor(q.x / 0.26 + 0.5);
    float gap = abs(q.x - (board - 0.5) * 0.26);
    gap = min(gap, 0.26 - gap);
    float k = 1.0 - smoothstep(0.05, 0.16, px);
    float seam = smoothstep(0.006, 0.006 + max(0.01, px), gap);
    float grain = vnoise(vec2(q.x * 46.0, q.y * 1.7 + board * 7.0 + seed));
    float band = vnoise(vec2(q.x * 15.0, q.y * 0.6 + board * 3.0 + seed));
    c *= mix(1.0, (0.9 + hash21(vec2(board, seed)) * 0.2) * mix(0.5, 1.0, seam), k);
    c *= 1.0 + ((grain - 0.5) * 0.34 * near + (band - 0.5) * 0.24) * k;
    relief = seam * 0.012 * k + grain * 0.004 * near;
  } else if (kind < 5.5) {
    // Half-round clay tiles in overlapping rows, the lower edge of each a shallow U
    float x = fract(q.x / 0.3) - 0.5;
    float round_ = 1.0 - 4.0 * x * x;
    float up = q.y / 0.36 + round_ * 0.3;
    float row = floor(up);
    float y = up - row;
    float k = 1.0 - smoothstep(0.07, 0.2, px);
    float id = hash21(vec2(floor(q.x / 0.3), row) + seed);
    float shade = mix(0.58, 1.0, smoothstep(0.0, 0.3, round_)) * (1.0 - 0.42 * smoothstep(0.78, 1.0, y));
    c *= mix(1.0, shade * (0.88 + id * 0.36), k);
    float moss = smoothstep(0.62, 0.82, vnoise(q * 0.9 + seed) * 0.7 + vnoise(q * 4.0) * 0.3);
    c = mix(c, c * vec3(0.74, 0.86, 0.62), moss * 0.6);
    relief = (round_ * 0.05 + (1.0 - y) * smoothstep(0.0, 0.16, y) * 0.035) * k;
  } else if (kind < 6.5) {
    float rust = smoothstep(0.45, 0.75, vnoise(vec2(q.x * 5.0, q.y * 1.2) + seed) * 0.6 + vnoise(q * 8.0 + seed) * 0.4);
    c = mix(c, c * vec3(1.35, 0.78, 0.55), rust * 0.75);
    float at = (fract(q.y / 0.3) - 0.5) * 0.3;
    float rivet = 1.0 - smoothstep(0.022, 0.022 + max(0.01, px), length(vec2(abs(q.x) - 0.045, at)));
    float k = 1.0 - smoothstep(0.02, 0.06, px);
    c *= 1.0 + rivet * 0.35 * k;
    relief = rivet * 0.014 * k + rust * 0.002;
  } else {
    // Limestone: fluted from top to bottom by rain, split along its beds, pitted all over
    vec3 w = vRaw;
    float side = w.x * 0.8 + w.z * 0.6;
    float back = w.z * 0.8 - w.x * 0.6;
    float bend = vnoise(vec2(side * 0.4, w.y * 0.3 + back)) * 1.4;
    float flute = 1.0 - abs(2.0 * vnoise(vec2(side * 1.3 + bend + back * 0.5, w.y * 0.09)) - 1.0);
    float rib = 1.0 - abs(2.0 * vnoise(vec2(side * 3.7 + bend * 2.0 + back, w.y * 0.3)) - 1.0);
    float bed = 1.0 - abs(2.0 * vnoise(vec2(side * 0.3 + back * 0.3, w.y * 1.5 + bend)) - 1.0);
    float pit = vnoise(vec2(side * 7.0, w.y * 5.0 + back * 7.0)) * 0.6 + vnoise(vec2(side * 17.0 + back * 9.0, w.y * 13.0)) * 0.4;
    float deep = smoothstep(0.86, 1.0, flute) * 0.6 + smoothstep(0.9, 1.0, bed) * 0.5;
    c *= 0.94 + (rib - 0.5) * 0.16 + (pit - 0.5) * 0.3 * near;
    c *= 1.0 - deep * 0.34;
    c = mix(c, c * vec3(0.78, 0.88, 0.6), smoothstep(0.58, 0.8, vnoise(vec2(side * 0.6, w.y * 0.4 + back * 0.5))) * 0.4);
    relief = -deep * 0.05 - flute * 0.03 + rib * 0.02 + pit * 0.03 * near;
  }
  diffuseColor.rgb = c;
}`;

/** Tilts the normal by the slope of \`relief\`, so the sun picks out every joint. */
export const SURFACE_NORMAL = `
{
  vec3 sx = dFdx(-vViewPosition);
  vec3 sy = dFdy(-vViewPosition);
  vec3 r1 = cross(sy, normal);
  vec3 r2 = cross(normal, sx);
  float det = dot(sx, r1);
  vec3 lean = sign(det) * (dFdx(relief) * r1 + dFdy(relief) * r2);
  // Seen edge on there is less than a pixel to a joint, and it would only sparkle
  float facing = smoothstep(0.08, 0.4, abs(dot(normal, normalize(vViewPosition))));
  normal = normalize(max(abs(det), 1e-9) * normal - clamp(lean, -abs(det) * 1.2, abs(det) * 1.2) * facing);
}`;
