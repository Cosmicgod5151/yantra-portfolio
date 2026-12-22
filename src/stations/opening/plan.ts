// The monument's measurements: plain numbers, so the marble's path and the 3D agree. No three.js here.
import type { Layout, V3 } from "@/engine/contract";

export interface Step {
  letter: string;
  /** Left and right edge of the step, and the flat landing on top. */
  x0: number; x1: number; top: number;
  /** The opening: its left edge, width, floor and height. */
  at: number; w: number; sill: number; h: number;
}
/** One flight of giant steps: a wall with the letters cut through, and deep landings along its top. */
export interface Tier {
  steps: Step[];
  /** Where its front face stands, and how deep its landings are. */
  z: number; deep: number;
}
export interface Plan {
  tiers: Tier[];
  /** Stroke widths of the letters: upright, level, and the strip that holds a counter. */
  s: number; b: number; g: number;
  /** How thick the wall is around the letters. */
  wall: number;
}

/** Lays letters side by side with even gaps, the way type is set: an I gets a narrow step and a W a wide one. */
function row(letters: string, o: { widths: number[]; sill: number; top: number; drop: number; pier: number; end: number; lintel: number }): Step[] {
  let x = 0;
  return [...letters].map((letter, i) => {
    const w = o.widths[i], before = i ? o.pier / 2 : o.end, after = i < letters.length - 1 ? o.pier / 2 : o.end, top = o.top - o.drop * i;
    const step = { letter, x0: x, x1: x + before + w + after, top, at: x + before, w, sill: o.sill, h: top - o.lintel - o.sill };
    x = step.x1;
    return step;
  });
}

export const PLAN: Record<Layout, Plan> = {
  // One flight of eight.
  wide: {
    s: 2.1, b: 1.75, g: 0.42, wall: 2.3,
    tiers: [{ z: 0, deep: 6, steps: row("ASHIRWAD", { widths: [6.8, 6.2, 6.4, 2.3, 6.4, 9.4, 6.8, 6.4], sill: 7, top: 37, drop: 3, pier: 1.9, end: 2.1, lintel: 1.7 }) }],
  },
  // On a phone the flight folds in two: ASHI at the back, RWAD on a terrace in front of it.
  tall: {
    s: 2.2, b: 1.8, g: 0.42, wall: 2.2,
    tiers: [
      { z: 0, deep: 6, steps: row("ASHI", { widths: [8.6, 7.8, 8.2, 2.6], sill: 22.4, top: 43, drop: 2.2, pier: 1.8, end: 2, lintel: 1.6 }) },
      { z: 5, deep: 5.2, steps: row("RWAD", { widths: [6.3, 8.6, 6.4, 5.9], sill: 4.6, top: 19.6, drop: 2.2, pier: 1.8, end: 2, lintel: 1.6 }) },
    ],
  },
};

/** Same as in the engine. */
const RADIUS = 1;
/** Where the marble's middle rests on each of the eight steps: on the front of the landing, clear of the small stairs. */
export const rests = (layout: Layout): V3[] => PLAN[layout].tiers.flatMap(({ steps, z }, k) =>
  steps.map((s, i): V3 => [k + i ? (s.x0 + s.x1) / 2 : s.x1 - 2.6, s.top + RADIUS, z - 1.7]));

/** The great arc: where its lowest point rests, and its size. The marble rolls on its inner face. */
export const ARC: Record<Layout, { at: V3; inner: number; outer: number; depth: number }> = {
  wide: { at: [84.4, 3.4, -14], inner: 8.3, outer: 11.6, depth: 4 },
  tall: { at: [40.6, 2.8, -12], inner: 3.3, outer: 4.7, depth: 2.4 },
};
/** The marble's middle on the inside of the arc, by angle: 180 is the left lip, 270 the bottom. */
export const onArc = (layout: Layout, degrees: number): V3 => {
  const { at: [x, y, z], inner, outer } = ARC[layout], a = (degrees * Math.PI) / 180, r = inner - RADIUS;
  return [x + Math.cos(a) * r, y + outer + Math.sin(a) * r, z];
};
