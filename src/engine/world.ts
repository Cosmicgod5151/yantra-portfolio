// The one number. progress (0 to 1) decides the marble, sky, shadows, grains and camera.
// Scrolling, "Let it run" and tests all just set where progress should go.
import type { Layout, Station } from "./contract.ts";
import { clamp, damp } from "./math.ts";
import { Night, type Place } from "./night.ts";

type Listener = () => void;

class World {
  /** Where the visitor has asked to be. */
  target = 0;
  /** Where the world is now. It follows target with a little weight. */
  progress = 0;
  /** Change of progress per second, for the sound. */
  speed = 0;
  /** Seconds of real time, for things that answer a touch. Stands still in screenshots. */
  clock = 0;
  /** Set for screenshots and tests: no easing, no clock, so every picture is repeatable. */
  still = false;
  /** Forces a time of night, to judge one place in every light. Only for pictures. */
  time: number | null = null;
  reduced = false;
  /** Where words stand on screen, up to four boxes: left, top, right, bottom, -1 to 1. Stars are fainter there. */
  quiet: number[][] = [];
  night: Night | null = null;
  place: Place | null = null;
  /** True once the first picture is on screen. */
  ready = false;
  /** Glides the page to a point in the night, or goes there at once. Set by the scroll driver. */
  glide: ((progress: number, seconds: number) => void) | null = null;
  jump: ((progress: number) => void) | null = null;
  /** The station a visitor is on the way to, so it can load before the marble arrives. */
  heading: string | null = null;
  private stations: Station[] = [];
  private listeners = new Set<Listener>();
  /** Things still loading. Screenshots wait for zero. */
  loading = 0;
  /** The stations that stand in the world right now. */
  readonly standing = new Set<string>();
  /** Nothing is loading, and the station we are in and its neighbours are there. */
  get settled() {
    const here = this.place?.segment.index, all = this.night?.segments;
    return this.ready && this.loading === 0 && here !== undefined && !!all && [here - 1, here, here + 1].every((i) => !all[i] || this.standing.has(all[i].station.slug));
  }
  /** Numbers for the checks, filled in by the stage. */
  stats: (() => { calls: number; triangles: number }) | null = null;
  qualityName: (() => string) | null = null;
  /** Bumped whenever something other than progress changed and a new picture is needed. */
  changes = 0;

  setup(stations: Station[], layout: Layout) {
    this.stations = stations;
    this.night = new Night(stations, layout);
    this.place = this.night.locate(this.progress);
    this.touch();
  }
  get list() { return this.stations; }

  /** Called once per frame, before anything reads the world. */
  step(dt: number) {
    const before = this.progress;
    if (!this.still) this.clock += dt;
    if (this.still || this.reduced) this.progress = this.target;
    else {
      this.progress = damp(before, this.target, 9, dt);
      if (Math.abs(this.progress - this.target) < 1e-6) this.progress = this.target;
    }
    this.speed = dt > 0 ? (this.progress - before) / dt : 0;
    this.find();
    if (before !== this.progress) this.emit();
  }

  private find() {
    if (!this.night) return;
    this.place = this.night.locate(this.progress);
    if (this.time !== null) this.place.time = this.time;
  }

  /** Go straight to a point in the night. */
  seek(progress: number) {
    this.target = this.progress = clamp(progress);
    this.find();
    this.touch();
  }

  /** Counts a promise as loading until it is done. */
  wait<T>(p: Promise<T>) { this.loading++; return p.finally(() => { this.loading--; this.touch(); }); }
  /** Keep drawing for a moment, for things that swing or settle after a touch. */
  stir(seconds: number) { if (!this.still) this.awakeUntil = Math.max(this.awakeUntil, this.clock + seconds); this.touch(); }
  awakeUntil = 0;
  /** Ask for a new picture. */
  touch() { this.changes++; this.emit(); }
  /** Runs when progress or anything else visible changes. Never set React state here. */
  listen(fn: Listener) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private emit() { for (const fn of this.listeners) fn(); }
}

export const world = new World();
