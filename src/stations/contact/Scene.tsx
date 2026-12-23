"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Layout, StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { guide } from "@/engine/Marble";
import { clamp, smooth } from "@/engine/math";
import type { Mason } from "@/engine/mason";
import { rgb } from "@/engine/palette";
import { papers } from "@/engine/papers";
import { useSignal } from "@/engine/signal";
import { CASTS, SHADOW_GLSL, lamp, shared } from "@/engine/toon";
import { RADIUS } from "@/engine/track";
import { world } from "@/engine/world";
import { forkAt, guideMarble, holdLight, swing } from "./fork";
import { heaps, slope } from "./heaps.mjs";
import { FLOOR, FORK, type Fork, JOURNEY, WAY, YAW } from "./plan";

/** The crescent throws the shadow of its front alone, as the letters do: a clean curve on the ground. */
const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);

export default function Scene({ layout }: StationProps) {
  const fork = FORK[layout], stone = useRef<THREE.Group>(null), out = fork.inner + fork.thick;
  useEffect(() => {
    const seg = world.night!.segments.find((s) => s.station.slug === "contact")!;
    guide.contact = guideMarble(layout, seg.at);
    lamp.contact = holdLight(layout);
    return () => { delete guide.contact; delete lamp.contact; };
  }, [layout]);
  useFrame(swing, 3);
  useFrame(() => {
    const place = world.place, g = stone.current;
    if (!g || place?.segment.station.slug !== "contact") return;
    const { shown, sunk } = forkAt(layout, place.u);
    g.position.set(out * shown, out + sunk, 0);
    g.rotation.z = -shown;
  }, 5);
  const turn = (YAW * Math.PI) / 180;
  return (
    <>
      <Terrace from={-72} to={330} y={FLOOR} front={280} back={-73} />
      <Building make={(m) => m.aqueduct({ points: WAY, radius: RADIUS, ground: FLOOR, paint: "sandstone", span: 8, thick: 2.4 })} />
      <group position={fork.at} rotation-y={turn}>
        <group ref={stone}>
          <Building make={(m) => crescent(m, fork)} layers={SEEN} />
          <Building make={(m) => crescent(m, fork, true)} layers={THROWS} />
        </group>
        <Building position={[0, FLOOR - fork.at[1], 0]} make={(m) => dais(m, fork.at[1] - FLOOR)} />
      </group>
      <Heaps layout={layout} />
    </>
  );
}

/** The last instrument: a crescent of stone with 24 marks, that can rock. Its zero is the middle of its circle. */
function crescent(m: Mason, { inner, thick, depth, half }: Fork, plain = false) {
  const out = inner + thick;
  if (plain) { m.arc({ at: [0, 0, depth / 2 - 0.02], inner, outer: out, from: 270 - half, to: 270 + half, depth: 0.04, paint: "sandstone" }); return; }
  m.arc({ at: [0, 0, 0], inner, outer: out, from: 270 - half, to: 270 + half, depth, paint: "sandstone" });
  for (let i = 1; i < 24; i++) {
    const a = ((270 - half + (2 * half * i) / 24) * Math.PI) / 180, long = i % 6 ? 0.7 : 1.5, at = out - 0.32 - long / 2;
    m.add(new THREE.PlaneGeometry(long, i % 6 ? 0.15 : 0.24).rotateZ(a).translate(Math.cos(a) * at, Math.sin(a) * at, depth / 2 + 0.03), "line");
  }
}
/** What it stands on: a round stepped dais with a ring of tiny doors, and a stair on the side that faces us. */
function dais(m: Mason, high: number) {
  const r = 11, low = 0.95, step = 2.2;
  m.drum({ at: [0, 0, 0], radius: r + step * 2, height: low, paint: "bone", sides: 96 });
  m.drum({ at: [0, low, 0], radius: r + step, height: low, paint: "bone", sides: 96 });
  m.drum({ at: [0, low * 2, 0], radius: r, height: high - low * 2, paint: "bone", sides: 96 });
  for (let i = -6; i <= 6; i++) if (i) { const a = i * 13; m.door({ at: [Math.sin((a * Math.PI) / 180) * (r + 0.02), low * 2, Math.cos((a * Math.PI) / 180) * (r + 0.02)], size: [0.85, 1.7], turn: a }); }
  const n = 12, tread = 0.42;
  for (let i = 0; i < n; i++) m.box({ at: [0, 0, r - 0.6 + tread * (n - i) - tread / 2], size: [2.6, (high * (i + 1)) / n, tread], paint: "bone" });
}

/** Light and shade of the five pigments. A shade beside the grains' own colours, so every grain shows on its heap. */
const TONES = [["#6A63F0", "#2119A8"], ["#5F86F2", "#1733A3"], ["#F58AAC", "#CD3B6C"], ["#FBC05A", "#DB880A"], ["#4DB495", "#0F6650"]];
function Heaps({ layout }: { layout: Layout }) {
  const all = useSignal(papers), refs = useRef<(THREE.Mesh | null)[]>([]);
  const list = useMemo(() => {
    if (!all) return [];
    const n = [0, 0, 0, 0, 0];
    for (const f of all.family) n[f]++;
    return heaps(n, layout).map((h, i) => ({ ...h, geometry: cone(h.r, h.h), material: pigment(TONES[i]) }));
  }, [all, layout]);
  useFrame(() => {
    const u = world.place?.u ?? 0, { free, up } = JOURNEY[layout].marks, k = clamp((u - free) / (up + 0.02 - free));
    refs.current.forEach((m) => { if (m) { const s = Math.cbrt(smooth(0.6, 0.94, k)); m.visible = s > 0; m.scale.setScalar(Math.max(1e-3, s)); } });
  }, 5);
  const layers = useMemo(() => { const l = new THREE.Layers(); l.enable(CASTS); return l; }, []);
  return list.map((h, i) => <mesh key={i} ref={(m) => { refs.current[i] = m; }} position={[h.x, FLOOR, h.z]} geometry={h.geometry} material={h.material} layers={layers} />);
}
function cone(r: number, h: number) {
  const line = Array.from({ length: 41 }, (_, i) => { const q = (i / 40) * 1.06; return new THREE.Vector2(q * r, i === 40 ? 0 : slope(q) * h); });
  return new THREE.LatheGeometry(line.reverse(), 96);
}
function pigment([light, front]: string[]) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
    uniforms: { ...shared, uLit: { value: new THREE.Vector3(...rgb(light)) }, uFront: { value: new THREE.Vector3(...rgb(front)) } },
    vertexShader: `uniform mat4 uShadowMatrix; uniform float uShadowBias; out vec3 vP, vN; out vec4 vS;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = position; vN = normalize(normal); vS = uShadowMatrix * vec4(w.xyz + normalize(vec3(position.x, 4., position.z)) * uShadowBias, 1.); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uLit, uFront, uShadowTo, uLight; uniform float uShadowAmount;
${SHADOW_GLSL}
in vec3 vP, vN; in vec4 vS; out vec4 color;
float edge(float v) { float w = fwidth(v) * .7 + 1e-5; return smoothstep(-w, w, v); }
void main() {
  vec2 n = normalize(vP.xz + 1e-5);
  // Two clean halves, lit on the side the light comes from, whatever the angle.
  float side = mix(-1., 1., smoothstep(-.2, .2, uLight.x));
  vec3 c = mix(uFront, uLit, edge(n.x * side * cos(.62) - n.y * sin(.62)));
  float facing = smoothstep(.0, .12, dot(normalize(vec3(n.x, 1.16, n.y)), uLight));
  c = mix(c, uShadowTo, uShadowAmount * facing * (1. - lightReach(vS)));
  color = vec4(c, 1.);
}`,
  });
}
