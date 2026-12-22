import type { V3 } from "./contract.ts";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** 0 before a, 1 after b, with a soft start and end. */
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a || 1e-9));
  return t * t * (3 - 2 * t);
};
/** 0 before a, 1 after b, in a straight line. */
export const ramp = (a: number, b: number, v: number) => clamp((v - a) / (b - a || 1e-9));
/** Moves a towards b the same way at any frame rate. */
export const damp = (a: number, b: number, speed: number, dt: number) => lerp(a, b, 1 - Math.exp(-speed * dt));

export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);

/** The same "random" numbers every time. */
export function randomFrom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Index of the last entry that is not after v, in a rising list. */
export function find(list: ArrayLike<number>, v: number) {
  let lo = 0, hi = list.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (list[mid] <= v) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
