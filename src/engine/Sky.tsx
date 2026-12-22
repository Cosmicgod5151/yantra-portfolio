"use client";
// Five flat bands of sky, then flat ground. One triangle behind everything.
import { useMemo } from "react";
import * as THREE from "three";
import { shared } from "./toon";

/** Where each band ends, as a share of the sky. They get thinner towards the horizon, as a real dusk does. */
export const BANDS = [0.3, 0.65, 0.81, 0.92, 1];

export const skyUniforms = {
  uBands: { value: new Float32Array(15) },
  uHorizon: { value: 0.8 },
  uTones: shared.uTones,
  uEdges: { value: Float32Array.from(BANDS) },
};

export function Sky() {
  const [geometry, material] = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: skyUniforms, depthTest: false, depthWrite: false,
      vertexShader: `out float vY; void main() { vY = .5 - position.y * .5; gl_Position = vec4(position.xy, 1., 1.); }`,
      fragmentShader: /* glsl */ `
uniform vec3 uBands[5];
uniform float uHorizon;
uniform vec3 uTones[4];
uniform float uEdges[5];
in float vY;
out vec4 color;
void main() {
  float y = vY / max(uHorizon, .0001), px = fwidth(y);
  // One soft pixel between bands, so the edges are clean on every screen.
  vec3 c = uBands[0];
  for (int i = 0; i < 4; i++) c = mix(c, uBands[i + 1], smoothstep(-px, 0., y - uEdges[i]));
  color = vec4(mix(c, uTones[0], smoothstep(-px, 0., y - 1.)), 1.);
}`,
    });
    return [g, m] as const;
  }, []);
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={-1000} />;
}
