"use client";
// Level 1. A heavy door between two towers. It opens for the marble. If the question carries a patient's
// details, it drops as soon as the marble is through, and the question stays outside.
import { useRef } from "react";
import * as THREE from "three";
import type { Layout } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { ramp, smooth } from "@/engine/math";
import { doorway, slit } from "./masonry";
import { question } from "./state";
import { second, useWell } from "./use";

/** How far the door is lifted when it is open. */
const LIFT = 5.1;

function towers(m: Mason) {
  const paint = "mint", back = 3.4, d = 4;
  for (const s of [-1, 1]) {
    const x = s * 5.25;
    m.box({ at: [x, 0, back + d / 2], size: [4.6, 11, d], paint }).box({ at: [x, 11, back + d / 2], size: [5.3, 0.9, d + 0.7], paint });
    // Battlements, three on each tower.
    for (let i = -1; i <= 1; i++) m.box({ at: [x + i * 1.95, 11.9, back + d + 0.35 - 0.5], size: [1.15, 1.1, 1], paint }).box({ at: [x + i * 1.95, 11.9, back - 0.35 + 0.5], size: [1.15, 1.1, 1], paint });
    doorway(m, x, 0, back + d, paint);
    slit(m, x - 0.9, 4.4, back + d, s > 0, paint); slit(m, x + 0.9, 4.4, back + d, false, paint);
    slit(m, x - 0.9, 7.6, back + d, false, paint); slit(m, x + 0.9, 7.6, back + d, s < 0, paint);
  }
  // The bridge between them, with a small gallery. The door slides up in front of it.
  m.box({ at: [0, 5.2, back + 1.5], size: [6, 5, 2.2], paint });
  m.box({ at: [0, 10.2, back + 1.7], size: [6, 0.5, 3], paint });
}
function door(m: Mason) {
  const w = 5.7, h = 5.4, d = 0.75;
  m.box({ at: [0, 0, 0], size: [w, h, d], paint: "cobalt" });
  for (const y of [0.55, 2.35, 4.15]) m.box({ at: [0, y, d / 2 + 0.09], size: [w, 0.5, 0.18], paint: "sandstone" });
  for (const y of [0.55, 2.35, 4.15]) for (let i = 0; i < 6; i++) m.box({ at: [-2.4 + i * 0.96, y + 0.12, d / 2 + 0.24], size: [0.26, 0.26, 0.14], paint: "bone" });
}

export function Gate({ layout }: { layout: Layout }) {
  const slab = useRef<THREE.Group>(null), wheel = useRef<THREE.Group>(null);
  useWell(layout, (u, m) => {
    const s = second(layout), open = smooth(m.in1 + 0.35 * s, m.door - 0.45 * s, u);
    const fall = question.value === "patient" ? ramp(m.door + 0.42 * s, m.door + 0.78 * s, u) ** 2 : 0, y = LIFT * open * (1 - fall);
    slab.current!.position.y = y;
    wheel.current!.rotation.z = -y * 0.9;
  });
  return (
    <>
      <Building make={towers} />
      <group ref={slab} position={[0, 0, 6.2]}><Building make={door} /></group>
      {/* The winch that lifts it, with its two chains. */}
      <group ref={wheel} position={[0, 12.1, 5.6]}>
        <Building make={(m) => { m.arc({ at: [0, 0, 0], inner: 1.05, outer: 1.45, from: 0, to: 360, depth: 0.5, paint: "sandstone", segments: 40 }); for (let i = 0; i < 3; i++) m.add(new THREE.BoxGeometry(2.3, 0.22, 0.3).rotateZ((i * Math.PI) / 3), "sandstone"); }} />
      </group>
      <Building make={(m) => { for (const x of [-1.25, 1.25]) m.box({ at: [x, 10, 6.2], size: [0.14, 2.1, 0.14], paint: "sandstone" }); m.box({ at: [0, 10.7, 5.4], size: [0.5, 1.5, 0.5], paint: "sandstone" }); }} />
    </>
  );
}
