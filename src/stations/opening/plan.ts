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

export const WIDE = row("ASHIRWAD", [0, 0, 0], (i) => 30 - i * 2.42);

/** The great arc: the middle of its circle, its size, and how far it is sunk into its base. */
export const ARC = {
  wide: { x: 70, y: 14.2, z: -25, r: 12.2, thick: 3, depth: 5 },
};

/** The flat place on top where the marble lands: the middle of its floor. */
export function landing({ letter, x, y, z, w, h, d }: Plot): V3 {
  const at = { A: w / 2, S: w * 0.55, H: 1.33, I: w / 2, R: 2, W: w / 2, D: 2 }[letter]!;
  return [x + at, y + h, z - (letter === "W" ? 2.5 : 0) - d / 2];
}
