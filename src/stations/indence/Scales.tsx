"use client";
// Level 7. A pair of scales: the source on the left, the claim on the right. The three recorded claims
// balance as the marble rolls by. A test claim that contradicts its source tips the pan and falls
// through a door in the floor; one the study says nothing about is lifted off, too light to count.
import { useRef } from "react";
import * as THREE from "three";
import type { Layout, V3 } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { clamp, ramp, smooth } from "@/engine/math";
import { Pieces } from "@/engine/Pieces";
import claims from "../../../public/data/indence-claims.json";
import { PLAN } from "./plan.mjs";
import { dropped, passes, weighed } from "./state";
import { MARKS } from "./track";
import { along, second, useWell } from "./use";

const PIVOT: V3 = [0, 11.4, 3.4], ARM = 6.2, HANG = 5.6, PAN = { w: 4.7, d: 3.4 };
export const LOAD = { w: 3.9, h: 1.15 };
/** Where the words on the two loads stand. The scales move them; the page reads them. */
export const onPans: { study: V3; claim: V3 } = { study: [0, 0, 0], claim: [0, 0, 0] };

function stand(m: Mason) {
  const [x, y, z] = PIVOT;
  m.box({ at: [x, 0, z], size: [5.4, 0.7, 4.4], paint: "cobalt" }).box({ at: [x, 0.7, z], size: [3.6, 0.7, 3.2], paint: "cobalt" });
  m.box({ at: [x, 1.4, z], size: [1.5, y - 1.4, 1.5], paint: "cobalt" }).box({ at: [x, y - 0.1, z - 0.2], size: [2.1, 1.5, 1.4], paint: "cobalt" });
  m.door({ at: [x, 1.4, z + 0.75], size: [0.7, 1.5] });
  for (let i = 0; i < 3; i++) m.add(new THREE.PlaneGeometry(0.28, 0.95).translate(x, 4.4 + i * 1.9, z + 0.77), i === 1 ? "door" : "cobaltDeep");
}
function beam(m: Mason) {
  const s = new THREE.Shape([[-ARM - 0.35, -0.22], [0, -0.55], [ARM + 0.35, -0.22], [ARM + 0.35, 0.22], [0, 0.55], [-ARM - 0.35, 0.22]].map(([x, y]) => new THREE.Vector2(x, y)));
  m.slab({ at: [0, 0, 0.35], shape: s, depth: 0.7, paint: "marigold" });
  m.add(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 28).rotateX(Math.PI / 2).translate(0, 0, 0.1), "marigold");
}
function pan(m: Mason) {
  m.box({ at: [0, -HANG, 0], size: [PAN.w, 0.36, PAN.d], paint: "marigold" });
  // Four strings from the hook to the corners.
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const to = new THREE.Vector3(a * (PAN.w / 2 - 0.2), -HANG + 0.3, b * (PAN.d / 2 - 0.2)), g = new THREE.BoxGeometry(0.09, to.length(), 0.09).translate(0, -to.length() / 2, 0);
    m.add(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().normalize())), "sandstone");
  }
}

const rows = claims.rows;
/** How the scales answer a press: the tilt of the beam (in radians, claim side down is positive) and where the claim is. */
function answer(verdict: string, t: number) {
  if (verdict === "supported") return { tilt: 0.16 * Math.exp(-3.2 * t) * Math.cos(9 * t) * smooth(0.18, 0.3, t), gone: 0 };
  // The false weight pulls its pan down and slides off. Then the pan swings up, empty, over the open door.
  if (verdict === "contradicted") return { tilt: 0.3 * smooth(0.25, 0.75, t) - 0.54 * smooth(0.95, 1.6, t) * (1 + 0.1 * Math.exp(-3 * Math.max(0, t - 1.6)) * Math.sin(9 * t)), gone: Math.max(0, t - 0.8) };
  return { tilt: -0.2 * smooth(0.25, 0.9, t) * (1 + 0.12 * Math.exp(-3 * t) * Math.sin(9 * t)), gone: 0 };
}

export function Scales({ layout }: { layout: Layout }) {
  const arm = useRef<THREE.Group>(null), left = useRef<THREE.Group>(null), right = useRef<THREE.Group>(null), leaves = useRef<(THREE.Group | null)[]>([]);
  const now = useRef({ tilt: 0, gone: 0 }).current, p = PLAN[layout];
  useWell(layout, (u, m) => {
    const s = second(layout), row = weighed.value === null ? null : rows[weighed.value];
    if (row) Object.assign(now, answer(row.verdict, dropped.since));
    else {
      // The three recorded claims land one after the other. Each time the beam trembles and settles.
      let tilt = 0;
      if (passes(7)) for (let i = 1; i <= 3; i++) { const t = (u - m["weigh" + i]) / s; if (t > 0) tilt += 0.12 * Math.exp(-4 * t) * Math.sin(10 * t); }
      Object.assign(now, { tilt, gone: 0 });
    }
    const a = -now.tilt;
    arm.current!.rotation.z = a;
    for (const [g, side] of [[left, -1], [right, 1]] as const) g.current!.position.set(PIVOT[0] + Math.cos(a) * ARM * side, PIVOT[1] + Math.sin(a) * ARM * side, PIVOT[2] + 0.1);
    // The door in the floor opens for a claim that falls.
    const open = row?.verdict === "contradicted" ? smooth(0.45, 0.75, dropped.since) : 0;
    leaves.current.forEach((g, i) => { if (g) g.rotation.z = (i ? 1 : -1) * open * 1.45; });
    const [x, y, z] = p.stand(7), l = left.current!.position, r = right.current!.position, top = -HANG + 0.36 + LOAD.h / 2;
    onPans.study.splice(0, 3, x + l.x, y + l.y + top, z + l.z + 0.9);
    // The words go with the claim: once it has slid off, there is nothing left to read.
    onPans.claim.splice(0, 3, x + r.x, now.gone > 0 ? -9999 : y + r.y + top, z + r.z + 0.9);
  });
  return (
    <>
      <Building make={stand} />
      <group ref={arm} position={PIVOT}><Building make={beam} /></group>
      <group ref={left}><Building make={pan} /></group>
      <group ref={right}><Building make={pan} /></group>
      <Building make={(m) => m.box({ at: [ARM, 0.012, 3.5], size: [4.2, 0.01, 2.9], paint: "ink" })} />
      {[-1, 1].map((side, i) => <group key={side} ref={(g) => { leaves.current[i] = g; }} position={[ARM + side * 2.1, 0.02, 3.5]}><Building make={(m) => m.box({ at: [-side * 1.05, 0, 0], size: [2.08, 0.1, 2.88], paint: "sandstone" })} /></group>)}
      <Pieces count={8} place={(i, b) => {
        const u = along(), m = MARKS[layout], s = second(layout), side = i % 2 ? 1 : -1, k = Math.floor(i / 2), row = weighed.value === null ? null : rows[weighed.value];
        const a = -now.tilt, hx = PIVOT[0] + Math.cos(a) * ARM * side, hy = PIVOT[1] + Math.sin(a) * ARM * side, z = PIVOT[2] + 0.1;
        b.paint = side < 0 ? "bone" : "marigold";
        b.scale.set(LOAD.w, LOAD.h - 0.08, 1.7);
        if (row) {
          if (k !== 0) return false;
          const t = side < 0 ? 9 : dropped.since, fall = 5 * (1 - ramp(0, 0.25, t) ** 2);
          b.position.set(hx, hy - HANG + 0.36 + LOAD.h / 2 + fall, z);
          if (side > 0 && now.gone > 0) {
            // It slides off the low pan and drops through the floor.
            const g = now.gone;
            b.position.x += Math.min(0.4, g * 2);
            b.position.y -= 0.5 * 34 * g * g;
            b.rotation.z = -Math.min(1.2, g * 3);
            if (b.position.y < -3) return false;
          }
          return;
        }
        if (k > 2 || !passes(7)) return false;
        const t = (u - m["weigh" + (k + 1)]) / s;
        if (t < -0.3) return false;
        b.position.set(hx, hy - HANG + 0.36 + LOAD.h * (k + 0.5) + 6 * (1 - clamp((t + 0.3) / 0.3) ** 2), z);
      }} />
    </>
  );
}
