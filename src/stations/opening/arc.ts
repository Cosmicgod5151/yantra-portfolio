// The great arc: a sandstone half ring with 24 marks, held by a stepped base with an arcade of tiny doors.
import * as THREE from "three";
import type { Mason } from "@/engine/mason";
import type { ARC } from "./plan";

export function greatArc(m: Mason, { x, z, r, thick, depth, y }: typeof ARC.wide, floor = 0, plain = false) {
  const k = r / 12.2, front = z + depth / 2;
  m.arc({ at: [x, y, plain ? front - 0.02 : z], inner: r - thick, outer: r, from: 180, to: 360, depth: plain ? 0.04 : depth, paint: "sandstone", segments: 120 });
  if (!plain) for (let i = 1; i < 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24, long = (i % 6 ? 0.85 : 2) * k, at = r - 0.4 * k - long / 2;
    m.add(new THREE.PlaneGeometry(long, (i % 6 ? 0.17 : 0.26) * k).rotateZ(a).translate(x + Math.cos(a) * at, y + Math.sin(a) * at, front + 0.03), "line");
  }
  const low = r * 1.42, top = r * 1.08, step = (y - floor - r + 1.2 * k) / 2;
  m.box({ at: [x, floor, z], size: [low, step, depth + 4 * k], paint: "brick" });
  m.box({ at: [x, floor + step, z], size: [top, step, depth + 2 * k], paint: "brick" });
  if (!plain) for (let i = 0; i < 5; i++) m.door({ at: [x + (i - 2) * (top / 5), floor + step, front + k], size: [0.62 * k, step * 0.72] });
}
