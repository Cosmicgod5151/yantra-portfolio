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
  private busy = 0;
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
    const moved = progress - last, speed = dt > 0 ? Math.abs(moved) / dt : 0;
    this.last = progress;
    const scale = scaleAt(place.time);
    if (scale !== this.scale) sound.setScale((this.scale = scale));
    sound.setRoom(place.segment.station.room, when, first ? 0.05 : 1.2);

    // Notes: what the marble has just passed, in either direction. A long jump plays nothing on the way.
    if (moved && Math.abs(moved) < 0.03) {
      const [lo, hi] = moved > 0 ? [last, progress] : [progress, last];
      const passed = this.events.filter((e) => e.p > lo && e.p <= hi), hurry = clamp(1.15 - passed.length * 0.15, 0.35, 1);
      for (const e of passed.slice(0, 4)) sound.play({ ...e.note, force: (e.note.force ?? 0.7) * hurry, time: e.time, pan: eyes.pan(e.p) }, when);
    }

    // Air: how fast the grains are moving.
    const g = eyes.grains(progress), before = eyes.grains(last), rate = dt > 0 ? Math.abs(g.mix - before.mix) / dt : 0;
    this.flow = damp(this.flow, Math.min(1.4, rate * 2.6 + speed * 1.2), 7, dt);
    sound.setAir(this.flow < 0.004 ? 0 : Math.min(300, 230 * this.flow), g.height, g.pan, when);

    // Rolling: only where the track says it rolls.
    const s = place.segment, rolls = s.rolls.some(([a, b]) => place.u >= a && place.u <= b);
    const far = rolls && moved && Math.abs(moved) < 0.03 ? len3(sub3(this.night.marble(s, place.u), this.night.marble(s, clamp(place.u - moved / (s.end - s.start || 1))))) : 0;
    sound.setRoll(dt > 0 ? clamp(far / dt / 26) * 0.8 : 0, eyes.pan(progress), when);

    // The building hums while something moves. Crickets own the night, birds the dawn.
    this.busy = damp(this.busy, speed > 1e-5 ? 1 : 0, speed > 1e-5 ? 1.2 : 0.4, dt);
    sound.setBed("drone", 0.05 * this.busy * (1 - 0.35 * m.dawn), when, 0.4);
    sound.setBed("crickets", 0.085 * m.night ** 1.4, when);
    sound.setBed("birds", 0.1 * m.dawn ** 1.4, when);
  }
}
