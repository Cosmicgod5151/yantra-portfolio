"use client";
// The marble: the only shiny thing in the world. It rolls without slipping along the night's one path.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { Night } from "./night";
import { rgb } from "./palette";
import { skyUniforms } from "./Sky";
import { CASTS, SHADOW_GLSL, shared } from "./toon";
import { world } from "./world";

export const RADIUS = 1;

export const marbleMaterial = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { ...shared, uBands: skyUniforms.uBands, uRed: { value: new THREE.Vector3(...rgb("#E5372A")) }, uDeep: { value: new THREE.Vector3(...rgb("#A81F22")) } },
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
uniform vec3 uBands[5];
uniform vec3 uRed, uDeep, uLight;
${SHADOW_GLSL}
in vec3 vN, vView, vLocal;
in vec4 vS;
out vec4 color;
float edge(float v) { float w = fwidth(v) * .7 + 1e-5; return smoothstep(-w, w, v); }
void main() {
  vec3 n = normalize(vN), v = normalize(vView), r = reflect(-v, n);
  float lit = lightReach(vS);
  // The world's light is behind it, so the marble is lit from our side of the sky. That is what keeps it red.
  vec3 key = normalize(vec3(uLight.x * 1.6 + .25, .78, .72));
  vec3 c = mix(uDeep, uRed, edge(dot(n, key) + .34));
  // A thin ribbon in the glass, so you can see it roll.
  float ribbon = edge(.12 - abs(vLocal.y + .34 * sin(vLocal.x * 3.1 + vLocal.z * 1.7)));
  c = mix(c, uDeep, ribbon * .34);
  // The sky's bands bend round the rim, the way a polished ball shows a room.
  float rim = pow(1. - max(dot(n, v), 0.), 2.4);
  vec3 sky = uBands[int(clamp(floor((1. - max(r.y, 0.)) * 5.), 0., 4.))];
  c = mix(c, sky, edge(rim - .42) * .3 * lit);
  // Two hard highlights: the light, and its window.
  c = mix(c, vec3(1., .95, .9), edge(dot(r, key) - .93));
  c = mix(c, vec3(1., .78, .7), edge(dot(r, normalize(key + vec3(.7, -.5, .1))) - .985) * .8);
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
    // While it is still a star it throws no shadow. It starts to when it first touches stone.
    m.layers = place.segment.index === 0 && place.u < (place.segment.notes[0]?.at ?? 0) ? SEEN_ONLY : CASTS_AND_SEEN;
  }, 4);
  return <mesh ref={ref} geometry={geometry} material={marbleMaterial} layers={CASTS_AND_SEEN} />;
}

const SEEN_ONLY = new THREE.Layers();
export const CASTS_AND_SEEN = new THREE.Layers();
CASTS_AND_SEEN.enable(CASTS);
