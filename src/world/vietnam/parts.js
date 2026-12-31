import * as THREE from 'three';
import { bridgeHeight } from '../layout';

export const YIN_YANG = ['#8a5a44', '#75483a']; // old clay tiles
export const IMPERIAL = ['#e8a92c', '#cf8f1f']; // the emperor's yellow
export const RED_WOOD = '#8f2f1c';
export const LANTERNS = ['#ff6b4a', '#ffc24a', '#5be2d4', '#ff8fb0', '#b8e35c'];

/**
 * A hipped roof whose corners sweep up, as on temples and palaces.
 * `y` is the eave; `ridge` is how much of the width is left at the top.
 */
export const sweptRoof = (b, o) => {
  const { w, d, h, x = 0, y = 0, z = 0, lift = 0.55, ridge = 0.5, tiles = YIN_YANG } = o;
  const ROWS = 6;
  const COLS = 8;
  const rise = (u, t) => h * t ** 1.35 + lift * Math.abs(u) ** 5 * (1 - t) ** 2;
  // Front, right, back, left: u runs along the eave, t from the eave up to the ridge
  const sides = [
    (u, t) => [((u * w) / 2) * (1 - t + ridge * t), rise(u, t), (d / 2) * (1 - t)],
    (u, t) => [(w / 2) * (1 - t + ridge * t), rise(u, t), ((-u * d) / 2) * (1 - t)],
    (u, t) => [((-u * w) / 2) * (1 - t + ridge * t), rise(u, t), (-d / 2) * (1 - t)],
    (u, t) => [(-w / 2) * (1 - t + ridge * t), rise(u, t), ((u * d) / 2) * (1 - t)],
  ];
  const sheet = (hex, quads) => {
    const pos = [];
    quads.forEach(([p, q, r, s]) => pos.push(...p, ...q, ...r, ...p, ...r, ...s));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    b.add(g, hex, x, y, z, { ao: 1 });
  };
  const us = Array.from({ length: COLS }, (_, i) => [(i / COLS) * 2 - 1, ((i + 1) / COLS) * 2 - 1]);
  for (let r = 0; r < ROWS; r++) {
    const [t0, t1] = [r / ROWS, (r + 1) / ROWS];
    sheet(
      tiles[r % 2],
      sides.flatMap(at => us.map(([a, c]) => [at(a, t0), at(c, t0), at(c, t1), at(a, t1)])),
    );
  }
  const under = p => [p[0], p[1] - 0.2, p[2]];
  sheet(
    '#fff3dc',
    sides.flatMap(at => us.map(([a, c]) => [under(at(a, 0)), under(at(c, 0)), at(c, 0), at(a, 0)])),
  );
  b.box('#5a3324', w * 0.94, 0.1, d * 0.94, x, y - 0.12, z, { ao: 1 });
  b.box(tiles[1], w * ridge + 0.3, 0.26, 0.28, x, y + h - 0.08, z, { ao: 1 });
  [1, -1].forEach(s =>
    b.tube(
      tiles[1],
      [
        [x + s * (w * ridge * 0.5), y + h, z],
        [x + s * (w * ridge * 0.5 + 0.3), y + h + 0.2, z],
        [x + s * (w * ridge * 0.5 + 0.35), y + h + 0.55, z],
      ],
      0.09,
      { seg: 4, sides: 5 },
    ),
  );
};

/** A doorway with a round head, dark inside. `y` is the sill, `z` the face of the wall. */
export const archway = (b, x, y, z, w, h, hex = '#3a2a24', trim = null) => {
  const outline = (width, height) => {
    const s = new THREE.Shape();
    const r = width / 2;
    s.moveTo(-r, 0);
    s.lineTo(-r, height - r);
    s.absarc(0, height - r, r, Math.PI, 0, true);
    s.lineTo(r, 0);
    return s;
  };
  if (trim) {
    b.extrude(trim, outline(w + 0.4, h + 0.2), 0.12, x, y, z, { ao: 1 });
  }
  b.extrude(hex, outline(w, h), 0.16, x, y, z + 0.02, { ao: 1 });
};

/** The planks or slabs of a bridge that runs north to south. */
export const deckNorth = (b, { x, z, half, width }, n, colors) => {
  for (let i = 0; i < n; i++) {
    const at = z - half + ((i + 0.5) / n) * half * 2;
    const slope = Math.atan2(bridgeHeight(x, at - 0.2) - bridgeHeight(x, at + 0.2), 0.4) || 0;
    b.box(
      colors[i % colors.length],
      width,
      0.24,
      (half * 2) / n + 0.02,
      x,
      bridgeHeight(x, at) - 0.12,
      at,
      { rx: slope + 0.0001, ao: 1 },
    );
  }
};

/** Lanterns on a wire between two points. */
export const lanternLine = (b, from, to, n, start = 0) => {
  const at = t => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * 0.7,
    from[2] + (to[2] - from[2]) * t,
  ];
  b.tube('#3a2a1c', [at(0), at(0.25), at(0.5), at(0.75), at(1)], 0.02, { sides: 4, seg: 10 });
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at((i + 0.5) / n);
    b.ball(LANTERNS[(i + start) % 5], 0.3, x, y - 0.38, z, {
      glow: true,
      s: [1, i % 2 ? 1.25 : 0.86, 1],
      seg: 10,
      rings: 7,
      ao: 1,
    });
    b.cyl('#fbbc2a', 0.02, 0.06, 0.2, x, y - 0.92, z, { seg: 6 });
  }
};

/** The board beside the road that says where you are. */
export const nameBoard = (b, signs, colliders, { x, z, text, sub, ry = 0.25, w = 4.8 }) => {
  b.at(x, 0, z, ry, () => {
    [1, -1].forEach(s => b.cyl('#c5ccd6', 0.07, 0.08, 2.9, s * w * 0.36, -0.1, -0.12, { seg: 8 }));
    b.box('#e8edf3', w + 0.16, 1.36, 0.1, 0, 1.62, -0.07, { ao: 1 });
  });
  signs.add({
    text,
    sub,
    w,
    h: 1.2,
    bg: '#17509e',
    fg: '#ffffff',
    ry,
    position: [x, 2.3, z],
  });
  colliders.push({ x, z, hx: w * 0.42, hz: 0.25, h: 2.5 });
};

/** Nothing tall may grow in this rectangle. */
export const keepClear = (clear, x0, z0, x1, z1) => {
  for (let x = x0; x <= x1; x += 3) {
    for (let z = z0; z <= z1; z += 3) {
      clear.push([x, z]);
    }
  }
};

export const landmark = (id, title, x, z, spawn, size = [5, 4]) => ({
  id,
  type: 'landmark',
  title,
  x,
  z,
  hw: size[0],
  hd: size[1],
  h: Math.PI,
  spawn: { x: spawn[0], z: spawn[1] },
});
