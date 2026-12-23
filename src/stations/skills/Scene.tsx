"use client";
// The astrolabe at sunrise: three rings the visitor can turn, arms that swing out to the projects that used a
// skill, and in front of it the year scale, read by the shadow of the pointer.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Layout, StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import { CASTS_AND_SEEN } from "@/engine/Marble";
import { clamp, lerp, smooth } from "@/engine/math";
import { rgb } from "@/engine/palette";
import { Pieces } from "@/engine/Pieces";
import { useSignal } from "@/engine/signal";
import { CASTS, SHADOW_GLSL, shared } from "@/engine/toon";
import { world } from "@/engine/world";
import { COURSES, YEARS } from "./courses";
import { letGo, nearest, reading, shine } from "./light";
import { ARM, ARMS, DROP, EDGE, JOURNEY, RIM, RINGS, SCALE, SIGHT, SIGN, TABLET, onScale, signAt, slope } from "./plan";
import { MOST, SKILLS } from "./rings";
import { arm, cradle, gate, gutter, needle, pointer, rim, ring, scale, sign, wayIn } from "./stones";
import { hand, held, live, passing, picks, step } from "./turning";
import { YAW } from "./view.mjs";
import station from "./station";

const { marks } = JOURNEY, yaw = (YAW * Math.PI) / 180, arms = Math.min(MOST, ARMS.wide.length);
/** The pointer is seen as it is, but throws only a needle. */
const SEEN = new THREE.Layers(), THROWS = new THREE.Layers();
THROWS.set(CASTS);

/** How far along this station the marble is: 0 before it, 1 after it. */
function along() {
  const place = world.place;
  if (!place) return 0;
  return place.segment.station.slug === station.slug ? place.u : place.segment.station.order < station.order ? 0 : 1;
}
/** The marble runs between the rim and the rings, and turns them as it goes: full turns, so they end where they were. */
const carried = (u: number) => Math.PI * 2 * (1 - smooth(marks.lands, marks.rests, u) ** 0.6);

export default function Scene({ layout }: StationProps) {
  const apron = useRef<THREE.Group>(null), stone = useRef<THREE.Group>(null), eye = useRef<THREE.Group>(null), turns = useRef<(THREE.Group | null)[]>([]), hinges = useRef<(THREE.Group | null)[]>([]);
  const inHand = useSignal(hand, 0), tall = layout === "tall", front = tall ? 280 : 90, angles = ARMS[layout];
  useEffect(() => { shine(); return letGo; }, []);
  useFrame(() => {
    shine();
    const skill = SKILLS[hand.value].skills[picks[hand.value].value], u = along();
    step(Array.from({ length: arms }, (_, i) => u > marks.rests - 0.045 && u < marks.asked + 0.004 && i < skill.used.length));
  }, 0);
  useFrame(() => {
    const u = along(), spin = carried(u);
    // The ground goes on under the picture of the year scale, and makes way for the next station as the marble leaves.
    if (apron.current) apron.current.scale.x = Math.max(1e-3, 1 - smooth(0.92, 0.995, u));
    if (stone.current) stone.current.position.y = -DROP * smooth(marks.gate, marks.down, u);
    turns.current.forEach((g, i) => { if (g) { g.rotation.z = live.angle[i] - spin * [0.5, -1, 1][i] * (i === 0 ? 2 : 1); g.position.z = 0.9 * live.out[i]; } });
    if (eye.current) eye.current.position.y = RINGS.reduce((y, r, i) => y + ((r.inner + r.outer) / 2) * live.out[i], 0) / Math.max(1e-3, live.out[0] + live.out[1] + live.out[2]);
    hinges.current.forEach((g, i) => { if (g) { const side = Math.cos(angles[i] * (Math.PI / 180)) > 0 ? 1 : -1; g.rotation.z = (angles[i] - 90) * (Math.PI / 180) + side * (1 - (live.arms[i] ?? 0)) * (Math.PI / 2); } });
    if (world.place?.segment.station.slug === station.slug) passing.set(nearest(reading(u).at));
  }, 5);
  return (
    <>
      <Terrace from={-46} to={EDGE} y={0} front={front} />
      <group ref={apron} position-x={EDGE - 0.1}><Terrace from={0} to={tall ? 110 : 36} y={0} front={front} /></group>
      <Building make={wayIn} />
      <group rotation-y={yaw}>
        <Building make={cradle} />
        <group position-y={RIM.y}>
          <Building make={rim} />
          <group ref={stone}><Building make={gate} /></group>
          {SKILLS.map((r, i) => <group key={r.name} ref={(g) => { turns.current[i] = g; }}><Building deps={[inHand === i]} make={(m) => ring(m, i, r, inHand === i)} /></group>)}
          {Array.from({ length: arms }, (_, i) => <group key={i} position={[Math.cos(angles[i] * (Math.PI / 180)) * ARM.at, Math.sin(angles[i] * (Math.PI / 180)) * ARM.at, -1.75]} ref={(g) => { hinges.current[i] = g; }}><Building make={arm} /></group>)}
          <Building make={pointer} layers={SEEN} />
          <Building make={needle} layers={THROWS} />
          <group ref={eye}><Sight /></group>
        </group>
      </group>
      <Building make={(m) => { scale(m); gutter(m); }} />
      {YEARS.map((y) => <group key={y.year} position={signAt(y.first, layout)} rotation-y={yaw}><Building deps={[layout]} layers={SEEN} make={(m) => sign(m, SIGN[layout])} /></group>)}
      <Tablets layout={layout} />
    </>
  );
}

/** The sight: a bright ring over the ring in hand, with the chosen mark large inside it. Its name is a flag on its left side. */
const flat = (hex: string) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...rgb(hex)) });
const pale = flat("#F8F5EE"), blue = flat("#1D3FBF"), dark = flat("#7A2A36");
function Sight() {
  const now = useSignal(hand, 0), at = [useSignal(picks[0], 0), useSignal(picks[1], 0), useSignal(picks[2], 0)], used = SKILLS[now].skills[at[now]].used.length > 0;
  return (
    <group position-z={2.72}>
      <mesh material={pale}><circleGeometry args={[SIGHT, 48]} /></mesh>
      <mesh position-z={0.04} material={used ? blue : dark}><ringGeometry args={[used ? 0 : 0.78, 1.15, 48]} /></mesh>
    </group>
  );
}

/** Half width, half length and thickness of a tablet. */
const size = (i: number, layout: Layout) => (COURSES[i].featured ? [2.5, 4.3, 0.42] : [1.5, 2.5, 0.36]).map((v, k) => (k ? v : v * (layout === "tall" ? 1.08 : 1)));
const turn = new THREE.Euler(), up = new THREE.Vector3();
/** Where tablet i lies: it leans towards us, and lifts a little when the shadow reaches it. */
function lay(i: number, layout: Layout, above: number, out: { position: THREE.Vector3; rotation: THREE.Euler }) {
  const c = COURSES[i], [, long, thick] = size(i, layout), u = along(), { at, own } = reading(u), near = own * clamp(1 - Math.abs(at - c.at) / 0.075), lift = 0.95 * smooth(0, 1, near);
  turn.set(TABLET.lean, yaw + c.at, 0, "YXZ");
  up.set(0, 1, 0).applyEuler(turn);
  const y = lerp(SCALE.high, SCALE.low, (TABLET.r - SCALE.inner) / (SCALE.outer - SCALE.inner)) + (long / 2) * Math.sin(TABLET.lean - slope);
  out.position.set(...onScale(c.at, TABLET.r, y)).addScaledVector(up, thick / 2 + lift + above);
  out.rotation.copy(turn);
}
const along2 = new THREE.Vector3();
function Tablets({ layout }: { layout: Layout }) {
  return (
    <>
      <Pieces count={COURSES.length * 4} place={(k, p) => {
        const i = k % COURSES.length, part = Math.floor(k / COURSES.length), [w, l, t] = size(i, layout), big = COURSES[i].featured;
        lay(i, layout, part ? t / 2 + 0.02 : 0, p);
        if (!part) { p.scale.set(w, t, l); p.paint = "marigold"; return; }
        if (!big || part === 3) return false;
        // Two lines of writing on the large ones.
        p.position.add(along2.set(0, 0, -l * (0.36 - 0.13 * (part - 1))).applyEuler(p.rotation));
        p.scale.set(w * (part === 1 ? 0.66 : 0.46), 0.03, 0.2);
        p.paint = "line";
      }} />
      <Seals layout={layout} />
    </>
  );
}

/** The red seal on every tablet: the part to press. */
const seal = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { ...shared, uTop: { value: new THREE.Vector3(...rgb("#E5372A")) }, uSide: { value: new THREE.Vector3(...rgb("#A41E17")) } },
  vertexShader: `uniform mat4 uShadowMatrix; uniform float uShadowBias; out vec3 vN; out vec4 vS;
void main() { mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.); vN = normalize(mat3(m) * normal); vS = uShadowMatrix * vec4(w.xyz + vN * uShadowBias, 1.); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `uniform vec3 uTop, uSide, uShadowTo; uniform float uShadowAmount;
${SHADOW_GLSL}
in vec3 vN; in vec4 vS; out vec4 color;
void main() { vec3 c = normalize(vN).y > .62 ? uTop : uSide; color = vec4(mix(c, uShadowTo, uShadowAmount * (1. - lightReach(vS))), 1.); }`,
});
function Seals({ layout }: { layout: Layout }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 32), seal, COURSES.length);
    m.frustumCulled = false;
    m.layers.mask = CASTS_AND_SEEN.mask;
    return m;
  }, []);
  useEffect(() => () => { mesh.geometry.dispose(); mesh.dispose(); }, [mesh]);
  const one = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    COURSES.forEach((c, i) => {
      const [w, l, t] = size(i, layout), d = w * (c.featured ? 0.62 : 0.68);
      lay(i, layout, t / 2 + 0.1, one);
      one.position.add(along2.set(0, 0, c.featured ? l * 0.2 : 0).applyEuler(one.rotation));
      one.scale.set(d, 0.22, d);
      one.updateMatrix();
      mesh.setMatrixAt(i, one.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, 5);
  return <primitive object={mesh} />;
}
