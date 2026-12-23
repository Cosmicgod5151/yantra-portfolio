"use client";
// "Drop the marble" and "Let it run". Both move the one number at the machine's own speed.
// Only "Drop the marble" turns the sound on. "Let it run" leaves it as the visitor has it.
// Any scroll, touch or arrow key from the visitor takes over at once.
import { coming, startUnlessMuted } from "@/audio";
import { runAt, runLength, runTime } from "@/engine/run";
import { signal } from "@/engine/signal";
import { world } from "@/engine/world";
import { door } from "./door";

export const running = signal(false);
let seconds = 0, until = 1;
/** How long the star may still wait for the sound, so its first note is never late or lost. */
let patience = 0;

/** A press that came before the 3D did is kept, and carried out as soon as it stands. */
function whenReady(act: () => void) {
  const off = world.listen(() => { if (world.ready && world.night) { off(); act(); } });
}

/** Runs from here, or from the start if the night is over. to is the progress to stop at. */
export function run(to = 1) {
  if (world.reduced) return;
  if (!world.night || !world.ready) return whenReady(() => run(to));
  if (world.progress >= 0.9995) world.jump?.(0);
  seconds = runTime(world.night, world.progress >= 0.9995 ? 0 : world.progress);
  patience = seconds < 0.5 ? 1.5 : 0;
  until = to;
  running.set(true);
}
export const pause = () => running.set(false);

/** The star falls and hops down the name. Then the night is the visitor's again. */
export function drop() {
  startUnlessMuted();
  // With reduced motion nothing travels: the letters play the tune where they stand.
  if (world.reduced) { dispatchEvent(new Event("play-tune")); return; }
  if (!world.night || !world.ready) return whenReady(drop);
  world.jump?.(0);
  seconds = 0;
  patience = 1.5;
  // Its last hop leads down to the first project's words, so nobody is left looking at an empty terrace.
  until = world.night.segments[1] ? door({ slug: world.night.segments[1].station.slug, start: world.night.segments[1].start, end: world.night.segments[1].end }) : 1;
  running.set(true);
  startUnlessMuted();
}

/** Once per frame, from the scroll driver. Returns where the marble should be, or null when the visitor is in charge. */
export function runStep(dt: number): number | null {
  if (!running.value || !world.night) return null;
  if ((patience -= dt) > 0 && coming()) return runAt(world.night, seconds);
  patience = 0;
  seconds += dt;
  const p = Math.min(until, runAt(world.night, seconds));
  if (p >= until || seconds >= runLength(world.night)) running.set(false);
  return p;
}
