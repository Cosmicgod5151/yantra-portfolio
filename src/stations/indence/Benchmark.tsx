"use client";
// The second side door. All 119 test questions as blocks, each standing where its right paper landed:
// first place on the left, then second, and so on. After the fix they stream to the left. Behind the post
// lie the places after ten; the last column holds the papers that were not found at all.
import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import type { Group } from "three";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { clamp, lerp, smooth } from "@/engine/math";
import { Pieces } from "@/engine/Pieces";
import ranks from "../../../public/data/indence-ranks.json";
import { fixed, flipped, story } from "./state";

const BEFORE = 5, AFTER = 6, W = 0.98, H = 0.19, FLOOR = 1.35, LEFT = -7.6;
/** Columns: places 1 to 10, then 11 to 20, 21 to 40, and not found. */
const column = (rank: number | null) => (rank === null ? 13 : rank <= 10 ? rank - 1 : rank <= 20 ? 11 : 12);
export const columnX = (c: number) => LEFT + c * W + (c > 10 ? 0.35 : 0) + (c > 12 ? 0.25 : 0);
export const LATER = 11;

const worse = (r: (number | null)[]) => (r[AFTER] ?? Infinity) > (r[BEFORE] ?? Infinity);
/** Where each block stands before and after: its column, and how high in the pile. */
const places = [BEFORE, AFTER].map((k) => {
  const pile = new Map<number, number>();
  // Those that got worse lie on top, where they can be seen.
  const order = ranks.rows.map((_, i) => i).sort((a, b) => Number(worse(ranks.rows[a])) - Number(worse(ranks.rows[b])) || (ranks.rows[a][k] ?? 999) - (ranks.rows[b][k] ?? 999));
  const at: [number, number][] = [];
  for (const i of order) { const c = column(ranks.rows[i][k]), n = pile.get(c) ?? 0; pile.set(c, n + 1); at[i] = [columnX(c), FLOOR + n * H]; }
  return at;
});

function table(m: Mason) {
  m.box({ at: [0, 0, 1.6], size: [17.2, FLOOR - 0.25, 2.8], paint: "sandstone" }).box({ at: [0, FLOOR - 0.25, 1.6], size: [17.6, 0.25, 3], paint: "sandstone" });
  // The post after tenth place.
  m.box({ at: [columnX(10) - 0.12, FLOOR, 1.6], size: [0.16, 12.4, 0.5], paint: "bone" });
}

export function Benchmark() {
  return (
    <>
      <Pieces count={119} place={(i, b) => {
        if (story.value !== 4) return false;
        const t = flipped.since - (i % 17) * 0.018, k = fixed.value ? smooth(0, 0.7, t) : 1 - smooth(0, 0.7, t), [x0, y0] = places[0][i], [x1, y1] = places[1][i], far = Math.abs(x1 - x0);
        b.position.set(lerp(x0, x1, k), lerp(y0, y1, k) + H / 2 + Math.sin(clamp(k) * Math.PI) * Math.min(2.4, far * 0.5), 1.8);
        b.scale.set(W - 0.12, H - 0.035, 1.5);
        b.paint = fixed.value && worse(ranks.rows[i]) ? "cobalt" : "bone";
      }} />
      <Shown><Building make={table} /></Shown>
    </>
  );
}

/** Only there while the door is open. */
function Shown({ children }: { children: ReactNode }) {
  const g = useRef<Group>(null);
  useFrame(() => { if (g.current) g.current.visible = story.value === 4; }, 4);
  return <group ref={g}>{children}</group>;
}
