// The plan of the opening: where every wall stands, on a wide screen and on a tall one.
// Plain numbers, no 3D code, so the marble's path, the scene and the page's words all read one plan.
//
// Everything is drawn on the front plane of the scene first, in units: x from the left edge of the
// first letter, y from the ground. The page's words use the same unit (see frame.ts), so they line up
// with the walls. behind() then moves things back into the scene without changing the drawing.
import type { Layout, V3 } from "@/engine/contract";

export const NAME = "ASHIRWAD";
/** Height of a carved letter, the wall above it, and how deep letters, doors and windows are cut. */
export const CAP = 7.2, BROW = 1.45, CUT = 0.45;
/** From one letter down to the next. */
export const DROP: Record<Layout, number> = { wide: 2.15, tall: 1.5 };

interface Frame {
  yaw: number; pitch: number; fit: [number, number];
  /** Where the ground ends, in units behind the front. */
  ground: number;
  /** The camera's usual distance. */
  distance: number;
  /** Corners of everything in the picture, for the shadow. */
  cover: V3[];
}
export const FRAME: Record<Layout, Frame> = {
  wide: { yaw: 11, pitch: 6, fit: [82, 37], ground: 80, distance: 296, cover: [[-3, 0, 1], [0, 31, 0], [0, 31, -8], [52, 0, 1], [108, 0, -80], [96, 21, -60], [0, 0, 60], [12, 0, 96], [40, 0, 60]] },
  tall: { yaw: 8, pitch: 6, fit: [27.2, 38], ground: 74, distance: 340, cover: [[-3, 0, 1], [-3, 34, -10], [32, 0, 1], [32, 34, -10], [0, 0, 60], [30, 0, 60]] },
};

/** Moves a point back into the scene so that it still looks as if it stood at x, y on the front plane. k is how much bigger it has to be. */
export function behind(layout: Layout, x: number, y: number, depth: number) {
  const { yaw, pitch, distance } = FRAME[layout], k = (distance + depth) / distance, rad = Math.PI / 180;
  const ex = distance * Math.tan(yaw * rad), ey = (distance * Math.tan(pitch * rad)) / Math.cos(yaw * rad);
  return { x: ex + (x - ex) * k, y: ey + (y - ey) * k, z: -depth, k };
}

export interface Step {
  letter: string;
  /** Middle of the wall, its width and the height of its top. */
  x: number; w: number; top: number;
  /** Its front and back. The fronts stand in two planes, like scenery flats, so each throws a shadow on the next. */
  front: number; back: number;
  k: number;
  /** Storeys between the letter and the door, one small window each. Every step down is one storey less. */
  storeys: number;
}

const DEPTH = 8, FLAT = 0.9;

function row(layout: Layout, letters: string, widths: number[], first: number, depth: number, storeys: (i: number) => number): Step[] {
  let x = 0;
  return [...letters].map((letter, i) => {
    const w = widths[i], at = behind(layout, x + w / 2, first - i * DROP[layout], depth);
    x += w;
    return { letter, x: at.x, w: w * at.k, top: at.y, front: -depth - (i % 2 ? FLAT : 0), back: -depth - DEPTH, k: at.k, storeys: storeys(i) };
  });
}
export const STEPS: Record<Layout, Step[]> = {
  wide: row("wide", NAME, [6.4, 6.4, 6.4, 4.8, 6.4, 8, 6.4, 6.4], 30.5, 0, (i) => 7 - i),
  tall: [...row("tall", "ASHI", [7.2, 6.8, 7.2, 6], 32.4, 10, () => 0), ...row("tall", "RWAD", [6.4, 8, 6.4, 6.4], 13.9, 0, () => 0)],
};

/** Where the marble rests on a step: near the front, so there is room behind it for the small stairs. */
export const landing = (layout: Layout, i: number, radius: number): V3 => {
  const s = STEPS[layout][i];
  return [s.x, s.top + radius, s.front - 2.2];
};
