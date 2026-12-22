import assert from "node:assert/strict";
import { test } from "node:test";
import { SCALES, hz, midi, scaleAt, stepNote } from "../src/audio/scales.ts";
import type { Station, V3 } from "../src/engine/contract.ts";
import { Night } from "../src/engine/night.ts";
import { runAt, runLength, runTime } from "../src/engine/run.ts";

test("the theme is his name in German note names", () => {
  // A, Es, H, then home to D: 440, 622.25, 493.88 and 587.33 Hz.
  assert.deepEqual(["A4", "Eb5", "B4", "D5"].map((n) => Math.round(hz(midi(n)) * 100) / 100), [440, 622.25, 493.88, 587.33]);
});

test("the scales use the notes in the spec", () => {
  const names = ["D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B", "C", "C#"];
  assert.equal(SCALES.dusk.map((s) => names[s]).join(" "), "D Eb F# G# A B C#");
  assert.equal(SCALES.night.map((s) => names[s]).join(" "), "D F G Bb C");
  assert.equal(SCALES.dawn.map((s) => names[s]).join(" "), "D Eb F# G A B C");
});

test("steps climb through octaves and home is always D", () => {
  for (const time of [0, 0.5, 1]) {
    const n = SCALES[scaleAt(time)].length;
    assert.equal(stepNote(0, time), midi("D4"));
    assert.equal(stepNote(n, time), midi("D5"));
    assert.equal(stepNote(-n, time), midi("D3"));
    for (let i = -6; i < 12; i++) assert.ok(stepNote(i + 1, time) > stepNote(i, time));
  }
  assert.equal(scaleAt(0.05), "dusk");
  assert.equal(scaleAt(0.5), "night");
  assert.equal(scaleAt(0.95), "dawn");
});

test("running by itself covers the whole night and can be picked up anywhere", () => {
  const s = (slug: string, order: number, time: [number, number], seconds: number): Station => ({ slug, order, title: slug, oneLine: "", time, seconds, path: [[0, 0, 0], [1, 0, 0]] as V3[], formation: "sky", camera: [], notes: [], room: "open", skills: [], claims: [], poster: "" });
  const n = new Night([s("a", 1, [0, 0.1], 14), s("b", 2, [0.1, 0.4], 50), s("c", 3, [0.9, 1], 12)], "wide");
  assert.equal(runLength(n), 76);
  assert.equal(runAt(n, 0), 0);
  assert.equal(runAt(n, 76), 1);
  for (const t of [3, 14, 30, 63.9, 70]) assert.ok(Math.abs(runTime(n, runAt(n, t)) - t) < 1e-6);
});
