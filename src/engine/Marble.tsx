"use client";
// The marble: the only shiny thing in the world. It rolls without slipping along the night's one path.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Night } from "./night";
import { rgb } from "./palette";
import { CASTS, SHADOW_GLSL, shared } from "./toon";
import { RADIUS } from "./track";
import { world } from "./world";

export const marbleMaterial = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { ...shared, uRed: { value: new THREE.Vector3(...rgb("#E5372A")) }, uDeep: { value: new THREE.Vector3(...rgb("#9A1A1B")) } },
  vertexShader: /* glsl */ `
uniform mat4 uShadowMatrix;
uniform float uShadowBias;
out vec3 vN, vView, vLocal;
out vec4 vS;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.);
  vLocal = normalize(position);
  vN = normalize(mat3(modelMatrix) * normal);
  vView = cameraPosition - w.xyz;
  vS = uShadowMatrix * vec4(w.xyz + vN * uShadowBias * 2., 1.);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  fragmentShader: /* glsl */ `
uniform vec3 uRed, uDeep, uLight;
${SHADOW_GLSL}
in vec3 vN, vView, vLocal;
in vec4 vS;
out vec4 color;
float edge(float v) { float w = fwidth(v) * .7 + 1e-5; return smoothstep(-w, w, v); }
void main() {
  // Painted the way a poster paints a ball: placed by eye on its disc, on the side the light comes from.
  vec3 n = normalize(vN), v = normalize(vView);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float side = mix(-1., 1., smoothstep(-.2, .2, dot(uLight, right)));
  vec2 d = vec2(dot(n, right) * side, dot(n, up));
  float lit = lightReach(vS);
  vec3 c = mix(uRed, uDeep, edge(length(d - vec2(.2, .24)) - .98) * .62);
  // A thin ribbon in the glass, so you can see it roll.
  float ribbon = edge(.085 - abs(vLocal.y + .34 * sin(vLocal.x * 3.1 + vLocal.z * 1.7)));
  c = mix(c, uDeep, ribbon * .24);
  c = mix(c, uDeep, (1. - lit) * .3);
  // Two hard highlights: the light, and its window.
  c = mix(c, vec3(1., .93, .89), edge(.21 - length((d - vec2(.36, .42)) * vec2(1., 1.18))));
  c = mix(c, vec3(1., .75, .68), edge(.075 - length(d - vec2(.63, .1))));
  color = vec4(c, 1.);
}`,
});

export function Marble({ night }: { night: Night }) {
  const ref = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.SphereGeometry(RADIUS, 64, 48), []);
  useFrame(() => {
    const m = ref.current, place = world.place;
    if (!m || !place) return;
    m.position.set(...night.marble(place.segment, place.u));
    m.layers.mask = world.star ? 1 : CASTS_AND_SEEN.mask;
  }, 4);
  return <mesh ref={ref} geometry={geometry} material={marbleMaterial} layers={CASTS_AND_SEEN} />;
}

export const CASTS_AND_SEEN = new THREE.Layers();
CASTS_AND_SEEN.enable(CASTS);
