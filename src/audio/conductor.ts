// Reads the one number and plays what it finds. The same code runs live and when recording,
// forwards and backwards. Scrolling itself makes no sound: only what touches something does.
import type { NoteEvent } from "../engine/contract.ts";
import { clamp, damp, len3, sub3 } from "../engine/math.ts";
import type { Night } from "../engine/night.ts";
import { mood } from "../engine/palette.ts";
import type { Sound } from "./engine.ts";
import { scaleAt, type ScaleName } from "./scales.ts";

/** What the 3D tells the sound. Both work for any progress, so recordings need no picture. */
export interface Eyes {
  /** Left or right of the marble on screen, -1 to 1. */
  pan(progress: number): number;
  /** How far the grains have travelled in all, and how high and on which side they are. */
  grains(progress: number): { mix: number; height: number; pan: number };
}
export const blind: Eyes = { pan: () => 0, grains: (p) => ({ mix: p * 8, height: 0.5, pan: 0 }) };

export class Conductor {
  private readonly night: Night;
  private readonly events: { p: number; note: NoteEvent; time: number }[] = [];
  private last: number | null = null;
  /** When the last note was played. */
  private hit = -9;
  private scale: ScaleName | null = null;
  private flow = 0;

  constructor(night: Night) {
    this.night = night;
    for (const s of night.segments) for (const note of s.notes) {
      const p = s.start + (s.end - s.start) * note.at;
      this.events.push({ p, note, time: night.locate(p).time });
    }
    this.events.sort((a, b) => a.p - b.p);
  }

  tick(sound: Sound, eyes: Eyes, progress: number, dt: number, when: number) {
    const place = this.night.locate(progress), m = mood(place.time), first = this.last === null, last = this.last ?? progress;
    // How far the marble has come since the last look, in seconds of the run. Half a second at once is a jump, and a jump is silent.
    const s = place.segment, moved = progress - last, far = (Math.abs(moved) * s.seconds) / (s.end - s.start || 1), jump = far >= 0.45, pace = dt > 0 ? far / dt : 0;
    this.last = progress;
    const scale = scaleAt(place.time);
    if (scale !== this.scale) sound.setScale((this.scale = scale));
    sound.setRoom(place.segment.station.room, when, first ? 0.05 : 1.2);

    // Notes: what the marble has just passed, in either direction. A long jump plays nothing on the way.
    if (moved && !jump) {
      const [lo, hi] = moved > 0 ? [last, progress] : [progress, last], passed = this.events.filter((e) => e.p > lo && e.p <= hi);
      // Faster than the run, the sooner a note follows the last one the softer it is, so a flick stays within 3 LU of the run's loudest note.
      const hurry = pace > 1.5 ? clamp(0.25 + 1.5 * (when - this.hit), 0.35, 1) : 1;
      for (const e of passed.slice(0, 4)) sound.play({ ...e.note, force: (e.note.force ?? 0.7) * hurry, time: e.time, pan: eyes.pan(e.p) }, when);
      if (passed.length) this.hit = when;
    }

    // Air: how fast the grains are moving. Where they rest, as in the opening's sky, scrolling is silent.
    const g = eyes.grains(progress), before = eyes.grains(last), rate = dt > 0 && !jump ? Math.abs(g.mix - before.mix) / dt : 0;
    this.flow = damp(this.flow, Math.min(1.4, rate * 2.6), 7, dt);
    sound.setAir(this.flow < 0.004 ? 0 : Math.min(300, 230 * this.flow), g.height, g.pan, when);

    // Rolling: only where the track says it rolls.
    const rolls = s.rolls.some(([a, b]) => place.u >= a && place.u <= b);
    const way = rolls && moved && !jump ? len3(sub3(this.night.marble(s, place.u), this.night.marble(s, clamp(place.u - moved / (s.end - s.start || 1))))) : 0;
    sound.setRoll(dt > 0 ? clamp(way / dt / 26) * 0.8 : 0, eyes.pan(progress), when);

    // Crickets own the night, birds the dawn.
    sound.setBed("crickets", 0.085 * m.night ** 1.4, when);
    sound.setBed("birds", 0.21 * m.dawn ** 1.4, when);
  }
}
