"use client";
// The marble: the only shiny thing in the world. It rolls without slipping along the night's one path.
// It begins as a falling star: a pale point with a trail that turns red on the way down.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { clamp, lerp, smooth } from "./math";
import type { Night } from "./night";
import { rgb } from "./palette";
import { skyUniforms } from "./Sky";
import { CASTS, SHADOW_GLSL, shared } from "./toon";
import { world } from "./world";

export const RADIUS = 0.62;
export const CASTS_AND_SEEN = new THREE.Layers();
CASTS_AND_SEEN.enable(CASTS);

export const marbleMaterial = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: {
    ...shared, uBands: skyUniforms.uBands, uRed: { value: new THREE.Vector3(...rgb("#E5372A")) }, uDeep: { value: new THREE.Vector3(...rgb("#8E1B1C")) },
    /** 0 a star, 1 the marble. */ uBorn: { value: 1 },
  },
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
uniform float uBorn;
${SHADOW_GLSL}
in vec3 vN, vView, vLocal;
in vec4 vS;
out vec4 color;
float edge(float v) { float w = fwidth(v) * .7 + 1e-5; return smoothstep(-w, w, v); }
void main() {
  vec3 n = normalize(vN), v = normalize(vView), r = reflect(-v, n);
  float lit = lightReach(vS);
  float shade = edge(dot(n, uLight) + .12) * lit;
  vec3 c = mix(uDeep, uRed, .35 + .65 * shade);
  // A thin ribbon in the glass, so you can see it roll.
  float ribbon = edge(.13 - abs(vLocal.y + .34 * sin(vLocal.x * 3.1 + vLocal.z * 1.7)));
  c = mix(c, uDeep, ribbon * .42);
  // The sky's bands bend round the rim, the way a polished ball shows a room.
  float rim = pow(1. - max(dot(n, v), 0.), 2.2);
  vec3 sky = uBands[int(clamp(floor((1. - max(r.y, 0.)) * 5.), 0., 4.))];
  c = mix(c, sky, edge(rim - .3) * .34);
  // Two hard highlights: the light, and its window.
  c = mix(c, vec3(1., .96, .92), edge(dot(r, uLight) - .955) * lit);
  c = mix(c, vec3(1., .8, .74), edge(dot(r, normalize(uLight + vec3(.55, -.3, .1))) - .987) * .7 * lit);
  color = vec4(mix(vec3(1., .95, .86), c, uBorn), 1.);
}`,
});

const trailMaterial = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `out float vT; in float along; void main() { vT = along; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
  // Three flat steps instead of a fade.
  fragmentShader: `in float vT; out vec4 color; void main() { float s = vT < .34 ? .95 : vT < .68 ? .6 : .28; color = vec4(1., .85, .81, s); }`,
});

export function Marble({ night }: { night: Night }) {
  const ball = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.SphereGeometry(RADIUS, 64, 48), []);
  const trail = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(27), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("along", new THREE.Float32BufferAttribute([0, 0, 0.34, 0.34, 0.34, 0.68, 0.68, 0.68, 1], 1));
    // A long thin wedge in three pieces, wide at the marble and closed at the far end.
    g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 5, 3, 6, 5, 5, 6, 8]);
    const m = new THREE.Mesh(g, trailMaterial);
    m.frustumCulled = false;
    m.renderOrder = 6;
    return m;
  }, []);
  const v = useMemo(() => ({ here: new THREE.Vector3(), back: new THREE.Vector3(), side: new THREE.Vector3(), p: new THREE.Vector3() }), []);

  useFrame(({ camera }) => {
    const m = ball.current, place = world.place;
    if (!m || !place) return;
    const { segment, u } = place, at = night.marble(segment, u);
    m.position.set(...at);
    m.quaternion.set(...night.turn(segment, u, RADIUS));
    const star = segment.star, f = star ? clamp((u - star[0]) / (star[1] - star[0] || 1)) : 1, falling = star !== null && u < star[1];
    marbleMaterial.uniforms.uBorn.value = falling ? smooth(0.12, 0.85, f) : 1;
    m.scale.setScalar(falling ? lerp(0.42, 1, smooth(0, 0.9, f)) : 1);
    trail.visible = falling;
    if (!falling) return;
    const from = night.marble(segment, 0), to = night.marble(segment, star[1]), r = RADIUS * m.scale.x;
    v.here.set(...at);
    v.back.set(from[0] - to[0], from[1] - to[1], from[2] - to[2]).normalize();
    v.side.subVectors(camera.position, v.here).cross(v.back).normalize();
    const length = lerp(3.2, 13, smooth(0, 0.75, f)), a = trail.geometry.attributes.position as THREE.BufferAttribute;
    const put = (i: number, along: number, side: number) => { v.p.copy(v.here).addScaledVector(v.back, r * 0.4 + along * length).addScaledVector(v.side, side * r * 0.62 * (1 - along)); a.setXYZ(i, v.p.x, v.p.y, v.p.z); };
    put(0, 0, -1); put(1, 0, 1); put(2, 0.34, -1); put(3, 0.34, 1); put(4, 0.34, 0); put(5, 0.68, -1); put(6, 0.68, 1); put(7, 0.68, 0); put(8, 1, 0);
    a.needsUpdate = true;
  }, 4);
  return <><mesh ref={ball} geometry={geometry} material={marbleMaterial} layers={CASTS_AND_SEEN} /><primitive object={trail} /></>;
}
