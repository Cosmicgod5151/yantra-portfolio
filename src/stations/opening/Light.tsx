"use client";
// What the light does with the letters: by day it falls through them onto the ground, at night they burn.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { along } from "@/engine/night";
import { blend, mood, rgb } from "@/engine/palette";
import { shared } from "@/engine/toon";
import { world } from "@/engine/world";
import { SEEN, openings } from "./Monument";
import type { Plan } from "./plan";

/**
 * All eight letters as flat shapes standing in their openings. For every point it also notes how far up its
 * letter it is (0 to 1) and which letter it belongs to (0 for the first, almost 1 for the last).
 */
function letters(plan: Plan) {
  const at: number[] = [], up: number[] = [], turn: number[] = [], count = plan.tiers.reduce((n, t) => n + t.steps.length, 0);
  let n = 0;
  for (const tier of plan.tiers) openings(tier, plan).forEach((paths, i) => {
    const t = tier.steps[i];
    for (const path of paths) {
      const shape = new THREE.ShapeGeometry(new THREE.Shape(path.getPoints(1))), g = shape.toNonIndexed(), p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { at.push(p.getX(k), p.getY(k), tier.z); up.push((p.getY(k) - t.sill) / t.h); turn.push(n / count); }
      shape.dispose();
      g.dispose();
    }
    n++;
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("up", new THREE.Float32BufferAttribute(up, 1));
  g.setAttribute("turn", new THREE.Float32BufferAttribute(turn, 1));
  return g;
}

const FLAME = rgb("#FFC861"), TINT = { dusk: rgb("#E9824F"), night: rgb("#8A5638"), dawn: rgb("#FFE6CF") };

export function LetterLight({ plan }: { plan: Plan }) {
  const geometry = useMemo(() => letters(plan), [plan]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  /** The letters lit from inside. As the night comes, flat marigold rises in each opening, A first. */
  const lamps = useMemo(() => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
    uniforms: { uNight: { value: 0 }, uFlame: { value: new THREE.Vector3(...FLAME) }, uBack: { value: plan.wall - 0.04 } },
    vertexShader: `uniform float uBack; in float up; in float turn; out float vUp; out float vTurn;
void main() { vUp = up; vTurn = turn; gl_Position = projectionMatrix * modelViewMatrix * vec4(position - vec3(0., 0., uBack), 1.); }`,
    fragmentShader: `uniform float uNight; uniform vec3 uFlame; in float vUp; in float vTurn; out vec4 color;
void main() { if (vUp >= uNight * 1.6 - vTurn * .6) discard; color = vec4(uFlame, 1.); }`,
  }), [plan]);

  /**
   * The light that comes through them, where it lies on the ground. Every point of a letter slides along the
   * light until it meets the ground, so the shapes stay whole and sharp however low the light stands.
   * Brighter than the open ground around the monument, because it lies in the shade.
   */
  const cast = useMemo(() => new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
    uniforms: { uLight: shared.uLight, uTint: { value: new THREE.Vector3() } },
    vertexShader: `uniform vec3 uLight;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.);
  w.xyz -= uLight * (w.y - modelMatrix[3].y) / uLight.y;
  w.y += .02;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `uniform vec3 uTint; out vec4 color; void main() { color = vec4(uTint, 1.); }`,
  }), []);
  useEffect(() => () => { lamps.dispose(); cast.dispose(); }, [lamps, cast]);

  useFrame(() => {
    const m = mood(world.place?.time ?? 0);
    lamps.uniforms.uNight.value = m.night;
    cast.uniforms.uTint.value.set(...blend(m, TINT.dusk, TINT.night, TINT.dawn));
  }, 2);
  return (
    <>
      <mesh geometry={geometry} material={cast} layers={SEEN} frustumCulled={false} />
      <mesh geometry={geometry} material={lamps} layers={SEEN} />
    </>
  );
}

const TAIL = { dusk: rgb("#FFD9CF"), night: rgb("#FFE3C0"), dawn: rgb("#F3A08C") };
/** The falling star's short trail. It points back along the way the marble came, and goes when the marble lands. */
export function Trail({ station, layout }: StationProps) {
  const own = layout === "tall" ? { ...station, ...station.tall } : station;
  const [geometry, material, land] = useMemo(() => {
    const landing = own.notes[0]?.at ?? 0, from = new THREE.Vector3(...own.path[0]), to = new THREE.Vector3(...along(own.path, own.pace!, landing));
    const back = from.sub(to).normalize(), side = new THREE.Vector3(-back.y, back.x, 0).normalize(), long = layout === "tall" ? 9 : 13, half = 0.62;
    // A long thin leaf: widest behind the marble, then to a point.
    const p = [side.clone().multiplyScalar(-half), side.clone().multiplyScalar(half), back.clone().multiplyScalar(long)];
    return [new THREE.BufferGeometry().setFromPoints(p), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), landing] as const;
  }, [own.path, own.pace, own.notes, layout]);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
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
  return <mesh ref={ref} geometry={geometry} material={material} layers={SEEN} />;
}
