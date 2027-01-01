import * as THREE from 'three';
import { due, rest } from './pace';

const ATLAS_W = 4096;
const PX = 84; // atlas pixels per world unit

export const DISPLAY = '"Bungee", sans-serif';
export const TEXT = '"Be Vietnam Pro", sans-serif';

const fit = (ctx, text, family, weight, size, maxWidth) => {
  // Start just above the size that fits rather than trying every one on the way down
  ctx.font = `${weight} ${size}px ${family}`;
  const wide = ctx.measureText(text).width;
  let s = size - Math.max(0, Math.floor(size - (size * maxWidth) / wide) - 2);
  do {
    ctx.font = `${weight} ${s}px ${family}`;
    s -= 1;
  } while (ctx.measureText(text).width > maxWidth && s > 8);
};

/** Breaks a long name at the space nearest its middle. */
const halves = text => {
  const spaces = [...text].map((c, i) => (c === ' ' ? i : -1)).filter(i => i > 0);
  if (!spaces.length) {
    return null;
  }
  const at = spaces.reduce((a, b) =>
    Math.abs(b - text.length / 2) < Math.abs(a - text.length / 2) ? b : a,
  );
  return [text.slice(0, at), text.slice(at + 1)];
};

/** All lettering in the world lives on one texture, drawn once the fonts are in. */
export class SignAtlas {
  /** `sharp` is how many times the usual detail the lettering gets. */
  constructor(sharp = 1) {
    this.sharp = sharp;
    this.items = [];
  }

  /** Adds a sign centred at `position`, facing +z before `ry`. Returns nothing: it is baked in `build`. */
  add(sign) {
    this.items.push(sign);
  }

  async build(shared) {
    const letters = this.items.map(i => `${i.text || ''}${i.sub || ''}`).join('');
    if (document.fonts) {
      await Promise.race([
        Promise.all([
          document.fonts.load(`40px ${DISPLAY}`, letters),
          document.fonts.load(`600 40px ${TEXT}`, letters),
          document.fonts.load(`700 40px ${TEXT}`, '0123456789'),
        ]).catch(() => {}),
        new Promise(resolve => setTimeout(resolve, 2500)),
      ]);
    }

    let x = 0;
    let y = 0;
    let shelf = 0;
    [...this.items]
      .sort((a, b) => b.h * (b.res || 1) - a.h * (a.res || 1))
      .forEach(item => {
        const px = PX * (item.res || 1) * this.sharp;
        item.pw = Math.ceil(item.w * px);
        item.ph = Math.ceil(item.h * px);
        if (x + item.pw + 4 > ATLAS_W) {
          x = 0;
          y += shelf + 4;
          shelf = 0;
        }
        item.px = x;
        item.py = y;
        x += item.pw + 4;
        shelf = Math.max(shelf, item.ph);
      });
    const height = Math.min(4096, THREE.MathUtils.ceilPowerOfTwo(y + shelf));
    const canvas = document.createElement('canvas');
    canvas.width = ATLAS_W;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    for (const item of this.items) {
      this.paint(ctx, item);
      if (due()) {
        await rest();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    const material = new THREE.MeshLambertMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: 0xffffff,
      alphaTest: 0.5,
      alphaToCoverage: true,
    });
    material.onBeforeCompile = shader => {
      shader.uniforms.uNight = shared.night;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNight;\n#undef OPAQUE')
        // Letters cut out of nothing keep a soft edge
        .replace(
          '#include <alphatest_fragment>',
          'diffuseColor.a = clamp((diffuseColor.a - 0.5) / max(fwidth(diffuseColor.a), 0.001) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.02) discard;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          'totalEmissiveRadiance = diffuseColor.rgb * uNight * 0.75;',
        );
    };
    this.material = material;

    // Signs bound to something that moves get their own mesh; the rest are merged
    const fixed = [];
    this.items.forEach(item => {
      const g = new THREE.PlaneGeometry(item.w, item.h);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(
          i,
          (item.px + uv.getX(i) * item.pw) / ATLAS_W,
          1 - (item.py + (1 - uv.getY(i)) * item.ph) / height,
        );
      }
      const matrix = new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(item.rx || 0, item.ry || 0, 0, 'YXZ'),
      );
      matrix.setPosition(...item.position);
      g.applyMatrix4(matrix);
      if (item.parent) {
        const mesh = new THREE.Mesh(g, material);
        mesh.receiveShadow = true;
        item.parent.add(mesh);
      } else {
        fixed.push(g);
      }
    });
    return fixed;
  }

  paint(ctx, item) {
    const { px, py, pw, ph, text, sub, bg, fg, border, shape } = item;
    ctx.save();
    ctx.translate(px, py);
    ctx.beginPath();
    if (shape === 'round') {
      ctx.moveTo(0, ph);
      ctx.lineTo(0, pw / 2);
      ctx.arc(pw / 2, pw / 2, pw / 2, Math.PI, 0);
      ctx.lineTo(pw, ph);
    } else {
      ctx.rect(0, 0, pw, ph);
    }
    ctx.clip();
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, pw, ph);
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = ph * 0.05;
      ctx.strokeRect(ph * 0.07, ph * 0.07, pw - ph * 0.14, ph - ph * 0.14);
    }
    // A house number: a small blue plate at the left end of the board
    const plate = item.number ? ph * 0.98 : 0;
    if (plate) {
      const [side, gap] = [ph * 0.6, ph * 0.2];
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(gap, gap, side * 1.12, side);
      ctx.fillStyle = '#17509e';
      ctx.fillRect(gap + ph * 0.035, gap + ph * 0.035, side * 1.12 - ph * 0.07, side - ph * 0.07);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      fit(ctx, item.number, TEXT, 700, side * 0.68, side * 0.9);
      const digits = ctx.measureText('0').actualBoundingBoxAscent;
      ctx.fillText(item.number, gap + side * 0.56, gap + (side + digits) / 2);
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    if (item.draw) {
      item.draw(ctx, pw, ph, fit);
    } else {
      const pad = plate ? pw - plate - ph * 0.3 : pw * 0.9;
      const middle = plate ? plate + pad / 2 : pw / 2;
      // Accents need room between the letters and a painted frame
      const accents = sub && border && text !== text.normalize('NFD');
      const big = ph * (accents ? 0.35 : sub ? 0.44 : 0.52);
      fit(ctx, text, DISPLAY, 400, big, pad);
      // Measured on a plain capital, so Vietnamese accents don't push the line down
      const m = ctx.measureText('H');
      const capH = m.actualBoundingBoxAscent;
      const base = accents
        ? ph * 0.61
        : sub
        ? ph * 0.2 + big * 0.36 + capH / 2 + ph * 0.02
        : (ph + capH) / 2;
      const lines = plate && text.length > 19 ? halves(text) : null;
      if (lines) {
        const longest = lines[0].length > lines[1].length ? lines[0] : lines[1];
        fit(ctx, longest, DISPLAY, 400, ph * 0.36, pad);
        const cap = ctx.measureText('H').actualBoundingBoxAscent;
        ctx.fillText(lines[0], middle, ph * 0.46);
        ctx.fillText(lines[1], middle, ph * 0.46 + cap + ph * 0.13);
      } else {
        ctx.fillText(text, middle, base);
      }
      if (sub) {
        ctx.fillStyle = item.subFg || fg;
        fit(ctx, sub, TEXT, 600, ph * (accents ? 0.17 : 0.2), pad);
        ctx.fillText(sub, pw / 2, ph * (accents ? 0.85 : 0.83));
      }
    }
    ctx.restore();
  }
}
