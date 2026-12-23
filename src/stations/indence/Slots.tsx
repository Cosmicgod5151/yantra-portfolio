"use client";
// Level 2. A cabinet with four slots. The words that matter fly out of the question as the marble passes
// and drop into place. A slot the question says nothing about stays empty.
import type { Layout } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { lerp, smooth } from "@/engine/math";
import { Pieces } from "@/engine/Pieces";
import * as THREE from "three";
import { slit } from "./masonry";
import { question, type Question } from "./state";
import { along, second } from "./use";
import { MARKS } from "./track";

export const SLOT = { x: 2.55, w: 10.6, h: 1.95, y: (i: number) => 8.55 - i * 2.45, z: 2.9 };
/** Only what the question itself says. */
export const WORDS: Record<Question, (string | null)[]> = {
  answered: ["trastuzumab deruxtecan", "breast cancer", "HER2-positive", null],
  zorvatinib: ["zorvatinib", "breast cancer", "HER2-positive", "metastatic"],
  patient: [null, null, null, null],
  paneer: [null, null, null, null],
};

function cabinet(m: Mason) {
  const w = 17, h = 11.4, d = 2.6, s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (let i = 0; i < 4; i++) {
    const { x, w: sw, h: sh, y } = SLOT, a = x - sw / 2, b = x + sw / 2, lo = y(i), hi = lo + sh;
    s.holes.push(new THREE.Path([[a, lo], [b, lo], [b, hi], [a, hi]].map(([p, q]) => new THREE.Vector2(p, q))));
  }
  m.slab({ at: [0, 0, 0.1 + d], shape: s, depth: 1.5, paint: "sandstone" });
  m.box({ at: [0, 0, 0.1 + (d - 1.5) / 2], size: [w, h, d - 1.5], paint: "brickDeep" });
  m.box({ at: [0, h, 0.1 + d / 2], size: [w + 0.8, 0.8, d + 0.8], paint: "sandstone" }).box({ at: [0, 0, 0.1 + d / 2 + 0.2], size: [w + 0.8, 0.6, d + 1], paint: "sandstone" });
  for (const side of [-1, 1]) m.box({ at: [side * (w / 2 - 0.2), 0, 0.1 + d / 2], size: [0.44, h, d], paint: "sandstone" });
  // Someone keeps this archive: a ladder of tiny windows on its side.
  for (let i = 0; i < 3; i++) slit(m, -8.1, 2 + i * 2.6, 0.1 + d, i === 1, "brick", [0.3, 1]);
}

export function Slots({ layout }: { layout: Layout }) {
  return (
    <>
      <Building make={cabinet} />
      <Pieces count={4} place={(i, t) => {
        const u = along(), m = MARKS[layout], s = second(layout);
        // Each word a question gives has its slot.
        if (!WORDS[question.value][i]) return false;
        const from = m["slot" + (i + 1)], k = smooth(from, from + 0.75 * s, u);
        if (k <= 0) return false;
        // Out of the question, up over the marble, and down into the slot.
        const x0 = 7.4 - i * 3.6, x1 = SLOT.x, y1 = SLOT.y(i) + SLOT.h / 2;
        t.position.set(lerp(x0, x1, k), lerp(1.4, y1, k) + Math.sin(k * Math.PI) * 2.2, lerp(4.6, 2.35, k));
        const big = lerp(0.12, 1, k);
        t.scale.set((SLOT.w - 0.35) * big, (SLOT.h - 0.35) * big, 0.6);
        t.paint = "marigold";
      }} />
    </>
  );
}
