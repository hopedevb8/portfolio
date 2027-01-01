import * as THREE from 'three';

/**
 * How much of the world can be seen: everything within `z` of the point x, y (east, south),
 * with a bright rim `w` wide. It is a plain object so that every material shares this very one,
 * where a vector would be copied into each.
 */
export const reveal = { x: 0, y: 0, z: 0, w: 0.09 };
export const ALL = 1e5;

export const REVEAL_VERT = 'varying vec3 vSeen;';
export const REVEAL_FRAG = 'varying vec3 vSeen; uniform vec4 uReveal;';
/**
 * Goes after gl_FragColor is set, before it is converted for the screen. A material that may throw
 * points away keeps the card from skipping what is hidden behind others, so it is left out, with
 * `OPEN` defined, once everything shows.
 */
export const REVEAL_CUT = `
#ifndef OPEN
float seen = distance(vSeen.xz, uReveal.xy);
if (seen > uReveal.z) discard;
gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.6, 0.86, 0.08), step(uReveal.z - uReveal.w, seen));
#endif
`;

// Teaches three's own materials the same thing. The fog chunks are the ones that every
// visible material has and the shadow pass doesn't, so hidden things still cast their shadows.
export const teachReveal = () => {
  const chunk = THREE.ShaderChunk;
  if (!chunk.fog_vertex.includes('vSeen')) {
    chunk.fog_pars_vertex += `\n${REVEAL_VERT}\n`;
    chunk.fog_vertex +=
      '\nvSeen = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;\n';
    chunk.fog_pars_fragment += `\n${REVEAL_FRAG}\n`;
    chunk.opaque_fragment += REVEAL_CUT;
  }
  ['basic', 'lambert', 'standard', 'physical'].forEach(name => {
    THREE.ShaderLib[name].uniforms.uReveal = { value: reveal };
  });
};
