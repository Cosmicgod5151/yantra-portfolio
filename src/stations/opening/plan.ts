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
export const DROP = 2.15;

interface Frame {
  yaw: number; pitch: number; fit: [number, number];
  /** Where the ground ends, in units behind the front. */
  ground: number;
  /** The camera's usual distance. */
  distance: number;
  /** Corners of everything in the picture, for the shadow, and of the lettered walls, where it is sharpest. */
  cover: V3[]; fine: V3[];
}
export const FRAME: Record<Layout, Frame> = {
  wide: { yaw: 11, pitch: 6, fit: [82, 37], ground: 71, distance: 296, cover: [[-3, 0, 1], [0, 31, 0], [0, 31, -8], [52, 0, 1], [108, 0, -72], [96, 21, -60], [0, 0, 60], [12, 0, 96], [40, 0, 60], [80, 0, 96], [104, 0, 30]], fine: [[-1, 0, 1], [-1, 31.5, 1], [-1, 31.5, -8], [52, 0, 1], [52, 17, 1], [53, 16, -8]] },
  tall: { yaw: 8, pitch: 6, fit: [27.2, 36], ground: 74, distance: 336, cover: [[-3, 0, 1], [-3, 34, -10], [32, 0, 1], [32, 34, -10], [2, 0, 60], [32, 0, 60], [16, 0, 140], [38, 0, 140]], fine: [[-1, 0, 1], [-1, 32, -8], [-1, 32, -18], [28, 0, 1], [29, 26, -8], [29, 26, -18]] },
};

/** Moves a point back into the scene so that it still looks as if it stood at x, y on the front plane. k is how much bigger it has to be. */
export function behind(layout: Layout, x: number, y: number, depth: number, distance = FRAME[layout].distance) {
  const { yaw, pitch } = FRAME[layout], k = (distance + depth) / distance, rad = Math.PI / 180;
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
  /** Height of the doorstep: the ground, or the roof of the house in front. */
  door: number;
}

const DEPTH = 8, FLAT = 0.9;

interface Row { letters: string; widths: number[]; first: number; depth?: number; storeys?: (i: number) => number; door?: (i: number) => number }
function row(layout: Layout, { letters, widths, first, depth = 0, storeys = () => 0, door = () => 0.45 }: Row): Step[] {
  let x = 0;
  return [...letters].map((letter, i) => {
    const w = widths[i], at = behind(layout, x + w / 2, first - i * DROP, depth);
    x += w;
    return { letter, x: at.x, w: w * at.k, top: at.y, front: -depth - (i % 2 ? FLAT : 0), back: -depth - DEPTH, k: at.k, storeys: storeys(i), door: door(i) };
  });
}

/** On a phone the name stands on two terraces, ASHI behind and above RWAD, in the same four columns. */
const COLUMNS = [6.4, 8, 6.4, 6.4], LOW = 12 + 3 * DROP, HIGH = LOW + 12.2;
export const STEPS: Record<Layout, Step[]> = {
  wide: row("wide", { letters: NAME, widths: [6.4, 6.4, 6.4, 4.8, 6.4, 8, 6.4, 6.4], first: 30.5, storeys: (i) => 7 - i }),
  tall: [
    ...row("tall", { letters: "ASHI", widths: COLUMNS, first: HIGH, depth: 10, door: (i) => LOW - i * DROP + 0.1 }),
    ...row("tall", { letters: "RWAD", widths: COLUMNS, first: LOW }),
  ],
};

/** How wide the name is. */
export const WIDTH: Record<Layout, number> = { wide: 51.2, tall: 27.2 };

/** Where the marble rests on a step: near the front, so there is room behind it for the small stairs. */
export const landing = (layout: Layout, i: number, radius: number): V3 => {
  const s = STEPS[layout][i];
  return [s.x, s.top + radius, s.front - 2.2];
};

/** The great arc: half a ring of stone. Its left edge, height and radius are drawn on the front plane. */
export interface Arc { x: number; R: number; depth: number; /** Height it stands at when it is seen behind the roofs. */ roof?: number }
export const ARC: Record<Layout, Arc> = {
  /** Far across the plaza, rising from behind the last two steps. Its foot begins where the second column of words does. */
  wide: { x: 46.15, R: 17.4, depth: 64 },
  tall: { x: 14.4, R: 5.8, depth: 90, roof: 25.6 },
};
/** The arc in the world: its middle, its inner and outer edge, and how thick it is. */
export function arcAt(layout: Layout, { x, R, depth, roof }: Arc = ARC[layout], distance?: number) {
  const c = behind(layout, x + R, roof ?? 0, depth, distance), outer = R * c.k, size = R / 13.8;
  return { x: c.x, y: (roof === undefined ? 2.4 * size : c.y) + outer, z: c.z, outer, inner: outer * 0.78, thick: 6 * size, size };
}
