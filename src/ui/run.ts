"use client";
// "Drop the marble" and "Let it run". Both move the one number at the machine's own speed.
// Any scroll, touch or arrow key from the visitor takes over at once.
import { startUnlessMuted } from "@/audio";
import { runAt, runLength, runTime } from "@/engine/run";
import { signal } from "@/engine/signal";
import { world } from "@/engine/world";

export const running = signal(false);
let seconds = 0, until = 1;

/** Runs from here, or from the start if the night is over. to is the progress to stop at. */
export function run(to = 1) {
  if (!world.night || world.reduced) return;
  if (world.progress >= 0.9995) world.jump?.(0);
  seconds = runTime(world.night, world.progress >= 0.9995 ? 0 : world.progress);
  until = to;
  running.set(true);
  startUnlessMuted();
}
export const pause = () => running.set(false);

/** The star falls and hops down the name. Then the night is the visitor's again. */
export function drop() {
  startUnlessMuted();
  // With reduced motion nothing travels: the letters play the tune where they stand.
  if (world.reduced) { dispatchEvent(new Event("play-tune")); return; }
  world.jump?.(0);
  if (!world.night) return;
  seconds = 0;
  until = world.night.segments[0].end;
  running.set(true);
  startUnlessMuted();
}

/** Once per frame, from the scroll driver. Returns where the marble should be, or null when the visitor is in charge. */
export function runStep(dt: number): number | null {
  if (!running.value || !world.night) return null;
  seconds += dt;
  const p = Math.min(until, runAt(world.night, seconds));
  if (p >= until || seconds >= runLength(world.night)) running.set(false);
  return p;
}
