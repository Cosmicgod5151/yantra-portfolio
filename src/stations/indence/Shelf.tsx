"use client";
// Level 4. Fifty passages stand on a shelf in the order the search found them, first one top left.
// The marble bumps the shelf and the sixteen about other patients fall off. Then the rest are read,
// one after the other, and the seven chosen ones step forward.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import type { Layout } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { clamp, lerp, ramp, randomFrom, smooth } from "@/engine/math";
import { Pieces } from "@/engine/Pieces";
import runs from "../../../public/data/indence-runs.json";
import { doorway } from "./masonry";
import { passes, story } from "./state";
import { MARKS } from "./track";
import { along, second } from "./use";

const all = runs.answered.candidates;
export const COLS = 10, ROWS = 5;
const CELL = { w: 1.58, h: 2.55 }, FOOT = 1.1, BOOK = { w: 1.12, h: 2, d: 1.15 };
/** Where passage i stands: the middle of its foot. */
const cell = (i: number): [number, number] => [(i % COLS - (COLS - 1) / 2) * CELL.w, FOOT + 0.3 + (ROWS - 1 - Math.floor(i / COLS)) * CELL.h];

function shelf(m: Mason) {
  const w = COLS * CELL.w + 0.9, h = FOOT + ROWS * CELL.h + 0.35, d = 2.5;
  m.box({ at: [0, 0, 0.1 + 0.2], size: [w, h, 0.4], paint: "cobaltDeep" });
  for (const s of [-1, 1]) m.box({ at: [s * (w / 2 - 0.2), 0, 0.1 + d / 2], size: [0.45, h, d], paint: "cobalt" });
  for (let r = 0; r <= ROWS; r++) m.box({ at: [0, FOOT + r * CELL.h, 0.1 + d / 2], size: [w, 0.3, d], paint: "cobalt" });
  m.box({ at: [0, 0, 0.1 + d / 2 + 0.1], size: [w + 0.5, FOOT, d + 0.5], paint: "cobalt" }).box({ at: [0, h, 0.1 + d / 2], size: [w + 0.7, 0.55, d + 0.6], paint: "cobalt" });
  void doorway;
}

/** The order in which wrong ones fall: a little chaos, always the same. */
const luck = (() => { const r = randomFrom(5); return all.map(() => [r(), r(), r()]); })();
const fallen = all.map((c, i) => (c.rightPatients ? -1 : i)).filter((i) => i >= 0);

export function Shelf({ layout }: { layout: Layout }) {
  const own = useRef<Group>(null);
  useFrame(() => { if (own.current) own.current.visible = story.value !== 4; }, 4);
  return (
    <>
      <group ref={own}><Building make={shelf} /></group>
      <Pieces count={50} place={(i, b) => {
        const u = along(), m = MARKS[layout], s = second(layout), q = all[i], [x, y] = cell(i), [r0, r1, r2] = luck[i];
        // A question that never got here has no passages. While the side door is open, its story needs the room.
        if (!passes(3) || story.value === 4) return false;
        const found = smooth(m.in4 - 1.6 * s, m.in4 - 0.7 * s, u - (i / 50) * 0.5 * s);
        if (found <= 0) return false;
        b.paint = "bone";
        b.scale.set(BOOK.w, BOOK.h * found, BOOK.d);
        b.position.set(x, y + (BOOK.h * found) / 2, 1.75);
        if (!q.rightPatients) {
          // The very first result falls first, alone.
          const from = m.bump + (i ? 0.42 + r0 * 0.5 : 0) * s, t = Math.max(0, (u - from) / s), k = fallen.indexOf(i);
          if (t <= 0) return;
          // Tips forward, falls, and lies on the floor in front of the shelf.
          const out = smooth(0, 0.3, t), drop = 0.5 * 34 * Math.max(0, t - 0.16) ** 2, lie = 0.62 + (k % 3 === 2 ? 1.1 : 0), y1 = Math.max(lie, y + BOOK.h / 2 - drop), down = clamp((y + BOOK.h / 2 - y1) / Math.max(0.01, y + BOOK.h / 2 - lie));
          b.position.set(lerp(x, (((k * 7) % 16) - 7.5) * 1.02, down), y1, lerp(1.75, 4.1 + r1 * 0.9, Math.max(out * 0.6, down)));
          b.rotation.set(lerp(0, Math.PI / 2, down) + out * 0.25 * (1 - down), 0, down * (r2 - 0.5) * 1.3);
          b.paint = down > 0.5 ? "sandstone" : "bone";
          return;
        }
        // Read closely: a wave passes along the shelf with the marble. The chosen ones stay out.
        const turn = lerp(m.readA, m.readB, 1 - (i % COLS) / COLS), wave = smooth(turn - 0.25 * s, turn, u) * (1 - smooth(turn + 0.15 * s, turn + 0.5 * s, u));
        const stay = q.chosen ? smooth(turn, turn + 0.3 * s, u) : 0;
        b.position.z = 1.75 + Math.max(wave * 0.7, stay * 1.15);
        if (stay > 0.4) b.paint = "marigold";
      }} />
    </>
  );
}
export const chosenAt = all.map((c, i) => ({ c, i })).filter(({ c }) => c.chosen).map(({ c, i }) => ({ rank: c.fusedRank, at: cell(i) }));
export const firstAt = cell(0);
void ramp;
