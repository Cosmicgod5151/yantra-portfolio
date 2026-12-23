"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Layout, StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { guide } from "@/engine/Marble";
import { rgb } from "@/engine/palette";
import { papers } from "@/engine/papers";
import { useSignal } from "@/engine/signal";
import { CASTS, SHADOW_GLSL, lamp, shared } from "@/engine/toon";
import { RADIUS } from "@/engine/track";
import { world } from "@/engine/world";
import { forkAt, guideMarble, holdLight, swing } from "./fork";
import { heaps, slope } from "./heaps.mjs";
import { FLOOR, FORK, JOURNEY, WAY, YAW } from "./plan";

export default function Scene({ layout }: StationProps) {
  const fork = FORK[layout], stone = useRef<THREE.Group>(null), out = fork.inner + fork.thick;
  useEffect(() => {
    const seg = world.night!.segments.find((s) => s.station.slug === "contact")!;
    guide.contact = guideMarble(layout, seg.at);
    lamp.hold = holdLight(layout);
    return () => { delete guide.contact; lamp.hold = null; };
  }, [layout]);
  useFrame(swing, 3);
  useFrame(() => {
    const place = world.place, g = stone.current;
    if (!g || place?.segment.station.slug !== "contact") return;
    const { tip } = forkAt(layout, place.u);
    g.position.set(out * tip, out, 0);
    g.rotation.z = -tip;
  }, 5);
  const turn = (YAW * Math.PI) / 180;
  return (
    <>
      <Terrace from={-72} to={330} y={FLOOR} front={147} back={-73} />
      <Building make={(m) => m.aqueduct({ points: WAY, radius: RADIUS, ground: FLOOR, paint: "sandstone", span: 8, thick: 2.4 })} />
      <group position={fork.at} rotation-y={turn}>
        <group ref={stone}><Building make={(m) => m.arc({ at: [0, 0, 0], inner: fork.inner, outer: out, from: 270 - fork.half, to: 270 + fork.half, depth: fork.depth, paint: "sandstone" })} /></group>
      </group>
      <Building make={(m) => {
        const [x, y, z] = fork.at, high = y - FLOOR;
        m.drum({ at: [x, FLOOR, z], radius: 13, height: high * 0.4, paint: "bone" });
        m.drum({ at: [x, FLOOR + high * 0.4, z], radius: 10.5, height: high * 0.6, paint: "bone" });
      }} />
      <Heaps layout={layout} />
    </>
  );
}

const TONES = [["#6A63F0", "#2B22C9", "#1D1791"], ["#5F86F2", "#1D3FBF", "#17308F"], ["#F58AAC", "#E24B7C", "#B93A67"], ["#FBC05A", "#EE9A12", "#C87C10"], ["#4DB495", "#157A60", "#0F5C4A"]];
function Heaps({ layout }: { layout: Layout }) {
  const all = useSignal(papers), refs = useRef<(THREE.Mesh | null)[]>([]);
  const list = useMemo(() => {
    if (!all) return [];
    const n = [0, 0, 0, 0, 0];
    for (const f of all.family) n[f]++;
    return heaps(n, layout).map((h, i) => ({ ...h, geometry: cone(h.r, h.h), material: pigment(TONES[i]) }));
  }, [all, layout]);
  useFrame(() => {
    const u = world.place?.u ?? 0, { free } = JOURNEY[layout].marks, k = Math.min(1, Math.max(0, (u - free) / (0.9 - free)));
    refs.current.forEach((m) => { if (m) { const s = Math.cbrt(Math.max(0, (k - 0.45) / 0.55)); m.visible = s > 0; m.scale.setScalar(Math.max(1e-3, s)); } });
  }, 5);
  const layers = useMemo(() => { const l = new THREE.Layers(); l.enable(CASTS); return l; }, []);
  return list.map((h, i) => <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={[h.x, FLOOR, h.z]} geometry={h.geometry} material={h.material} layers={layers} />);
}
function cone(r: number, h: number) {
  const line = Array.from({ length: 41 }, (_, i) => { const q = (i / 40) * 1.06; return new THREE.Vector2(q * r, i === 40 ? 0 : slope(q) * h); });
  return new THREE.LatheGeometry(line.reverse(), 96);
}
function pigment([light, front, dark]: string[]) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
    uniforms: { ...shared, uLit: { value: new THREE.Vector3(...rgb(light)) }, uFront: { value: new THREE.Vector3(...rgb(front)) }, uDark: { value: new THREE.Vector3(...rgb(dark)) } },
    vertexShader: `uniform mat4 uShadowMatrix; uniform float uShadowBias; out vec3 vP, vN; out vec4 vS;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = position; vN = normalize(normal); vS = uShadowMatrix * vec4(w.xyz + normalize(vec3(position.x, 4., position.z)) * uShadowBias, 1.); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uLit, uFront, uDark, uShadowTo, uLight; uniform float uShadowAmount;
${SHADOW_GLSL}
in vec3 vP, vN; in vec4 vS; out vec4 color;
float edge(float v) { float w = fwidth(v) * .7 + 1e-5; return smoothstep(-w, w, v); }
void main() {
  vec2 n = normalize(vP.xz + 1e-5);
  // Two clean halves, lit on the side the light comes from, whatever the angle.
  float side = mix(-1., 1., smoothstep(-.2, .2, uLight.x));
  vec3 c = mix(uFront, uLit, edge(n.x * side * cos(.62) - n.y * sin(.62)));
  float facing = smoothstep(.0, .12, dot(normalize(vN), uLight));
  c = mix(c, uShadowTo, uShadowAmount * facing * (1. - lightReach(vS)));
  color = vec4(c, 1.);
}`,
  });
}
