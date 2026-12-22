"use client";
// The marble: the only shiny thing in the world. It rolls without slipping along the night's one path.
// It begins as a falling star with a tail.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { V3 } from "./contract";
import type { Night } from "./night";
import { rgb } from "./palette";
import { CASTS, SHADOW_GLSL, shared } from "./toon";
import { RADIUS } from "./track";
import { world } from "./world";

export const CASTS_AND_SEEN = new THREE.Layers();
CASTS_AND_SEEN.enable(CASTS);

export const marbleMaterial = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { ...shared, uRed: { value: new THREE.Vector3(...rgb("#E5372A")) }, uDeep: { value: new THREE.Vector3(...rgb("#9A1A1B")) }, uFlat: { value: 0 } },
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
uniform float uFlat;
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
  color = vec4(mix(c, uRed, uFlat), 1.);
}`,
});

/** What a station may change about the marble. at is in the world. */
export interface Guided {
  at: V3;
  /** Its size, and how far it has turned from a shiny ball into a flat disc: 0 to 1. */
  radius: number;
  flat: number;
  /** Which way up it is, as a quaternion. */
  turn: [number, number, number, number];
  /** Does it throw a shadow? */
  casts: boolean;
}
/**
 * A station can take the marble by the hand while it is there: steer it at a fork, or let it grow into the
 * sun. Set guide[slug] when the scene mounts and delete it when it unmounts. It runs every frame, forwards
 * and backwards, so it must depend only on u and on what the visitor has pressed.
 */
export const guide: Record<string, ((marble: Guided, u: number) => void) | undefined> = {};

/** Length of the falling star's tail, in units. */
const TAIL = { wide: 9, tall: 6 };

export function Marble({ night }: { night: Night }) {
  const ball = useRef<THREE.Mesh>(null), tail = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.SphereGeometry(RADIUS, 64, 48), []);
  const [sliver, pale] = useMemo(() => [
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3).setUsage(THREE.DynamicDrawUsage)),
    new THREE.MeshBasicMaterial({ color: "#FFD9CF", side: THREE.DoubleSide }),
  ] as const, []);
  const v = useMemo(() => ({ here: new THREE.Vector3(), back: new THREE.Vector3(), side: new THREE.Vector3(), p: new THREE.Vector3() }), []);

  useFrame(({ camera }) => {
    const m = ball.current, t = tail.current, place = world.place;
    if (!m || !t || !place) return;
    const { segment, u } = place, at = night.marble(segment, u), { star } = segment, falling = star !== null && u < star[1];
    // High above the ground it is still a star, and throws no shadow.
    const now: Guided = { at, radius: RADIUS, flat: 0, turn: night.turn(segment, u, RADIUS), casts: !falling };
    guide[segment.station.slug]?.(now, u);
    m.position.set(...now.at);
    m.scale.setScalar(now.radius / RADIUS);
    m.quaternion.set(...now.turn);
    m.layers.mask = now.casts ? CASTS_AND_SEEN.mask : 1;
    marbleMaterial.uniforms.uFlat.value = now.flat;
    t.visible = falling;
    if (!falling) return;
    // The tail is one flat sliver along the way it came. It is gone when the marble lands.
    const from = night.marble(segment, 0), to = night.marble(segment, star[1]), left = 1 - (u / star[1]) ** 6;
    v.here.set(...at);
    v.back.set(from[0] - to[0], from[1] - to[1], from[2] - to[2]).normalize();
    v.side.crossVectors(v.back, camera.getWorldDirection(v.p)).normalize().multiplyScalar(RADIUS * 0.3);
    const p = sliver.attributes.position as THREE.BufferAttribute, put = (i: number, w: THREE.Vector3) => p.setXYZ(i, w.x, w.y, w.z);
    put(0, v.p.copy(v.here).add(v.side));
    put(1, v.p.copy(v.here).sub(v.side));
    put(2, v.p.copy(v.here).addScaledVector(v.back, TAIL[night.layout] * left));
    p.needsUpdate = true;
  }, 4);
  return <><mesh ref={ball} geometry={geometry} material={marbleMaterial} layers={CASTS_AND_SEEN} /><mesh ref={tail} geometry={sliver} material={pale} frustumCulled={false} visible={false} /></>;
}
