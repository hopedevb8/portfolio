import * as THREE from 'three';
import { bridgeHeight } from '../layout';

export const YIN_YANG = ['#8a5a44', '#75483a']; // old clay tiles
export const IMPERIAL = ['#e8a92c', '#cf8f1f']; // the emperor's yellow
export const RED_WOOD = '#8f2f1c';
export const LANTERNS = ['#ff6b4a', '#ffc24a', '#5be2d4', '#ff8fb0', '#b8e35c'];

/** A box whose top is another size than its foot: battered walls, flared cornices. */
export const flare = (b, hex, [w0, d0], [w1, d1], h, x = 0, y = 0, z = 0, o = {}) => {
  const g = new THREE.BoxGeometry(1, h, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0;
    p.setXYZ(i, p.getX(i) * (top ? w1 : w0), p.getY(i), p.getZ(i) * (top ? d1 : d0));
  }
  b.add(g, hex, x, y + h / 2, z, { flat: true, ...o });
};

/**
 * A limb that changes thickness along its way: fingers, rocks, horns.
 * `radii` has a radius, or [across, along z], for each point; `rough` knocks the surface about.
 */
export const taper = (b, hex, points, radii, o = {}) => {
  const { sides = 9, seg = points.length * 3, rough = 0, rng = Math.random, ...rest } = o;
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const at = t => {
    const k = t * (radii.length - 1);
    const i = Math.min(radii.length - 2, Math.floor(k));
    const f = k - i;
    const pair = r => (Array.isArray(r) ? r : [r, r]);
    const [p, q] = [pair(radii[i]), pair(radii[i + 1])];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  };
  const east = new THREE.Vector3(1, 0, 0);
  const south = new THREE.Vector3(0, 0, 1);
  const pos = [];
  const index = [];
  for (let j = 0; j <= seg; j++) {
    const t = j / seg;
    const c = curve.getPoint(t);
    const way = curve.getTangent(t);
    // Two directions across the limb, kept as close to x and z as it allows
    const v = south.clone().addScaledVector(way, -way.z);
    const u = new THREE.Vector3();
    if (v.lengthSq() < 0.05) {
      u.copy(east).addScaledVector(way, -way.x).normalize();
      v.crossVectors(u, way).normalize();
    } else {
      v.normalize();
      u.crossVectors(way, v).normalize();
    }
    const [ru, rv] = at(t);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const k = 1 + (rng() - 0.5) * rough;
      const q = c
        .clone()
        .addScaledVector(u, Math.cos(a) * ru * k)
        .addScaledVector(v, Math.sin(a) * rv * k);
      pos.push(q.x, q.y, q.z);
      if (j < seg) {
        const [m, n] = [j * sides + i, j * sides + ((i + 1) % sides)];
        index.push(m, m + sides, n, n, m + sides, n + sides);
      }
    }
  }
  [0, seg].forEach(j => {
    const c = curve.getPoint(j / seg);
    pos.push(c.x, c.y, c.z);
    const mid = pos.length / 3 - 1;
    for (let i = 0; i < sides; i++) {
      const [m, n] = [j * sides + i, j * sides + ((i + 1) % sides)];
      index.push(...(j ? [mid, n, m] : [mid, m, n]));
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  b.add(g, hex, 0, 0, 0, { flat: rough > 0, ao: 1, ...rest });
};

/**
 * A roof whose corners sweep up, as on temples and palaces.
 * `y` is the eave; `ridge` is how much of the width is left at the top. Below `gable` the ends
 * slope like the sides; above it they stand upright as triangles. 1 is hipped all the way.
 */
export const sweptRoof = (b, o) => {
  const { w, d, h, x = 0, y = 0, z = 0, lift = 0.55, ridge = 0.5, gable = 1 } = o;
  const { tiles = YIN_YANG, crest = '#cfc4ae', plaster = '#6b4a38' } = o;
  const ROWS = 10;
  const COLS = 8;
  const rise = (u, t) => h * t ** 1.35 + lift * Math.abs(u) ** 5 * (1 - t) ** 2;
  const half = t => (w / 2) * (1 - Math.min(1, t / gable) * (1 - ridge));
  // Front, right, back, left: u runs along the eave, t from the eave up to the ridge
  const sides = [
    (u, t) => [u * half(t), rise(u, t), (d / 2) * (1 - t)],
    (u, t) => [half(t), rise(u, t), ((-u * d) / 2) * (1 - t)],
    (u, t) => [-u * half(t), rise(u, t), (-d / 2) * (1 - t)],
    (u, t) => [-half(t), rise(u, t), ((u * d) / 2) * (1 - t)],
  ];
  // Rows of tiles run along the eave and up the slope, whichever side they are on
  const slope = [Math.hypot(d / 2, h), Math.hypot((w * (1 - ridge)) / 2, h)];
  const sheet = (hex, quads, surf) => {
    const pos = [];
    const lay = [];
    quads.forEach(([p, q, r, s, side = 0, t0 = 0, t1 = 0]) => {
      pos.push(...p, ...q, ...r, ...p, ...r, ...s);
      const u = v => v[side % 2 ? 2 : 0];
      const [lo, hi] = [t0, t1].map(t => t * slope[side % 2]);
      lay.push([u(p), lo], [u(q), lo], [u(r), hi], [u(p), lo], [u(r), hi], [u(s), hi]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    b.add(g, hex, x, y, z, { ao: 1, surf, lay: surf === 'tile' ? lay : null });
  };
  const us = Array.from({ length: COLS }, (_, i) => [(i / COLS) * 2 - 1, ((i + 1) / COLS) * 2 - 1]);
  for (let r = 0; r < ROWS; r++) {
    const [t0, t1] = [r / ROWS, (r + 1) / ROWS];
    const strip = at =>
      us.map(([a, c]) => {
        const quad = [at(a, t0), at(c, t0), at(c, t1), at(a, t1)];
        return [...quad, sides.indexOf(at), t0, t1];
      });
    const upright = t0 >= gable - 1e-6;
    sheet(tiles[r % 2], sides.filter((_, i) => !upright || i % 2 === 0).flatMap(strip), 'tile');
    if (upright) {
      sheet(plaster, sides.filter((_, i) => i % 2).flatMap(strip), 'plaster');
    }
  }
  const under = p => [p[0], p[1] - 0.16, p[2]];
  sheet(
    tiles[1],
    sides.flatMap(at => us.map(([a, c]) => [under(at(a, 0)), under(at(c, 0)), at(c, 0), at(a, 0)])),
  );
  b.box('#4a2a1e', w * 0.94, 0.1, d * 0.94, x, y - 0.1, z, { ao: 1 });
  // Mortar along the ridges, curling up where they end
  const top = (w * ridge) / 2;
  b.box(crest, top * 2 + 0.3, 0.24, 0.24, x, y + h - 0.06, z, { ao: 1 });
  const thick = Math.min(0.13, 0.05 + w * 0.011);
  [1, -1].forEach(s => {
    if (lift > 0) {
      taper(
        b,
        crest,
        [
          [x + s * top, y + h + 0.05, z],
          [x + s * (top + 0.3), y + h + 0.2, z],
          [x + s * (top + 0.32), y + h + 0.6, z],
          [x + s * (top + 0.08), y + h + 0.72, z],
        ],
        [thick * 1.3, thick * 1.2, thick, 0.03],
        { sides: 5, seg: 6 },
      );
    }
    if (gable < 1) {
      [1, -1].forEach(t =>
        b.tube(
          crest,
          [gable, (gable + 1) / 2, 1].map(k => {
            const [, py, pz] = sides[t > 0 ? 0 : 2](1, k);
            return [x + s * (top + 0.04), y + py + 0.06, z + pz];
          }),
          thick * 0.9,
          { seg: 4, sides: 5 },
        ),
      );
    }
    [1, -1].forEach(t => {
      const hip = [0, 0.35, 0.7, 1].map(k => {
        const [px, py, pz] = sides[0](1, k * Math.min(1, gable));
        return [x + s * px, y + py + 0.05, z + t * pz];
      });
      const [[cx, cy, cz]] = hip;
      const out = lift > 0 ? [[cx + s * 0.22, cy + 0.42, cz + t * 0.22]] : [];
      taper(
        b,
        crest,
        [...out, ...hip],
        out.length ? [0.03, thick, thick, thick, thick] : [thick, thick],
        {
          sides: 5,
          seg: 8,
        },
      );
    });
  });
};

/** A lotus in flower: three rings of petals, the inner ones closing over the yellow heart. */
export const lotus = (b, x, y, z, r) => {
  b.cyl('#6f9a4a', r * 0.07, r * 0.07, r * 1.7, x, y - r * 1.7, z, { seg: 5 });
  b.cyl('#ffd65c', r * 0.24, r * 0.12, r * 0.34, x, y, z, { seg: 8, ao: 1 });
  [
    [9, 0.62, 0.95, '#ffb3cd'],
    [8, 0.4, 0.6, '#ff9fc0'],
    [6, 0.24, 0.3, '#ffc8da'],
  ].forEach(([n, out, lean, hex], ring) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + ring * 0.5) / n) * Math.PI * 2;
      b.at(
        x + Math.sin(a) * r * out,
        y + r * (0.24 + ring * 0.12),
        z + Math.cos(a) * r * out,
        a,
        () =>
          b.ball(hex, r * 0.5, 0, 0, 0, {
            s: [0.5, 1, 0.16],
            rx: lean,
            seg: 6,
            rings: 5,
            ao: 0.82,
          }),
      );
    }
  });
};

/** A row of posts and rails: balconies, parapets, terraces. Runs from one point to the other. */
export const railing = (b, hex, [x0, z0], [x1, z1], y, h, n, o = {}) => {
  const { rail = 0.09, post = 0.08, cap = hex } = o;
  const long = Math.hypot(x1 - x0, z1 - z0);
  const ry = -Math.atan2(z1 - z0, x1 - x0);
  b.at((x0 + x1) / 2, y, (z0 + z1) / 2, ry, () => {
    b.box(cap, long + rail, rail, rail * 1.5, 0, h - rail, 0, { ao: 1 });
    b.box(hex, long, rail * 0.8, rail, 0, h * 0.18, 0, { ao: 1 });
    for (let i = 0; i <= n; i++) {
      b.box(hex, post, h - rail, post, (i / n - 0.5) * long, 0, 0, { ao: 1 });
    }
  });
};

/** A doorway with a round or, with `pointed`, an ogee head, dark inside. `y` is the sill, `z` the face of the wall. */
export const archway = (b, x, y, z, w, h, hex = '#3a2a24', trim = null, pointed = false) => {
  const shape = (width, height) => {
    const s = new THREE.Shape();
    const r = width / 2;
    s.moveTo(-r, 0);
    if (pointed) {
      const spring = height - width * 0.85;
      s.lineTo(-r, spring);
      s.quadraticCurveTo(-r, height - width * 0.22, 0, height);
      s.quadraticCurveTo(r, height - width * 0.22, r, spring);
    } else {
      s.lineTo(-r, height - r);
      s.absarc(0, height - r, r, Math.PI, 0, true);
    }
    s.lineTo(r, 0);
    return s;
  };
  if (trim) {
    b.extrude(trim, shape(w + 0.4, h + 0.2), 0.12, x, y, z, { ao: 1 });
  }
  b.extrude(hex, shape(w, h), 0.16, x, y, z + 0.02, { ao: 1 });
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
