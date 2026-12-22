"use client";
// The opening: eight walls that spell ASHIRWAD and fall like a staircase, the great arc further off,
// and a plaza between them for the long shadows.
import * as THREE from "three";
import { Building, Ground, Shade } from "@/engine/Building";
import type { Layout, StationProps } from "@/engine/contract";
import { letterShapes } from "@/engine/letters";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import { BROW, CAP, CUT, DROP, STEPS, behind, type Step } from "./plan";

const WALL: Paint[] = ["cobalt", "bone", "plum", "mint", "brick", "bone", "cobalt", "mint"];
const INLAY: Paint[] = ["marigold", "brick", "pink", "pine", "peach", "cobalt", "marigold", "pine"];

/** A copy of a shape, made bigger and moved. */
function put(s: THREE.Shape, k: number, x: number, y: number) {
  const move = (p: THREE.Vector2[]) => p.map((v) => new THREE.Vector2(v.x * k + x, v.y * k + y)), out = new THREE.Shape(move(s.getPoints(1)));
  out.holes.push(...s.holes.map((h) => new THREE.Path(move(h.getPoints(1)))));
  return out;
}
/** An arched opening: a doorway, or a slit when it is small. */
function arch(x: number, y: number, w: number, h: number) {
  const s = new THREE.Shape(), r = w / 2;
  s.moveTo(x - r, y); s.lineTo(x + r, y); s.lineTo(x + r, y + h - r); s.absarc(x, y + h - r, r, 0, Math.PI, false); s.lineTo(x - r, y);
  return s;
}

function letterWall(m: Mason, s: Step, i: number, before: Step | null, layout: Layout) {
  const { k, w } = s, glyph = letterShapes(s.letter, { width: "monument" }), size = CAP * k;
  const letter = glyph.shapes.map((g) => put(g, size, w / 2 - ((glyph.left + glyph.right) / 2) * size, s.top - (BROW + CAP) * k));
  const windows = Array.from({ length: s.storeys }, (_, n) => arch(w / 2, 5.2 + n * DROP.wide, 0.36, 0.95));
  m.wall({
    at: [s.x, 0, s.front], size: [w, s.top, s.front - s.back], cut: CUT * k, paint: WALL[i],
    niches: [{ shapes: letter, paint: INLAY[i] }, { shapes: windows, paint: "door" }, { shapes: [arch(w / 2, 0.45, 1.05, 2)], paint: "lamp" }],
  });
  // The way in: two steps up to the door.
  m.box({ at: [s.x, 0, s.front + 0.5], size: [1.9, 0.22, 1], paint: WALL[i] });
  m.box({ at: [s.x, 0, s.front + 0.3], size: [1.5, 0.45, 0.6], paint: WALL[i] });
  // People get from roof to roof by a small stair behind the marble's landing place.
  if (before) {
    const rise = before.top - s.top, steps = Math.round(rise / 0.27), run = steps * 0.3;
    m.stairs({ at: [s.x - w / 2 + run / 2, s.top, s.back + 2.2], size: [run, rise, 2.4], steps, paint: WALL[i], turn: 180 });
  }
}

/** The great arc: half a ring of sandstone with 24 parts, like the hours, standing on a double stair. */
function greatArc(m: Mason, layout: Layout) {
  const wide = layout === "wide", depth = wide ? 64 : 90, R = wide ? 14.2 : 5.4, B = R * 0.22;
  const c = behind(layout, wide ? 53.6 + R : 20.6, 0, depth), k = c.k, foot = wide ? 2.4 : behind(layout, 0, 29.4, depth).y, thick = 6 * (R / 14.2);
  const at: [number, number, number] = [c.x, foot + R * k, c.z];
  m.arc({ at, inner: (R - B) * k, outer: R * k, from: 180, to: 360, depth: thick, paint: "sandstone", segments: 160 });
  for (let i = 1; i < 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24, long = i % 6 === 0, len = B * (long ? 0.56 : 0.26) * k, mid = (R - B * 0.1) * k - len / 2;
    const g = new THREE.BoxGeometry(len, (long ? 0.2 : 0.14) * k, 0.1).applyMatrix4(new THREE.Matrix4().makeRotationZ(a));
    m.add(g.translate(at[0] + Math.cos(a) * mid, at[1] + Math.sin(a) * mid, at[2] + thick / 2 + 0.02), "line");
  }
  if (!wide) return;
  // Its foot: two small stairs meeting on a landing, with a door between them.
  const w = 8.4, h = 3.3, run = 5.4, front = c.z + thick / 2 + 1.2, d = thick + 2.4;
  m.wall({ at: [c.x, 0, front], size: [w, h, d], cut: 0.4, paint: "sandstone", niches: [{ shapes: [arch(w / 2, 0.3, 1.2, 2.2)], paint: "lamp" }] });
  for (const side of [-1, 1]) m.stairs({ at: [c.x + side * (w / 2 + run / 2), 0, front - d / 2], size: [run, h, d], steps: 11, paint: "sandstone", turn: side < 0 ? 0 : 180 });
}

/** The rest of the observatory, far away: a gnomon, a drum, a wall. One flat tone. */
function farAway(m: Mason, layout: Layout) {
  const k = behind(layout, 0, 0, 78).k, put = (x: number): [number, number, number] => [behind(layout, x, 0, 78).x, 0, -78];
  const box = (x: number, w: number, h: number) => m.box({ at: put(x), size: [w * k, h * k, 1], paint: "far" });
  m.wedge({ at: put(-1.6), size: [9 * k, 3.2 * k, 1], paint: "far" });
  box(60, 20, 0.9); box(54.4, 1.8, 2); 
  m.dome({ at: [put(58.6)[0], 0.9 * k, -78], radius: 1.1 * k, paint: "far" });
  m.wedge({ at: put(80.6), size: [8 * k, 3.8 * k, 1], paint: "far", turn: 180 });
  box(92, 36, 0.9); box(87.6, 1.4, 2); box(90, 1.4, 2);
}

export default function Scene({ layout }: StationProps) {
  const wide = layout === "wide", steps = STEPS[layout];
  return (
    <>
      <Ground />
      {wide && <Shade time={0} during={[0, 0.3]} outline={[[-2, 19.17], [320, 18.5 - 0.335 * 320], [320, -120], [-2, -120]]} />}
      {steps.map((s, i) => (
        <Building key={`${layout}${i}`} deps={[layout]} make={(m) => letterWall(m, s, i, i && (wide || i !== 4) ? steps[i - 1] : null, layout)} />
      ))}
      <Building deps={[layout]} make={(m) => greatArc(m, layout)} />
      {wide && new URLSearchParams(location.search).has("far") && <Building deps={[layout]} make={(m) => farAway(m, layout)} />}
    </>
  );
}
