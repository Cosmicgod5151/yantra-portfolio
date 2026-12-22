// The great arc: a sandstone half ring with 24 marks, held by a stepped base with an arcade of tiny doors.
import * as THREE from "three";
import type { Mason } from "@/engine/mason";
import { ARC } from "./plan";

export function greatArc(m: Mason, { x, z, r, thick, depth, y } = ARC.wide) {
  m.arc({ at: [x, y, z], inner: r - thick, outer: r, from: 180, to: 360, depth, paint: "sandstone", segments: 120 });
  const front = z + depth / 2;
  for (let i = 1; i < 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24, long = i % 6 ? 0.85 : 2, at = r - 0.4 - long / 2;
    m.add(new THREE.PlaneGeometry(long, i % 6 ? 0.17 : 0.26).rotateZ(a).translate(x + Math.cos(a) * at, y + Math.sin(a) * at, front + 0.03), "line");
  }
  const low = r * 1.42, top = r * 1.08, step = (y - r + 1.2) / 2;
  m.box({ at: [x, 0, z], size: [low, step, depth + 4], paint: "brick" });
  m.box({ at: [x, step, z], size: [top, step, depth + 2], paint: "brick" });
  for (let i = 0; i < 5; i++) m.door({ at: [x + (i - 2) * (top / 5), step, front + 1], size: [0.62, step * 0.72] });
}
