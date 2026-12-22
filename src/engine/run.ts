// "Let it run": the whole night without scrolling. Each station takes its own natural time.
import { clamp, lerp } from "./math.ts";
import type { Night, Segment } from "./night.ts";

/** Seconds a station takes: its own track's length, or its share of a three minute night. */
export const secondsOf = (s: Segment) => s.seconds;
export const runLength = (night: Night) => night.segments.reduce((sum, s) => sum + secondsOf(s), 0);

/** Progress after some seconds of running from the start. */
export function runAt(night: Night, seconds: number) {
  let left = seconds;
  for (const s of night.segments) {
    const all = secondsOf(s);
    if (left <= all) return lerp(s.start, s.end, clamp(left / all));
    left -= all;
  }
  return 1;
}
/** The other way round: how many seconds into the run a point is. */
export function runTime(night: Night, progress: number) {
  let sum = 0;
  for (const s of night.segments) {
    if (progress <= s.end) return sum + secondsOf(s) * clamp((progress - s.start) / (s.end - s.start || 1));
    sum += secondsOf(s);
  }
  return sum;
}
