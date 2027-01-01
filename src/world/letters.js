import * as THREE from 'three';
import { rest } from './pace';
import { DISPLAY } from './signs';

const SIZE = 150;

/** Follows the edge of a drawn glyph and returns closed loops, in canvas pixels. */
const trace = (alpha, w, h) => {
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : alpha[(y * w + x) * 4 + 3] / 255);
  const next = new Map();
  const key = (x, y) => `${x.toFixed(3)},${y.toFixed(3)}`;
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const [a, b, c, d] = [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)];
      const code = (a > 0.5) * 8 + (b > 0.5) * 4 + (c > 0.5) * 2 + (d > 0.5) * 1;
      if (code === 0 || code === 15) {
        continue;
      }
      const cut = (p, q) => (0.5 - p) / (q - p);
      const top = () => [x + cut(a, b), y];
      const right = () => [x + 1, y + cut(b, c)];
      const bottom = () => [x + cut(d, c), y + 1];
      const left = () => [x, y + cut(a, d)];
      const line = (p, q) => next.set(key(...p), [p, q]);
      // Ink stays on the same side of every piece, so the pieces join into loops
      const cases = {
        1: [[left, bottom]],
        2: [[bottom, right]],
        3: [[left, right]],
        4: [[right, top]],
        5: [
          [left, top],
          [right, bottom],
        ],
        6: [[bottom, top]],
        7: [[left, top]],
        8: [[top, left]],
        9: [[top, bottom]],
        10: [
          [top, right],
          [bottom, left],
        ],
        11: [[top, right]],
        12: [[right, left]],
        13: [[right, bottom]],
        14: [[bottom, left]],
      };
      cases[code].forEach(([p, q]) => line(p(), q()));
    }
  }
  const loops = [];
  while (next.size) {
    const first = next.keys().next().value;
    const loop = [];
    let k = first;
    while (next.has(k)) {
      const [p, q] = next.get(k);
      next.delete(k);
      loop.push(p);
      k = key(...q);
    }
    if (loop.length > 8) {
      loops.push(loop);
    }
  }
  return loops;
};

/** Drops points that sit on a straight line between their neighbours. */
const simplify = (points, slack) => {
  if (points.length < 3) {
    return points;
  }
  const [ax, ay] = points[0];
  const [bx, by] = points[points.length - 1];
  const length = Math.hypot(bx - ax, by - ay);
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i];
    const d = length
      ? Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / length
      : Math.hypot(px - ax, py - ay);
    if (d > far) {
      far = d;
      index = i;
    }
  }
  if (far <= slack) {
    return [points[0], points[points.length - 1]];
  }
  return [
    ...simplify(points.slice(0, index + 1), slack).slice(0, -1),
    ...simplify(points.slice(index), slack),
  ];
};

const area = loop =>
  loop.reduce((sum, [x, y], i) => {
    const [nx, ny] = loop[(i + 1) % loop.length];
    return sum + x * ny - nx * y;
  }, 0) / 2;

/** Solid letters in the display font for any text. Each comes with the size of its box. */
export const letterGeometries = async (text, height, depth) => {
  if (document.fonts) {
    await document.fonts.load(`${SIZE}px ${DISPLAY}`, text).catch(() => {});
  }
  const canvas = document.createElement('canvas');
  const size = SIZE * 1.7;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const font = `400 ${SIZE}px ${DISPLAY}`;
  ctx.font = font;
  const cap = ctx.measureText('H').actualBoundingBoxAscent;
  const scale = height / cap;
  const cache = {};
  let x = 0;
  const letters = [];
  for (const char of [...text]) {
    await rest();
    const advance = ctx.measureText(char).width * scale;
    if (char.trim()) {
      if (!cache[char]) {
        ctx.clearRect(0, 0, size, size);
        ctx.font = font;
        ctx.fillText(char, 20, SIZE * 1.3);
        const image = ctx.getImageData(0, 0, size, size);
        const loops = trace(image.data, image.width, image.height)
          .map(loop => simplify([...loop, loop[0]], 0.7).slice(0, -1))
          .map(loop => loop.map(([px, py]) => [(px - 20) * scale, (SIZE * 1.3 - py) * scale]))
          .filter(loop => loop.length > 2);
        const outer = Math.sign(
          area([...loops].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0]),
        );
        const toVectors = loop => loop.map(p => new THREE.Vector2(...p));
        const shapes = loops
          .filter(loop => Math.sign(area(loop)) === outer)
          .map(loop => new THREE.Shape(toVectors(loop)));
        loops
          .filter(loop => Math.sign(area(loop)) !== outer)
          .forEach(loop => shapes[0].holes.push(new THREE.Path(toVectors(loop))));
        const geometry = new THREE.ExtrudeGeometry(shapes, {
          depth: depth - 0.12,
          bevelEnabled: true,
          bevelSize: 0.04,
          bevelThickness: 0.06,
          bevelSegments: 2,
        });
        geometry.center();
        geometry.computeBoundingBox();
        cache[char] = geometry;
      }
      const { max } = cache[char].boundingBox;
      letters.push({ geometry: cache[char], x: x + advance / 2, half: [max.x, max.y, max.z] });
    }
    x += char.trim() ? advance + height * 0.07 : height * 0.45;
  }
  letters.forEach(letter => (letter.x -= x / 2));
  return letters;
};
