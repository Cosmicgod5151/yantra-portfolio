// Three quality levels, chosen at the start and lowered on their own if frames drop.
// Sharpness goes first, then the shadow, and the grains last.
import { signal } from "./signal";
import { world } from "./world";

export interface Quality { name: "high" | "medium" | "low"; dpr: number; shadow: number; grains: number }

const LADDER: Quality[] = [
  { name: "high", dpr: 2, shadow: 4096, grains: 17530 },
  { name: "high", dpr: 1.5, shadow: 4096, grains: 17530 },
  { name: "medium", dpr: 1.25, shadow: 2048, grains: 17530 },
  { name: "medium", dpr: 1, shadow: 2048, grains: 17530 },
  { name: "low", dpr: 1, shadow: 1024, grains: 12000 },
  { name: "low", dpr: 0.75, shadow: 1024, grains: 12000 },
];
let rung = 1;
export const quality = signal<Quality>(LADDER[1]);

export function setQuality(name: Quality["name"] | number) {
  rung = typeof name === "number" ? Math.min(Math.max(name, 0), LADDER.length - 1) : LADDER.findIndex((q) => q.name === name);
  quality.set(LADDER[rung]);
}

/** A first guess from the device. The frame counter corrects it. */
export function chooseQuality() {
  const phone = matchMedia("(pointer: coarse)").matches, cores = navigator.hardwareConcurrency || 4;
  setQuality(phone ? (cores >= 8 ? 2 : 3) : cores >= 8 ? 0 : 2);
}

let slow = 0, seen = 0, stalls = 0;
/** What to do when even the lowest level is hopeless: back to the still pictures. */
export const rescue: { now: (() => void) | null } = { now: null };
/** Call every drawn frame with its length in seconds. */
export function watchFrames(dt: number) {
  if (world.still || document.hidden) return;
  if (++seen < 20) return; // the first frames compile shaders
  // One long frame is a tab coming back. Many are a chip that can't keep up.
  if (dt > 0.25) {
    if (++stalls === 4) setQuality(LADDER.length - 1);
    if (stalls > 12) rescue.now?.();
    return;
  }
  stalls = Math.max(0, stalls - 0.2);
  slow = Math.max(0, slow + (dt > 1 / 42 ? 1 : -0.6));
  if (slow > 26 && rung < LADDER.length - 1) { slow = 0; seen = 0; setQuality(rung + 1); }
}
