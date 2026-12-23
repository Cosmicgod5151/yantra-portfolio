"use client";
// Level 6. A tall white tablet. The claims appear on it, cut line by line as the marble rolls along its foot.
import * as THREE from "three";
import type { Layout } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { slit } from "./masonry";

export const TABLET = { w: 16.6, z: 2.4, foot: 1.5, high: { wide: 14, tall: 18 } };
function tablet(m: Mason, layout: Layout) {
  const { w, foot } = TABLET, h = TABLET.high[layout], s = new THREE.Shape();
  s.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h - foot - 1.6).absarc(w / 2 - 1.6, h - foot - 1.6, 1.6, 0, Math.PI / 2, false).lineTo(-w / 2 + 1.6, h - foot).absarc(-w / 2 + 1.6, h - foot - 1.6, 1.6, Math.PI / 2, Math.PI, false).lineTo(-w / 2, 0);
  m.slab({ at: [0, foot, TABLET.z], shape: s, depth: 1.5, paint: "bone" });
  m.box({ at: [0, 0, 1.7], size: [w + 1.6, 0.75, 3.2], paint: "brick" }).box({ at: [0, 0.75, 1.65], size: [w + 0.8, 0.75, 2.5], paint: "brick" });
  for (let i = 0; i < 6; i++) slit(m, -7 + i * 2.8, 0.1, 3.3, i % 3 === 1, "brick", [0.3, 0.5]);
}
export const Tablet = ({ layout }: { layout: Layout }) => <Building deps={[layout]} make={(m) => tablet(m, layout)} />;
