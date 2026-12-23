// Draws the marble's path the way weight would: slow at the top, fast at the bottom.
// It is a curve, not a physics simulation, so it always works and can run backwards.
// Points are laid down at even steps of time, so the pace is right without extra work.
import type { NoteEvent, V3 } from "./contract.ts";
import { len3, lerp3, sub3 } from "./math.ts";

/** The marble's radius: a bit bigger than a doorway is wide. Every path is drawn for its middle. */
export const RADIUS = 0.95;

const DT = 1 / 90;
/** Heavier than life-size, so a stone marble this big still feels quick to watch. */
const G = 34;
/** How long stone gives way under the marble, and how far. */
export const GIVE = 0.17;
export const DEPTH = 0.34;

/**
 * How far a thing has sunk some seconds after the marble landed on it: down and back with the
 * marble, then a small shiver. Buildings use the same sum as the track, so the two never part.
 */
export function sink(seconds: number, depth = DEPTH) {
  if (seconds < 0 || seconds > 1.2) return 0;
  if (seconds < GIVE) return -depth * Math.sin((Math.PI * seconds) / GIVE);
  const t = seconds - GIVE;
  return depth * 0.3 * Math.exp(-6.5 * t) * Math.sin((Math.PI * t) / 0.13);
}

export interface Contact extends Omit<NoteEvent, "at"> { seconds: number }

export class Track {
  readonly points: V3[] = [];
  readonly times: number[] = [];
  readonly contacts: Contact[] = [];
  readonly rolls: [number, number][] = [];
  seconds = 0;

  constructor(start: V3) { this.points.push(start); this.times.push(0); }
  get here() { return this.points[this.points.length - 1]; }

  private put(p: V3, dt: number) { this.seconds += dt; this.points.push(p); this.times.push(this.seconds); }
  /** Marks a touch at this moment. */
  touch(note: Omit<NoteEvent, "at">) { this.contacts.push({ ...note, seconds: this.seconds }); return this; }
  wait(seconds: number) { this.put(this.here, seconds); return this; }

  /** A thrown path: up over the top and down onto a point. height is how far it rises above the higher end. */
  hop(to: V3, height: number, note?: Omit<NoteEvent, "at">) {
    const a = this.here, top = Math.max(a[1], to[1]) + height;
    const t1 = Math.sqrt((2 * (top - a[1])) / G), t2 = Math.sqrt((2 * (top - to[1])) / G), all = t1 + t2, n = Math.max(2, Math.round(all / DT));
    for (let i = 1; i <= n; i++) {
      const t = (all * i) / n, f = i / n;
      this.put([a[0] + (to[0] - a[0]) * f, top - 0.5 * G * (t - t1) ** 2, a[2] + (to[2] - a[2]) * f], all / n);
    }
    return note ? this.touch(note) : this;
  }

  /** A hop that takes an exact time: the tune sets the time, gravity sets the height. */
  leap(to: V3, seconds: number) {
    const a = this.here, up = Math.max(0, (to[1] - a[1]) / seconds + (G * seconds) / 2);
    return this.hop(to, a[1] + (up * up) / (2 * G) - Math.max(a[1], to[1]));
  }

  /** Lands: the thing it hits gives way a little and sends it on. Plays the note at the first touch. */
  land(note: Omit<NoteEvent, "at">, depth = DEPTH) {
    this.touch(note);
    const [x, y, z] = this.here, n = Math.round(GIVE / DT);
    for (let i = 1; i <= n; i++) this.put([x, y + sink((GIVE * i) / n - 1e-6, depth), z], GIVE / n);
    return this;
  }

  /** Falls in a straight line, faster and faster, like the star. */
  fall(to: V3, seconds: number, note?: Omit<NoteEvent, "at">) {
    const a = this.here, n = Math.round(seconds / DT);
    for (let i = 1; i <= n; i++) this.put(lerp3(a, to, (i / n) ** 1.7), seconds / n);
    return note ? this.touch(note) : this;
  }

  /**
   * Rolls through points along a smooth curve. Speed follows the slope: downhill faster, uphill slower.
   * pull says how strongly: 1 / 40 for a gentle channel, 1 / 1.4 for a ball rolling freely in a bowl or an arc.
   * Without seconds it takes the time its speed gives it.
   */
  roll(through: V3[], { seconds, enter = 1, leave, pull = 1 / 40 }: { seconds?: number; enter?: number; leave?: number; pull?: number }) {
    const began = this.seconds;
    const line = curve([this.here, ...through]), top = Math.max(...line.map((p) => p[1]));
    const length = [0], cost = [0];
    for (let i = 1; i < line.length; i++) length.push(length[i - 1] + len3(sub3(line[i], line[i - 1])));
    const all = length[length.length - 1];
    for (let i = 1; i < line.length; i++) {
      const f = length[i] / all, base = enter + ((leave ?? enter) - enter) * f;
      const speed = Math.sqrt(Math.max(0.05, base * base + 2 * G * pull * (top - (line[i][1] + line[i - 1][1]) / 2)));
      cost.push(cost[i - 1] + (length[i] - length[i - 1]) / speed);
    }
    const total = cost[cost.length - 1], time = seconds ?? total, n = Math.max(2, Math.round(time / DT));
    for (let i = 1, k = 0; i <= n; i++) {
      const c = (total * i) / n;
      while (k < cost.length - 2 && cost[k + 1] < c) k++;
      this.put(lerp3(line[k], line[k + 1], Math.min(1, (c - cost[k]) / (cost[k + 1] - cost[k] || 1e-9))), time / n);
    }
    this.rolls.push([began, this.seconds]);
    return this;
  }

  /** The finished track, for a station's path, pace, notes and rolls. */
  done() {
    const all = this.seconds || 1;
    return { path: this.points, pace: this.times.map((t) => t / all), seconds: this.seconds, notes: this.contacts.map(({ seconds, ...n }): NoteEvent => ({ ...n, at: seconds / all })),
      rolls: this.rolls.map(([a, b]): [number, number] => [a / all, b / all]) };
  }
}

/** A smooth line through every point (centripetal Catmull-Rom), finely sampled. */
export function curve(p: V3[], step = 0.12): V3[] {
  if (p.length < 3) return Array.from({ length: 65 }, (_, i) => lerp3(p[0], p[1], i / 64));
  const out: V3[] = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const b = p[i], c = p[i + 1], a = p[i - 1] ?? mirror(c, b), d = p[i + 2] ?? mirror(b, c);
    const k = (m: V3, n: V3) => Math.max(1e-4, Math.sqrt(len3(sub3(n, m)))), t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d);
    const n = Math.max(4, Math.ceil(len3(sub3(c, b)) / step));
    for (let j = 1; j <= n; j++) {
      const t = t1 + ((t2 - t1) * j) / n, on = (m: V3, o: V3, u: number, v: number) => lerp3(m, o, (t - u) / (v - u));
      const a1 = on(a, b, 0, t1), a2 = on(b, c, t1, t2), a3 = on(c, d, t2, t3);
      out.push(on(on(a1, a2, 0, t2), on(a2, a3, t1, t3), t1, t2));
    }
  }
  return out;
}
const mirror = (far: V3, near: V3): V3 => [near[0] * 2 - far[0], near[1] * 2 - far[1], near[2] * 2 - far[2]];
