// Where everything in the opening stands. Plain numbers, no three.js, so the words can load first.
import type { V3 } from "@/engine/contract";

/** A building's site: x and z of its front left corner, the floor it stands on, then width, height and depth. */
export interface Plot { letter: string; x: number; y: number; z: number; w: number; h: number; d: number }

/** Width, depth and the alley to the next building. */
const SIZE: Record<string, [w: number, d: number, alley: number]> = {
  A: [9.6, 4.2, 0.1], S: [7.5, 4.4, 0.6], H: [8.6, 4.2, 0.6], I: [5, 5, 0.6], R: [8.4, 4.4, 0.3], W: [10.4, 2.6, 0.1], D: [8.4, 4.6, 0],
};
function row(letters: string, [x, y, z]: V3, height: (i: number) => number): Plot[] {
  return [...letters].map((letter, i) => {
    const [w, d, alley] = SIZE[letter], p = { letter, x, y, z, w: letter === "A" && height(i) < 20 ? 8.8 : w, h: height(i), d };
    x += p.w + alley;
    return p;
  });
}

/** On a phone the name stands on two plazas, one above the other, with a flight of giant steps between them. */
export const PLAZA = { high: 7.2, edge: -11, steps: 8, tread: 1.3 };

export const PLOTS = {
  wide: row("ASHIRWAD", [0, 0, 0], (i) => 30 - i * 2.42),
  tall: [...row("ASHI", [-16.6, PLAZA.high, -36], (i) => 21 - i * 1.6), ...row("RWAD", [0, 0, 0], (i) => 14.8 - i * 1.6)],
};

/** The great arc: the middle of its circle, its radius, and how thick and deep the ring is. On a phone it stands far off. */
export const ARC = {
  wide: { x: 69.4, y: 14.2, z: -28, r: 12.2, thick: 3, depth: 5 },
  tall: { x: 13.8, y: 12.5, z: -53, r: 4.1, thick: 1.05, depth: 1.7 },
  /** The same arc on a phone once the marble gets there. */
  near: { x: 56, y: 14.2, z: -12, r: 12.2, thick: 3, depth: 5 },
};
/** Where the channel catches the marble after its jump off the arc: its start and the height of the marble's middle. */
export const CATCH = { wide: { x: ARC.wide.x + 19, y: 3.2, z: ARC.wide.z }, near: { x: ARC.near.x + 19, y: 3.2, z: ARC.near.z } };
/** How far a letter sinks when the marble lands on it. */
export const GIVE_WAY = 0.75;

/** The flat place on top where the marble lands: the middle of its floor. */
export function landing({ letter, x, y, z, w, h, d }: Plot): V3 {
  const at = { A: w / 2, S: w * 0.55, H: 1.33, I: w / 2, R: 2, W: w / 2, D: 2 }[letter]!;
  return [x + at, y + h, z - (letter === "W" ? 1.75 : 0) - d / 2];
}
