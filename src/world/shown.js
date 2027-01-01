import * as THREE from 'three';
import { due, rest } from './pace';

const LOWEST = -1; // no shadow that shows falls further down than this

/**
 * Keeps the graphics card to what is on the screen. A thing counts when it is in the picture
 * itself or throws its shadow into it; everything else is left out until the camera turns to it.
 */
export const createShown = (camera, shared) => {
  const frustum = new THREE.Frustum();
  const view = new THREE.Matrix4();
  const box = new THREE.Box3();
  const ball = new THREE.Sphere();
  // The six sides of the picture as plain numbers: x, y, z, distance, and how much nearer to it
  // a shadow gets for every metre that it falls
  const sides = new Float64Array(30);
  const fixed = [];
  const moving = [];
  const crowds = [];
  let world = null;
  let patch = null; // while only a patch of the world shows, nothing beyond it matters

  const look = () => {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const sun = shared.sunDir.value;
    const [east, south] = [-sun.x / sun.y, -sun.z / sun.y];
    frustum.planes.forEach(({ normal: n, constant }, i) =>
      sides.set([n.x, n.y, n.z, constant, n.x * east - n.y + n.z * south], i * 5),
    );
  };

  /** Is any of a ball in the picture? With `fall`, a shadow falling that far counts as well. */
  const sees = (x, y, z, r, fall) => {
    for (let i = 0; i < 30; i += 5) {
      const gap = sides[i] * x + sides[i + 1] * y + sides[i + 2] * z + sides[i + 3];
      if (gap + Math.max(0, sides[i + 4] * fall) < -r) {
        return false;
      }
    }
    return true;
  };
  const seesBox = ({ min, max }, fall) => {
    for (let i = 0; i < 30; i += 5) {
      const gap =
        sides[i] * (sides[i] > 0 ? max.x : min.x) +
        sides[i + 1] * (sides[i + 1] > 0 ? max.y : min.y) +
        sides[i + 2] * (sides[i + 2] > 0 ? max.z : min.z) +
        sides[i + 3];
      if (gap + Math.max(0, sides[i + 4] * fall) < 0) {
        return false;
      }
    }
    return true;
  };
  const drop = top => Math.max(0, top - LOWEST);

  /** Copies of one model. Only those that count are handed over, packed together. */
  const crowd = mesh => {
    const { geometry, instanceMatrix: matrix, instanceColor: color, count, castShadow } = mesh;
    const all = matrix.array.slice();
    const colors = color && color.array.slice();
    const reach = new Float32Array(count);
    let now = new Int32Array(count);
    let next = new Int32Array(count);
    let last = -1;
    let seen = -1;
    let seenColor = -1;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const size =
      Math.hypot(Math.max(-min.x, max.x), Math.max(-min.y, max.y), Math.max(-min.z, max.z)) + 0.15; // and a little for the wind
    matrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    // From here on the mesh's own lists hold what is drawn, and these hold everybody
    mesh.setMatrixAt = (i, m) => m.toArray(all, i * 16);
    mesh.getMatrixAt = (i, m) => m.fromArray(all, i * 16);
    mesh.setColorAt = (i, c) => c.toArray(colors, i * 3);

    return () => {
      const moved = matrix.version !== seen;
      const painted = color && color.version !== seenColor;
      if (moved) {
        for (let i = 0; i < count; i++) {
          let long = 0;
          for (let k = i * 16; k < i * 16 + 12; k += 4) {
            long = Math.max(long, all[k] ** 2 + all[k + 1] ** 2 + all[k + 2] ** 2);
          }
          reach[i] = Math.sqrt(long) * size;
        }
      }
      let n = 0;
      let same = !moved && !painted;
      for (let i = 0; i < count; i++) {
        const r = reach[i];
        const x = all[i * 16 + 12];
        const y = all[i * 16 + 13];
        const z = all[i * 16 + 14];
        if (
          r > 0 &&
          (!patch || Math.hypot(x - patch.x, z - patch.z) < patch.r + r) &&
          sees(x, y, z, r, castShadow ? drop(y + r) : 0)
        ) {
          same = same && now[n] === i;
          next[n] = i;
          n += 1;
        }
      }
      // Something with no copies to draw still goes by while waiting, so that the card has it
      mesh.visible = n > 0 || !!patch;
      mesh.count = n;
      if (same && n === last) {
        return;
      }
      [now, next] = [next, now];
      last = n;
      for (let k = 0; k < n; k++) {
        const from = now[k] * 16;
        for (let j = 0; j < 16; j++) {
          matrix.array[k * 16 + j] = all[from + j];
        }
        if (colors) {
          color.array[k * 3] = colors[now[k] * 3];
          color.array[k * 3 + 1] = colors[now[k] * 3 + 1];
          color.array[k * 3 + 2] = colors[now[k] * 3 + 2];
        }
      }
      [matrix, color].forEach(list => {
        if (list && n) {
          list.clearUpdateRanges();
          list.addUpdateRange(0, n * list.itemSize);
          list.needsUpdate = true;
        }
      });
      seen = matrix.version;
      seenColor = color ? color.version : -1;
    };
  };

  return {
    sees,
    /** Learns what there is. Whatever is added to the scene later is simply always drawn. */
    async learn(scene) {
      world = scene;
      world.updateMatrixWorld();
      world.matrixWorldAutoUpdate = false; // `update` sees to it, before it looks
      const models = [];
      world.traverse(o => o.isMesh && models.push(o));
      for (const o of models) {
        if (due()) {
          await rest();
        }
        if (o.userData.crowd) {
          crowds.push(crowd(o));
        } else if (o.castShadow && !o.isInstancedMesh && o.frustumCulled) {
          if (o.userData.fixed) {
            o.geometry.computeBoundingBox();
            fixed.push([o, o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)]);
          } else {
            o.geometry.computeBoundingSphere();
            moving.push(o);
          }
        }
      }
    },
    /** With `around` ({ x, z, r }) only things near that spot are drawn. */
    update(around) {
      patch = around;
      world.updateMatrixWorld();
      look();
      crowds.forEach(pick => pick());
      fixed.forEach(([o, { min, max }]) => {
        box.min.copy(min);
        box.max.copy(max);
        o.castShadow = seesBox(box, drop(max.y));
        if (!patch) {
          o.visible = o.castShadow;
        }
      });
      moving.forEach(o => {
        ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
        const { center: c, radius } = ball;
        o.castShadow = sees(c.x, c.y, c.z, radius, drop(c.y + radius));
      });
    },
  };
};
