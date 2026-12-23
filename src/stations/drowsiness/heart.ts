// The visitor sets a pulse, the marble beats it on its drum, and the needle has to answer.
// Shared by the page's control and the 3D.
import { clip, touch } from "@/audio";
import { lerp } from "@/engine/math";
import { signal } from "@/engine/signal";
import { world } from "@/engine/world";
import { pause } from "@/ui/run";
import { Needle, STEP } from "./needle";
import { JOURNEY, SCRIPT } from "./plan";

/** The pulse, 0 slow to 1 fast. It has no unit: this is an illustration, not a measurement. */
export const pulse = signal(0.5);
/** Seconds from beat to beat, for the drawing only. */
const period = (v: number) => lerp(1.24, 0.47, v);
/** Falling and rising again takes its time, so a slow heart jumps high and a fast one only a little. */
const HOP = 34 / 8;
/** Lub, dub: where in a beat the second, smaller knock comes. */
const DUB = 0.31;

export const heart = {
  /** How high the marble is above its drum because of the visitor. */
  up: 0,
  /** Seconds since its last knock. */
  since: 99,
  /** The pulse as it is drawn: it follows the control with a little weight. */
  shown: 0.5,
};
const needle = new Needle();
let clock = -1, phase = 0, left = 0;
// It always falls on the same note, whatever the pulse was.
needle.onFall = (force) => {
  clip("thud", 0.05 + 0.13 * force, 1.25, 0.25);
  if (force > 0.3) touch({ voice: "wood", step: -5, force: 0.25 + 0.3 * force, pan: 0.25 });
};

function knock(lub: boolean) {
  heart.since = 0;
  needle.twitch(0.55);
  clip("thud", lub ? 0.075 : 0.045, lub ? 1.7 : 2);
}
/** Sets the pulse. It is the visitor's marble now, so a night that runs by itself stops here. */
export function give(v: number) {
  if (v === pulse.value) return;
  pause();
  pulse.set(v);
  needle.try(lerp(0.2, 1.47, v ** 0.8), 1.25 + 0.3 * v);
  if (!left) { phase = 0; knock(true); }
  left = Math.round(lerp(4, 9, v));
  world.stir(0.2);
}

/** Once per frame, before anything is drawn. */
export function live() {
  const dt = Math.min(0.1, Math.max(0, world.clock - clock));
  clock = world.clock;
  // In a still picture everything has already happened, and it says what it always says.
  if (world.still || world.reduced) { Object.assign(heart, { up: 0, since: 99, shown: pulse.value }); left = 0; return; }
  const every = period(pulse.value);
  for (let rest = dt; rest > 1e-9; rest -= STEP) {
    const h = Math.min(rest, STEP), before = phase;
    heart.shown += (pulse.value - heart.shown) * (1 - Math.exp(-9 * h));
    heart.since += h;
    needle.step();
    if (!left) continue;
    phase += h / every;
    if (before < DUB && phase >= DUB) knock(false);
    if (phase >= 1) { left--; phase = left ? phase - 1 : 0; knock(true); }
  }
  // A small hop, then a long one.
  const long = every * (phase < DUB ? DUB : 1 - DUB), f = phase < DUB ? phase / DUB : (phase - DUB) / (1 - DUB);
  heart.up = left ? HOP * long * long * 4 * f * (1 - f) : 0;
  if (left || !needle.resting || Math.abs(heart.shown - pulse.value) > 1e-3 || heart.since < 1.2) world.stir(0.1);
}
/** How far the needle has risen at a point of the marble's way. */
export const risen = (u: number) => Math.max(SCRIPT.at(u * JOURNEY.seconds), world.still || world.reduced ? 0 : needle.seen(world.clock));
