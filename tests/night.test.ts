import assert from "node:assert/strict";
import { test } from "node:test";
import type { Station, V3 } from "../src/engine/contract.ts";
import { len3, sub3 } from "../src/engine/math.ts";
import { Night, along, rolled, spans } from "../src/engine/night.ts";
import { Track, curve } from "../src/engine/track.ts";

const make = (slug: string, order: number, time: [number, number], path: V3[]): Station => ({
  slug, order, title: slug, oneLine: "", time, path, formation: "sky", camera: [], notes: [], room: "open", skills: [], claims: [], poster: "",
});
const all = [make("a", 1, [0, 0.2], [[0, 10, 0], [5, 8, 0]]), make("b", 2, [0.5, 0.8], [[1, 1, 1], [4, -2, 1]]), make("c", 3, [0.9, 1], [[0, 0, 0], [0, 3, 0]])];

test("the night is unbroken when stations are missing", () => {
  const n = new Night(all, "wide");
  assert.equal(n.segments[0].start, 0);
  assert.equal(n.segments.at(-1)!.end, 1);
  for (let i = 1; i < n.segments.length; i++) {
    assert.equal(n.segments[i].start, n.segments[i - 1].end);
    assert.equal(n.segments[i].time[0], n.segments[i - 1].time[1], "the time of night never jumps");
  }
});

test("the marble's track joins from station to station", () => {
  const n = new Night(all, "wide");
  for (let i = 1; i < n.segments.length; i++) {
    const out = n.marble(n.segments[i - 1], 1), into = n.marble(n.segments[i], 0);
    assert.ok(len3(sub3(out, into)) < 1e-9);
  }
});

test("spans match the night", () => {
  const n = new Night(all, "wide");
  spans(all).forEach((s, i) => { assert.ok(Math.abs(s.start - n.segments[i].start) < 1e-12); assert.ok(Math.abs(s.end - n.segments[i].end) < 1e-12); });
});

test("a hop rises, falls and lands where it should", () => {
  const t = new Track([0, 5, 0]).hop([4, 3, 0], 2, { voice: "stone", note: "A4" }).done();
  assert.deepEqual(t.path.at(-1)!.map((v) => Math.round(v * 1e6) / 1e6), [4, 3, 0]);
  assert.ok(Math.abs(Math.max(...t.path.map((p) => p[1])) - 7) < 0.02, "it rises 2 above the higher end");
  assert.equal(t.notes[0].at, 1);
  // Heavy: slowest at the top, fastest at the bottom.
  const speed = (u: number) => len3(sub3(along(t.path, t.pace, u + 0.01), along(t.path, t.pace, u - 0.01)));
  const top = t.pace[t.path.findIndex((p) => p[1] === Math.max(...t.path.map((q) => q[1])))];
  assert.ok(speed(0.97) > speed(top) * 1.5);
});

test("a roll goes through its points and is faster downhill", () => {
  const t = new Track([0, 6, 0]).roll([[4, 3, 0], [8, 0, 0], [14, 0, 0]], { seconds: 3 }).done();
  for (const p of [[4, 3, 0], [8, 0, 0], [14, 0, 0]] as V3[]) assert.ok(Math.min(...t.path.map((q) => len3(sub3(p, q)))) < 0.08);
  for (let i = 1; i < t.pace.length; i++) assert.ok(t.pace[i] >= t.pace[i - 1]);
});

test("a smooth line keeps its ends", () => {
  const p: V3[] = [[0, 0, 0], [3, 1, 0], [5, -2, 1], [9, 0, 0]], c = curve(p);
  assert.deepEqual(c[0], p[0]);
  assert.ok(len3(sub3(c.at(-1)!, p[3])) < 1e-6);
});

test("the marble rolls without slipping", () => {
  // One full turn after travelling the length of its edge.
  const r = 0.5, path: V3[] = Array.from({ length: 200 }, (_, i) => [(i / 199) * 2 * Math.PI * r, 0, 0]);
  const q = rolled(path, r);
  const dot = Math.abs(q[0] * q[199 * 4] + q[1] * q[199 * 4 + 1] + q[2] * q[199 * 4 + 2] + q[3] * q[199 * 4 + 3]);
  assert.ok(dot > 0.9999, `back to the same way up, got ${dot}`);
});

test("the marble keeps its turn from one station to the next", () => {
  const n = new Night(all, "wide");
  const a = n.turn(n.segments[0], 1, 0.6), b = n.turn(n.segments[1], 0, 0.6);
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-5));
});

test("landing sinks, comes back up and stays on the ground", () => {
  const t = new Track([0, 5, 0]).hop([2, 4, 0], 1).land({ voice: "stone", note: "A4" }).hop([4, 3, 0], 1).done(), low = Math.min(...t.path.map((p) => p[1]));
  assert.equal(t.notes.length, 1);
  assert.ok(low < 3.99 && t.path.some((p) => Math.abs(p[0] - 2) < 1e-9 && p[1] < 3.8), "it gives way under the marble");
});
