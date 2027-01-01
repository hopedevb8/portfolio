import * as THREE from 'three';

const VERT =
  'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

/**
 * What a camera and an eye would add: soft contact shadows in corners, a glow around lights,
 * a shallow focus that makes the town read as a model, and a gentle colour grade.
 */
export const createLens = renderer => {
  const HALF = { type: THREE.HalfFloatType, depthBuffer: false };
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const corner = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const glowA = new THREE.WebGLRenderTarget(4, 4, HALF);
  const glowB = new THREE.WebGLRenderTarget(4, 4, HALF);
  const pass = (uniforms, fragmentShader) =>
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: VERT,
      fragmentShader,
    });

  const corners = pass(
    {
      tDepth: { value: main.depthTexture },
      uInverse: { value: new THREE.Matrix4() },
      uScale: { value: new THREE.Vector2() },
    },
    `varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uInverse; uniform vec2 uScale;
vec3 at(vec2 uv){ vec4 p = uInverse * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
void main(){
  vec3 p = at(vUv);
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831;
  float sum = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.39996 + turn;
    float r = sqrt((float(i) + 0.5) / 12.0) * 1.25;
    vec3 v = at(vUv + vec2(cos(a), sin(a)) * r * uScale / -p.z) - p;
    sum += max(0.0, dot(v, n) - 0.04) / (dot(v, v) + 0.12);
  }
  sum *= 1.0 - smoothstep(70.0, 120.0, -p.z); // haze hides corners far away
  gl_FragColor = vec4(vec3(clamp(1.0 - sum / 12.0 * 1.25, 0.0, 1.0)), 1.0);
}`,
  );
  const bright = pass(
    { tScene: { value: main.texture } },
    `varying vec2 vUv; uniform sampler2D tScene;
void main(){ vec3 c = texture2D(tScene, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(min(c, 6.0) * smoothstep(1.0, 1.7, l), 1.0); }`,
  );
  const blur = pass(
    { tScene: { value: null }, uStep: { value: new THREE.Vector2() } },
    `varying vec2 vUv; uniform sampler2D tScene; uniform vec2 uStep;
void main(){ vec3 s = vec3(0.0); float w = 0.0; for (int i = -7; i <= 7; i++) { float k = exp(-float(i * i) / 18.0); s += texture2D(tScene, vUv + uStep * float(i)).rgb * k; w += k; } gl_FragColor = vec4(s / w, 1.0); }`,
  );
  const finish = pass(
    {
      tScene: { value: main.texture },
      tCorner: { value: corner.texture },
      tGlow: { value: glowA.texture },
      uTexel: { value: new THREE.Vector2() },
      uPixel: { value: new THREE.Vector2() },
      uTint: { value: new THREE.Color('#fff') },
    },
    `varying vec2 vUv; uniform sampler2D tScene, tCorner, tGlow; uniform vec2 uTexel, uPixel; uniform vec3 uTint;
void main(){
  float band = smoothstep(0.36, 0.72, abs(vUv.y - 0.46));
  float radius = band * 2.6;
  vec3 col = texture2D(tScene, vUv).rgb;
  if (radius > 0.4) {
    for (int i = 1; i < 16; i++) {
      float a = float(i) * 2.39996;
      col += texture2D(tScene, vUv + vec2(cos(a), sin(a)) * sqrt(float(i) / 16.0) * radius * uTexel).rgb;
    }
    col /= 16.0;
  } else {
    // Crisper edges, never brighter or darker than what is right beside them
    vec3 n = texture2D(tScene, vUv + vec2(0.0, uPixel.y)).rgb;
    vec3 s = texture2D(tScene, vUv - vec2(0.0, uPixel.y)).rgb;
    vec3 e = texture2D(tScene, vUv + vec2(uPixel.x, 0.0)).rgb;
    vec3 w = texture2D(tScene, vUv - vec2(uPixel.x, 0.0)).rgb;
    vec3 low = min(col, min(min(n, s), min(e, w)));
    vec3 high = max(col, max(max(n, s), max(e, w)));
    col = clamp(col + (col * 4.0 - n - s - e - w) * 0.22, low * 0.94, high * 1.06);
  }
  float ao = 0.0;
  for (int i = 0; i < 9; i++) {
    ao += texture2D(tCorner, vUv + (vec2(float(i % 3), float(i / 3)) - 1.0) * uTexel * 2.6).r;
  }
  ao /= 9.0;
  col *= mix(vec3(0.3, 0.2, 0.42), vec3(1.0), ao);
  col += texture2D(tGlow, vUv).rgb * 0.55;
  col *= uTint;
  // roll highlights off instead of clipping them
  col = mix(col, 0.72 + 0.28 * (1.0 - exp((0.72 - col) / 0.28)), step(0.72, col));
  float l = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(vec3(l), col, 1.1);
  col += vec3(0.012, 0.0, 0.03) * (1.0 - smoothstep(0.0, 0.3, l));
  vec2 c = vUv - 0.5;
  col *= 1.0 - dot(c, c) * 0.35;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <colorspace_fragment>
}`,
  );

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finish);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const flat = new THREE.Camera();
  const draw = (material, target) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(scene, flat);
  };

  return {
    tint: finish.uniforms.uTint.value,
    /** Where the town itself is drawn. What is drawn there needs its own version of each shader. */
    film: main,
    /** Has the graphics card get every pass ready ahead of time. */
    compile() {
      [
        [corners, corner],
        [bright, glowA],
        [blur, glowB],
        [finish, null],
      ].forEach(([material, target]) => {
        quad.material = material;
        renderer.setRenderTarget(target);
        renderer.compile(scene, flat);
      });
    },
    resize(width, height, ratio) {
      const w = Math.round(width * ratio);
      const h = Math.round(height * ratio);
      main.setSize(w, h);
      corner.setSize(w >> 1, h >> 1);
      glowA.setSize(w >> 2, h >> 2);
      glowB.setSize(w >> 2, h >> 2);
      finish.uniforms.uTexel.value.set(ratio / w, ratio / h);
      finish.uniforms.uPixel.value.set(1 / w, 1 / h);
    },
    render(world, view) {
      renderer.setRenderTarget(main);
      renderer.render(world, view);
      renderer.shadowMap.autoUpdate = false;
      corners.uniforms.uInverse.value.copy(view.projectionMatrixInverse);
      const e = view.projectionMatrix.elements;
      corners.uniforms.uScale.value.set(e[0] / 2, e[5] / 2);
      draw(corners, corner);
      draw(bright, glowA);
      blur.uniforms.tScene.value = glowA.texture;
      blur.uniforms.uStep.value.set(1.5 / glowA.width, 0);
      draw(blur, glowB);
      blur.uniforms.tScene.value = glowB.texture;
      blur.uniforms.uStep.value.set(0, 1.5 / glowA.height);
      draw(blur, glowA);
      draw(finish, null);
      renderer.shadowMap.autoUpdate = true;
    },
    dispose() {
      main.depthTexture.dispose();
      [main, corner, glowA, glowB, corners, bright, blur, finish].forEach(item => item.dispose());
    },
  };
};
