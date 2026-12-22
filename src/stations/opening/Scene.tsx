"use client";
// The opening: eight walls that spell ASHIRWAD and fall like a staircase, the great arc further off,
// and a plaza between them for the long shadows.
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Building, Ground, Shade } from "@/engine/Building";
import type { Layout, StationProps } from "@/engine/contract";
import { unitPx } from "@/engine/frame";
import { distanceFor } from "@/engine/lens";
import { letterShapes } from "@/engine/letters";
import type { Mason } from "@/engine/mason";
import { along } from "@/engine/night";
import { paintIndex, type Paint } from "@/engine/palette";
import { toon } from "@/engine/toon";
import { RADIUS } from "@/engine/track";
import { world } from "@/engine/world";
import { BROW, CAP, CUT, DROP, FRAME, STEPS, WIDTH, behind, type Step } from "./plan";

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

function letterWall(m: Mason, s: Step, i: number, before: Step | null) {
  const { k, w } = s, glyph = letterShapes(s.letter, { width: "monument" }), size = CAP * k;
  const letter = glyph.shapes.map((g) => put(g, size, w / 2 - ((glyph.left + glyph.right) / 2) * size, s.top - (BROW + CAP) * k));
  const windows = Array.from({ length: s.storeys }, (_, n) => arch(w / 2, 5.2 + n * DROP, 0.36, 0.95));
  m.wall({
    at: [s.x, 0, s.front], size: [w, s.top, s.front - s.back], cut: CUT * k, paint: WALL[i],
    niches: [{ shapes: letter, paint: INLAY[i] }, { shapes: windows, paint: "door" }, { shapes: [arch(w / 2, s.door, 1.05, 2)], paint: "lamp" }],
  });
  // The way in: two steps up to the door.
  if (s.door < 1) {
    m.box({ at: [s.x, 0, s.front + 0.5], size: [1.9, 0.22, 1], paint: WALL[i] });
    m.box({ at: [s.x, 0, s.front + 0.3], size: [1.5, 0.45, 0.6], paint: WALL[i] });
  }
  // People get from roof to roof by a small stair behind the marble's landing place.
  if (before) {
    const rise = before.top - s.top, steps = Math.round(rise / 0.27), run = steps * 0.3;
    m.stairs({ at: [s.x - w / 2 + run / 2, s.top, s.back + 2.2], size: [run, rise, 2.4], steps, paint: WALL[i], turn: 180 });
  }
}

interface Arc {
  /** Its left edge and its radius, as drawn on the front plane. */
  x: number; R: number; depth: number;
  /** Height it stands at when it is seen behind the roofs. */
  roof?: number;
  /** How far away the camera really is on this screen. */
  distance: number;
}

/** The great arc: half a ring of sandstone with 24 parts, like the hours, standing on a double stair. */
function greatArc(m: Mason, layout: Layout, { x, R, depth, roof, distance }: Arc) {
  const c = behind(layout, x + R, roof ?? 0, depth, distance), s = R / 13.8, k = c.k, B = R * 0.22 * k, foot = roof === undefined ? 2.4 * s : c.y, thick = 6 * s;
  const at: [number, number, number] = [c.x, foot + R * k, c.z], front = c.z + thick / 2;
  m.arc({ at, inner: R * k - B, outer: R * k, from: 180, to: 360, depth: thick, paint: "sandstone", segments: 160 });
  for (let i = 1; i < 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24, long = i % 6 === 0, len = B * (long ? 0.56 : 0.26), mid = R * k - B * 0.1 - len / 2;
    const g = new THREE.BoxGeometry(len, (long ? 0.2 : 0.14) * k * Math.max(s, 0.6), 0.1).applyMatrix4(new THREE.Matrix4().makeRotationZ(a));
    m.add(g.translate(at[0] + Math.cos(a) * mid, at[1] + Math.sin(a) * mid, front + 0.02), "line");
  }
  if (roof !== undefined) return;
  // Its foot: two small stairs that meet on a landing, with a door between them.
  const w = 8.4 * s, h = 3.3 * s, run = 5.4 * s, d = thick + 2.4 * s, door = Math.max(1.2 * s, 0.9);
  m.wall({ at: [c.x, 0, front + 1.2 * s], size: [w, h, d], cut: 0.4 * s, paint: "sandstone", niches: [{ shapes: [arch(w / 2, 0.3 * s, door, Math.min(2.2, h - 0.5))], paint: "lamp" }] });
  for (const side of [-1, 1]) m.stairs({ at: [c.x + side * (w / 2 + run / 2), 0, front + 1.2 * s - d / 2], size: [run, h, d], steps: Math.round(11 * s), paint: "sandstone", turn: side < 0 ? 0 : 180 });
}

/** The short tail of the falling star. It is only there until the marble lands. */
function Tail({ station, layout }: StationProps) {
  const ref = useRef<THREE.Mesh>(null), { path, pace, notes } = layout === "tall" ? { ...station, ...station.tall } : station, lands = notes[0].at;
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    // A long thin triangle: as wide as the marble's shoulders, down to nothing.
    g.setAttribute("position", new THREE.Float32BufferAttribute([0, -0.5, 0, 1, 0, 0, 0, 0.5, 0], 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    g.setAttribute("paint", new THREE.Float32BufferAttribute(Array(3).fill(paintIndex("trail")), 1));
    return g;
  }, []);
  useFrame(() => {
    const m = ref.current, place = world.place;
    if (!m || !place) return;
    const u = place.segment.station.slug === station.slug ? place.u : 1;
    m.visible = u < lands;
    if (!m.visible) return;
    const [x, y, z] = along(path, pace ?? [], u), [x2, y2] = along(path, pace ?? [], lands);
    m.position.set(x, y, z - 0.4);
    m.rotation.z = Math.atan2(y - y2, x - x2);
    m.scale.set(8.5, RADIUS * 1.15, 1);
  }, 4);
  return <mesh ref={ref} geometry={geometry} material={toon} />;
}

/** Where the great arc stands: across the plaza when there is room beside the name, or else behind the roofs. */
function useArc(layout: Layout): Arc {
  const { width, height } = useThree((s) => s.size), unit = unitPx(layout, FRAME[layout].fit, width, height);
  const room = (width * 0.91) / unit - WIDTH[layout], beside = Math.floor(Math.min(13.8, (room - 2.4) / 2) * 5) / 5, distance = Math.round(distanceFor(unit, height));
  return useMemo(() => (beside >= 4 ? { x: WIDTH[layout] + 2.4, R: beside, depth: 64, distance } : { x: 14.4, R: 5.8, depth: 90, roof: 25.6, distance }), [layout, beside, distance]);
}

/** Evening climbs the walls: everything below a line that falls exactly like the steps do. */
const shade = (y: number, from = -2): [number, number][] => [[from, y - 0.335 * from], [320, y - 0.335 * 320], [320, -160], [from, -160]];
/** Morning light comes from the other side, so the shade does too. It stops short of the great arc. */
const morning = (foot: number, slope = 0.335): [number, number][] => [[foot, 0], [120, (120 - foot) * slope], [120, -160], [foot - 20, -160]];

export default function Scene({ station, layout }: StationProps) {
  const wide = layout === "wide", steps = STEPS[layout], arc = useArc(layout);
  return (
    <>
      <Ground />
      <Shade time={0} during={[0, 0.3]} outline={shade(wide ? 18.5 : 9.2)} />
      <Shade time={0.5} during={[0.3, 0.7]} outline={shade(wide ? 18.5 : 9.2, -160)} />
      <Shade time={1} during={[0.7, 1]} outline={morning(wide ? 31.8 : 17)} />
      {steps.map((s, i) => (
        <Building key={`${layout}${i}`} deps={[layout]} make={(m) => letterWall(m, s, i, i && (wide || i !== 4) ? steps[i - 1] : null)} />
      ))}
      <Building deps={[layout, arc]} make={(m) => greatArc(m, layout, arc)} />
      <Tail station={station} layout={layout} />
    </>
  );
}
