"use client";
// What the light does with the letters: by day it falls through them onto the ground, at night they burn.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { along } from "@/engine/night";
import { blend, mood, rgb, toneNow } from "@/engine/palette";
import { SHADOW_GLSL, shared } from "@/engine/toon";
import { world } from "@/engine/world";
import { SEEN, openings } from "./Monument";
import type { Plan } from "./plan";

/** Letters lit from inside: flat marigold that rises in each opening as the night comes, A first. */
export function Lanterns({ plan }: { plan: Plan }) {
  const [geometry, material] = useMemo(() => {
    const at: number[] = [], up: number[] = [], turn: number[] = [];
    let n = 0;
    for (const tier of plan.tiers) openings(tier, plan).forEach((paths, i) => {
      const t = tier.steps[i];
      for (const path of paths) {
        const g = new THREE.ShapeGeometry(new THREE.Shape(path.getPoints(1))).toNonIndexed(), p = g.attributes.position;
        for (let k = 0; k < p.count; k++) { at.push(p.getX(k), p.getY(k), tier.z - plan.wall + 0.04); up.push((p.getY(k) - t.sill) / t.h); turn.push(n / 8); }
      }
      n++;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute("up", new THREE.Float32BufferAttribute(up, 1));
    g.setAttribute("turn", new THREE.Float32BufferAttribute(turn, 1));
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: { uNight: { value: 0 }, uFlame: { value: new THREE.Vector3(...rgb("#FFC861")) } }, side: THREE.DoubleSide,
      vertexShader: `in float up; in float turn; out float vUp; out float vTurn; void main() { vUp = up; vTurn = turn; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform float uNight; uniform vec3 uFlame; in float vUp; in float vTurn; out vec4 color; void main() { if (vUp >= uNight * 1.6 - vTurn * .6) discard; color = vec4(uFlame, 1.); }`,
    });
    return [g, m] as const;
  }, [plan]);
  useFrame(() => { material.uniforms.uNight.value = mood(world.place?.time ?? 0).night; }, 2);
  return <mesh geometry={geometry} material={material} layers={SEEN} />;
}

const TINT = { dusk: rgb("#E9824F"), night: rgb("#8A5638"), dawn: rgb("#FFE6CF") };
/** The light that comes through the letters, where it lies on the ground: brighter than the open ground, because it lies in the shade. */
export function LetterLight({ plan }: { plan: Plan }) {
  const [geometry, material] = useMemo(() => {
    const at: number[] = [];
    for (const { steps, z } of plan.tiers) for (const t of steps) {
      const y0 = t.sill - 0.7, y1 = t.sill + t.h + 0.7;
      for (const [x, y] of [[t.x0, y0], [t.x1, y0], [t.x1, y1], [t.x0, y0], [t.x1, y1], [t.x0, y1]]) at.push(x, y, z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
      uniforms: { ...shared, uTint: { value: new THREE.Vector3() }, uShade: { value: new THREE.Vector3() } },
      vertexShader: /* glsl */ `
uniform vec3 uLight;
uniform mat4 uShadowMatrix;
uniform float uShadowBias;
out vec4 vS;
void main() {
  // Slide each corner of the wall along the light until it meets the ground.
  vec4 w = modelMatrix * vec4(position, 1.);
  float ground = modelMatrix[3].y;
  w.xyz -= uLight * (w.y - ground) / uLight.y;
  w.y += .02;
  vS = uShadowMatrix * vec4(w.xyz + vec3(0., uShadowBias, 0.), 1.);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: /* glsl */ `
uniform vec3 uTint, uShade;
${SHADOW_GLSL}
in vec4 vS;
out vec4 color;
void main() { color = vec4(mix(uShade, uTint, lightReach(vS)), 1.); }`,
    });
    return [g, m] as const;
  }, [plan]);
  useFrame(() => {
    const m = mood(world.place?.time ?? 0);
    material.uniforms.uTint.value.set(...blend(m, TINT.dusk, TINT.night, TINT.dawn));
    material.uniforms.uShade.value.set(...toneNow("floor", 4, m));
  }, 2);
  return <mesh geometry={geometry} material={material} layers={SEEN} frustumCulled={false} />;
}

const TAIL = { dusk: rgb("#FFD9CF"), night: rgb("#FFE3C0"), dawn: rgb("#F3A08C") };
/** The falling star's short trail. It points back along the way the marble came, and goes when the marble lands. */
export function Trail({ station, layout }: StationProps) {
  const own = layout === "tall" ? { ...station, ...station.tall } : station;
  const [geometry, material, land, tail] = useMemo(() => {
    const landing = own.notes[0]?.at ?? 0, a = new THREE.Vector3(...own.path[0]), b = new THREE.Vector3(...along(own.path, own.pace!, landing));
    const back = a.sub(b).normalize(), side = new THREE.Vector3(-back.y, back.x, 0).normalize(), l = layout === "tall" ? 9 : 13, w = 0.62, p: number[] = [];
    // A long thin leaf: widest behind the marble, then to a point.
    const at = (t: number, k: number) => { const v = back.clone().multiplyScalar(t * l).addScaledVector(side, k * w); p.push(v.x, v.y, v.z); };
    at(0, -1); at(0, 1); at(1, 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
    return [g, m, landing, l] as const;
  }, [own.path, own.pace, own.notes, layout]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const place = world.place, mesh = ref.current;
    if (!mesh || !place) return;
    mesh.visible = place.segment.station.slug === station.slug && place.u < land;
    if (!mesh.visible) return;
    mesh.position.set(...along(own.path, own.pace!, place.u));
    mesh.scale.setScalar(Math.min(1, ((land - place.u) / land) * 6));
    material.color.setRGB(...blend(mood(place.time), TAIL.dusk, TAIL.night, TAIL.dawn));
  }, 2);
  void tail;
  return <mesh ref={ref} geometry={geometry} material={material} layers={SEEN} />;
}
