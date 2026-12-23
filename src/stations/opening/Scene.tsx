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
import { ARC, BROW, CAP, CUT, DROP, FRAME, STEPS, WIDTH, arcAt, type Arc, type Step } from "./plan";

const WALL: Paint[] = ["cobalt", "bone", "plum", "mint", "brick", "bone", "cobalt", "mint"];
const INLAY: Paint[] = ["marigold", "brick", "pink", "pine", "peach", "cobalt", "marigold", "pine"];

/** On these walls one window, counted from the bottom, is already lit at dusk. */
const EARLY: Record<number, number> = { 0: 3, 2: 1, 4: 0 };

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
  const window = (n: number) => arch(w / 2, 5.2 + n * DROP, 0.36, 0.95), floors = Array.from({ length: s.storeys }, (_, n) => n);
  m.wall({
    at: [s.x, 0, s.front], size: [w, s.top, s.front - s.back], cut: CUT * k, paint: WALL[i],
    niches: [{ shapes: letter, paint: INLAY[i] }, { shapes: floors.filter((n) => n !== EARLY[i]).map(window), paint: "door" }, { shapes: [arch(w / 2, s.door, 1.05, 2), ...floors.filter((n) => n === EARLY[i]).map(window)], paint: "lamp" }],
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

/** The great arc: half a ring of sandstone with 24 parts, like the hours, standing on a double stair. */
function greatArc(m: Mason, layout: Layout, arc: Arc, distance?: number) {
  const { x, y, z, outer, inner, thick, size } = arcAt(layout, arc, distance), B = outer - inner, front = z + thick / 2;
  m.arc({ at: [x, y, z], inner, outer, from: 180, to: 360, depth: thick, paint: "sandstone", segments: 160 });
  for (let i = 1; i < 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24, long = i % 6 === 0, len = B * (long ? 0.56 : 0.26), mid = outer - B * 0.1 - len / 2;
    const g = new THREE.BoxGeometry(len, (long ? 0.24 : 0.17) * Math.max(size, 0.6), 0.1).applyMatrix4(new THREE.Matrix4().makeRotationZ(a));
    m.add(g.translate(x + Math.cos(a) * mid, y + Math.sin(a) * mid, front + 0.02), "line");
  }
  if (arc.roof !== undefined) return;
  // Its foot: two small stairs that meet on a landing, with a door between them.
  const w = 8.4 * size, h = 3.3 * size, run = 5.4 * size, d = thick + 2.4 * size, face = front + 1.2 * size;
  m.wall({ at: [x, 0, face], size: [w, h, d], cut: 0.4 * size, paint: "cobalt", niches: [{ shapes: [arch(w / 2, 0.3 * size, 1.2 * size, 2.2 * size)], paint: "lamp" }] });
  for (const side of [-1, 1]) m.stairs({ at: [x + side * (w / 2 + run / 2), 0, face - d / 2], size: [run, h, d], steps: Math.round(11 * size), paint: "cobalt", turn: side < 0 ? 0 : 180 });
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

/** On a tall screen with room beside the name, such as a tablet, the arc comes down from behind the roofs onto the plaza. */
function useArc(layout: Layout): [Arc, number?] {
  const { width, height } = useThree((s) => s.size), unit = unitPx(layout, FRAME[layout].fit, width, height);
  const room = (width * 0.91) / unit - WIDTH[layout], R = Math.floor(((room - 2.4) / 2) * 5) / 5, distance = Math.round(distanceFor(unit, height));
  return useMemo(() => (layout === "tall" && R >= 4 ? [{ x: WIDTH.tall + 2.4, R: Math.min(R, 13.8), depth: 64 }, distance] : [ARC[layout]]), [layout, R, distance]);
}

/** Evening climbs the walls: everything below a line that falls exactly like the steps do. */
const shade = (y: number, from = -2): [number, number][] => [[from, y - 0.335 * from], [320, y - 0.335 * 320], [320, -160], [from, -160]];
/** Morning light comes from the other side, so the shade does too: a wedge that leaves the great arc and the words in the light. */
const morning = (foot: number): [number, number][] => [[foot, 0], [120, (120 - foot) * 0.335], [120, (foot - 120) * 0.28]];

export default function Scene({ station, layout }: StationProps) {
  const wide = layout === "wide", steps = STEPS[layout], [arc, distance] = useArc(layout);
  return (
    <>
      <Ground />
      <Shade time={0} during={[0, 0.3]} outline={shade(wide ? 18.5 : 9.2)} />
      <Shade time={0.5} during={[0.3, 0.7]} outline={shade(wide ? 18.5 : 9.2, -160)} />
      <Shade time={1} during={[0.7, 1]} outline={morning(wide ? 31.8 : 17)} />
      {steps.map((s, i) => (
        <Building key={`${layout}${i}`} deps={[layout]} make={(m) => letterWall(m, s, i, i && (wide || i !== 4) ? steps[i - 1] : null)} />
      ))}
      <Building deps={[layout, arc, distance]} make={(m) => greatArc(m, layout, arc, distance)} />
      <Tail station={station} layout={layout} />
    </>
  );
}
