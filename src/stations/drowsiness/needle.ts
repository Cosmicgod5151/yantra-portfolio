// The needle: a heavy bar on a pivot that would like to say something else. It is pulled up like a tired arm,
// shivers, gives up, and falls back on its pillow. Plain sums, no three.js.
import { clamp, lerp } from "@/engine/math";

/** One try: when it starts (seconds), how far up it hopes to come (radians), and how long it can hold on. */
export interface Try { at: number; reach: number; hold: number }

/** How hard its own weight pulls it down, and how much of a fall the pillow gives back. */
const WEIGHT = 7.5, SOFT = 0.24;
export const STEP = 1 / 240;

export class Needle {
  /** How far it has risen from "drowsy", in radians. Half a turn would be "awake". */
  angle = 0;
  /** 0 to 1: how hard it is trying right now. */
  strain = 0;
  private speed = 0;
  private reach = 0;
  private left = 0;
  /** Runs when it falls back on the pillow, with how hard: 0 to 1. */
  onFall: ((force: number) => void) | null = null;

  try(reach: number, hold: number) { this.reach = reach; this.left = hold; }
  /** A twitch in its sleep. */
  twitch(by: number) { if (this.left <= 0 && this.angle < 0.02) this.speed += by; }
  step() {
    const up = this.left > 0;
    // Once it gives up, only its weight is left. Near the top it hangs there for a moment, and you hope.
    const pull = up ? 15 * (this.reach - this.angle) - 6.2 * this.speed : -WEIGHT * Math.cos(this.angle) - 0.2 * this.speed - (this.angle > 1.2 ? 0.5 : 0);
    this.left -= STEP;
    this.strain += ((up ? 1 : 0) - this.strain) * (up ? 0.03 : 0.012);
    this.speed += pull * STEP;
    this.angle += this.speed * STEP;
    if (this.angle > 0) return;
    this.angle = 0;
    if (this.speed < -0.5) this.onFall?.(clamp(-this.speed / 3.6));
    this.speed = this.speed < -0.35 ? -this.speed * SOFT : 0;
  }
  get resting() { return this.left <= 0 && this.angle === 0 && this.speed === 0; }
  /** What it looks like at a moment: it shivers while it strains. */
  seen(time: number) { return this.angle + 0.017 * this.strain * Math.sin(time * 54) * (0.6 + 0.4 * Math.sin(time * 17)); }
}

/** What it does on the marble's own way, worked out once, so it runs backwards too. */
export function rehearse(tries: Try[], seconds: number, every = 1 / 60) {
  const n = new Needle(), out = new Float32Array(Math.ceil(seconds / every) + 2), falls: { seconds: number; force: number }[] = [], todo = [...tries];
  let t = 0;
  n.onFall = (force) => falls.push({ seconds: t, force });
  for (let i = 0; i < out.length; i++) {
    out[i] = n.seen(t);
    for (; t < (i + 1) * every - 1e-9; t += STEP) {
      if (todo.length && t >= todo[0].at) { const { reach, hold } = todo.shift()!; n.try(reach, hold); }
      n.step();
    }
  }
  /** Its angle after so many seconds. */
  const at = (s: number) => { const x = clamp(s / every, 0, out.length - 1.001), i = Math.floor(x); return lerp(out[i], out[i + 1], x - i); };
  return { at, falls };
}
