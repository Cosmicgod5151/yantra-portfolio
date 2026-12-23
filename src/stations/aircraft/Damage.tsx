"use client";
// The fifty damaged places on our aircraft: cracks, dents, missing rivet heads and lost paint, in the
// shares of the real training examples. Fine drawings in the colour of the night, as if the skin were open there.
// They show at the moment the marble lands, and close again when the aircraft lets go of its grains.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { smooth } from "@/engine/math";
import { rgb } from "@/engine/palette";
import { world } from "@/engine/world";
import { SCREEN } from "./plan.mjs";
import spots from "./spots.json";
import { JOURNEY } from "./track";

type P = [x: number, y: number];
const { marks, seconds } = JOURNEY, TAU = Math.PI * 2, SIZE = 1.6;

/** A line that is thin at both ends and thick in the middle, as triangles. */
function stroke(points: P[], wide: number, blunt = 0.12): P[] {
  const n = points.length - 1, rim = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (wide / 2) * (blunt + (1 - blunt) * Math.sin((Math.PI * i) / n));
    return [[p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w], [p[0] + ((b[1] - a[1]) / l) * w, p[1] - ((b[0] - a[0]) / l) * w]] as [P, P];
  });
  return rim.slice(1).flatMap(([c, d], i) => { const [a, b] = rim[i]; return [a, b, c, b, d, c]; });
}
const fan = (rim: P[]): P[] => rim.flatMap((p, i) => [[0, 0] as P, p, rim[(i + 1) % rim.length]]);
const round = (n: number, r: (a: number) => number): P[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [Math.cos(a) * r(a), Math.sin(a) * r(a)]; });

const DRAWN: Record<string, P[]> = {
  crack: [...stroke([[-0.62, 0.2], [-0.3, -0.06], [-0.16, 0.14], [0.14, -0.14], [0.3, 0.08], [0.66, -0.12]], 0.24), ...stroke([[-0.14, 0.12], [-0.02, 0.32], [0.16, 0.42]], 0.14)],
  dent: Array.from({ length: 16 }, (_, i) => { const at = (k: number, r: number): P => { const a = 0.9 + (k / 16) * 3.6, t = Math.sin((k / 16) * Math.PI); return [Math.cos(a) * (r ? 0.42 - 0.2 * t : 0.42), Math.sin(a) * (r ? 0.42 - 0.2 * t : 0.42)]; }; return [at(i, 0), at(i, 1), at(i + 1, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0)]; }).flat(),
  "missing rivet head": [...fan(round(14, () => 0.13)), ...round(20, () => 0.3).flatMap((p, i, all) => { const q = all[(i + 1) % all.length], k = 0.7; return [p, [p[0] * k, p[1] * k] as P, q, [p[0] * k, p[1] * k] as P, [q[0] * k, q[1] * k] as P, q]; })],
  "paint off": fan(round(22, (a) => 0.42 + 0.1 * Math.sin(3 * a + 0.6) + 0.07 * Math.sin(5 * a))),
  scratch: [...stroke([[-0.75, -0.06], [0, 0.1], [0.6, 0.2]], 0.13), ...stroke([[-0.5, -0.3], [0.1, -0.16], [0.75, -0.06]], 0.13), ...stroke([[-0.3, 0.26], [0.1, 0.33], [0.4, 0.38]], 0.1)],
};

export function Damage() {
  const [mesh, grow] = useMemo(() => {
    const [right, up, back] = [SCREEN.right, SCREEN.up, SCREEN.back].map((v) => new THREE.Vector3(...v)), at: number[] = [], out: number[] = [], v = new THREE.Vector3(), grow = { value: 0 };
    for (const d of spots.damage) {
      const c = Math.cos(d.turn), s = Math.sin(d.turn);
      for (const [x, y] of DRAWN[d.kind]) {
        at.push(...v.set(d.at[0], d.at[1], d.at[2]).addScaledVector(back, 1.6).toArray());
        out.push(...v.set(0, 0, 0).addScaledVector(right, (x * c - y * s) * SIZE).addScaledVector(up, (x * s + y * c) * SIZE).toArray());
      }
    }
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("out", new THREE.Float32BufferAttribute(out, 3));
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uGrow: grow, uInk: { value: new THREE.Vector3(...rgb("#121740")) } },
      vertexShader: `in vec3 out_; uniform float uGrow; void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position + out_ * uGrow, 1.); }`.replaceAll("out_", "away"),
      fragmentShader: `uniform vec3 uInk; out vec4 color; void main() { color = vec4(uInk, 1.); }`,
    });
    g.setAttribute("away", g.getAttribute("out")).deleteAttribute("out");
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    return [mesh, grow] as const;
  }, []);
  useEffect(() => () => { mesh.geometry.dispose(); mesh.material.dispose(); }, [mesh]);
  useFrame(() => {
    const place = world.place, u = place?.segment.station.slug === "aircraft" ? place.u : 0;
    grow.value = smooth(0, 0.12, (u - marks.landed) * seconds) * (1 - smooth(0, 0.35, (u - marks.free) * seconds));
    mesh.visible = grow.value > 0;
  }, 5);
  return <primitive object={mesh} />;
}
