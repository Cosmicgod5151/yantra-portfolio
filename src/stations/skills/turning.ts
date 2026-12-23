// What the visitor does here: turns a ring, or asks the shadow to go to a course.
// Shared by the page's controls and the 3D. Angles are in radians.
import { clip, touch } from "@/audio";
import { damp } from "@/engine/math";
import { signal } from "@/engine/signal";
import { world } from "@/engine/world";
import { pause } from "@/ui/run";

const FULL = Math.PI * 2;
/** The ring in hand, and the skill at the pointer on each ring. */
export const hand = signal(0);
export const picks = [signal(0), signal(0), signal(0)];
/** The course the shadow is on, and the one the visitor points at. */
export const passing = signal(0);
export const held = signal<number | null>(null);
/** Whether letting go gives the shadow back (a mouse, a focus), or the visitor's next scroll does (a button). */
let sticky = -1;

/** How the rings are drawn right now. Each follows its goal like something heavy. */
export const live = { goal: [0, 0, 0], angle: [0, 0, 0], speed: [0, 0, 0], out: [1, 0, 0], arms: [] as number[], swing: [] as number[], course: 0, taken: 0 };
let clock = -1;

/** Takes hold of a ring without turning it. */
export function take(ring: number) {
  if (hand.value === ring) return;
  pause();
  hand.set(ring);
  clip("latch", 0.18, 1.2);
  world.stir(1.5);
}
/** Turns a ring until skill i of n is at the pointer, the short way round. */
export function turnTo(ring: number, i: number, n: number, quiet = false) {
  const step = FULL / n, k = ((i % n) + n) % n;
  pause();
  hand.set(ring);
  live.goal[ring] = k * step + FULL * Math.round((live.goal[ring] - k * step) / FULL);
  if (picks[ring].value !== k) {
    picks[ring].set(k);
    clip("tick", 0.3, 0.9 + ring * 0.12);
    if (!quiet) touch({ voice: "brass", step: [4, 2, 0][ring], force: 0.3 });
  }
  world.stir(1.5);
}
/** While a ring is dragged it follows the hand, and the nearest mark is the one that counts. */
export function drag(ring: number, angle: number, n: number) {
  const step = FULL / n, i = Math.round(angle / step);
  turnTo(ring, i, n, true);
  live.goal[ring] = angle;
}

/** The shadow goes to a course and stays there. */
export function hold(i: number | null, keep = false) {
  if (i !== null) pause();
  sticky = i !== null && keep ? world.progress : -1;
  if (i !== null && held.value !== i) clip("tick", 0.16, 1.3);
  held.set(i);
  world.stir(2);
}

/** Once per frame, before anything is drawn. arms says for every arm whether it should stand out. */
export function step(arms: boolean[]) {
  const dt = Math.min(0.1, Math.max(0, world.clock - clock)), calm = world.still || world.reduced;
  clock = world.clock;
  if (sticky >= 0 && Math.abs(world.target - sticky) > 0.002) hold(null);
  const l = live, want = arms.map(Number);
  if (calm) {
    Object.assign(l, { angle: [...l.goal], speed: [0, 0, 0], out: [0, 1, 2].map((r) => Number(r === hand.value)), arms: want, swing: want.map(() => 0), course: held.value ?? l.course, taken: held.value === null ? 0 : 1 });
    return;
  }
  let busy = false;
  for (let t = dt; t > 1e-9; t -= 1 / 120) {
    const h = Math.min(t, 1 / 120);
    for (let r = 0; r < 3; r++) { l.speed[r] += (90 * (l.goal[r] - l.angle[r]) - 13 * l.speed[r]) * h; l.angle[r] += l.speed[r] * h; }
    want.forEach((w, i) => { l.swing[i] = (l.swing[i] ?? 0) + (70 * (w - (l.arms[i] ?? 0)) - 10 * (l.swing[i] ?? 0)) * h; l.arms[i] = (l.arms[i] ?? 0) + l.swing[i] * h; });
  }
  for (let r = 0; r < 3; r++) { l.out[r] = damp(l.out[r], Number(r === hand.value), 12, dt); busy ||= Math.abs(l.goal[r] - l.angle[r]) + Math.abs(l.speed[r]) > 1e-3; }
  if (held.value !== null) l.course = l.taken < 0.02 ? held.value : damp(l.course, held.value, 9, dt);
  const goal = held.value === null ? 0 : 1;
  l.taken = damp(l.taken, goal, 8, dt);
  if (Math.abs(l.taken - goal) < 1e-3) l.taken = goal;
  busy ||= want.some((w, i) => Math.abs(w - l.arms[i]) + Math.abs(l.swing[i]) > 1e-3) || l.taken !== goal || (held.value !== null && Math.abs(l.course - held.value) > 1e-3);
  if (busy) world.stir(0.1);
}
