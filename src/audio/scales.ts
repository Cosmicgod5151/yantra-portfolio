// The notes of the night. The scales borrow their notes from Hindustani music; nothing here performs a raga.
import { mood } from "../engine/palette.ts";

const NAMES: Record<string, number> = { C: 0, "C#": 1, Db: 1, D: 2, Eb: 3, "D#": 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, Ab: 8, "G#": 8, A: 9, Bb: 10, "A#": 10, B: 11 };

/** "A4" or "Eb5" as a number of half steps (A4 = 69). */
export function midi(note: string) {
  const m = /^([A-G](?:#|b)?)(-?\d)$/.exec(note);
  if (!m || NAMES[m[1]] === undefined) throw new Error(`Not a note: ${note}`);
  return NAMES[m[1]] + (Number(m[2]) + 1) * 12;
}
export const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Half steps above D. */
export const SCALES = {
  /** D Eb F# G# A B C#, as in Puriya Kalyan. */
  dusk: [0, 1, 4, 6, 7, 9, 11],
  /** D F G Bb C, as in Malkauns. */
  night: [0, 3, 5, 8, 10],
  /** D Eb F# G A B C, as in Ahir Bhairav. */
  dawn: [0, 1, 4, 5, 7, 9, 10],
};
export type ScaleName = keyof typeof SCALES;

export function scaleAt(time: number): ScaleName {
  const m = mood(time);
  return m.night >= 0.5 ? "night" : m.dawn >= 0.5 ? "dawn" : m.dusk >= m.dawn ? "dusk" : "dawn";
}
/** A step of the current scale as half steps. Step 0 is D4, and steps carry on into other octaves. */
export function stepNote(step: number, time: number) {
  const s = SCALES[scaleAt(time)], n = s.length, i = ((step % n) + n) % n;
  return 62 + s[i] + 12 * Math.floor(step / n);
}
