"use client";
// Draws the five ready-made instruments. The other half, plans.ts, moves the marble through them.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { StationProps } from "@/engine/contract";
import { Building, Terrace } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";
import { RADIUS, sink } from "@/engine/track";
import { world } from "@/engine/world";
import { handOf } from "./hand";
import { ARC, BOWL, DIAL, FLOOR, OUT, TOWERS, WAY_IN, X, landings, outFrom, type Instrument } from "./plans";

/** The way in, the ground and the way out: the same for every instrument. */
export function Setting({ from = X + 26 }: { from?: number }) {
  return (
    <>
      <Terrace from={36} to={OUT.to + 2.5} y={FLOOR} front={46} />
      <Building deps={[from]} make={(m) => {
        m.aqueduct({ points: WAY_IN, radius: RADIUS, ground: FLOOR, paint: "sandstone", span: 8, thick: 2.4 });
        const { to, y } = OUT, long = to - from;
        m.channel({ points: [[from - 1, y + 0.2, 0], [from + 6, y - 0.1, 0], [to, y - 0.3, 0]], radius: RADIUS, paint: "sandstone" });
        m.box({ at: [from + long / 2 - 0.5, FLOOR, 0], size: [long + 1, y - FLOOR - RADIUS - 0.4, 2.4], paint: "sandstone" });
        m.box({ at: [from + long / 2 - 0.5, FLOOR, 0], size: [long + 2, 0.5, 3.8], paint: "brick" });
        for (let i = 0; i < 3; i++) m.door({ at: [from + 2 + i * 4.4, FLOOR + 0.5, 1.2], size: [0.6, 1.1] });
      }} />
    </>
  );
}

/** People-sized openings: doors at the foot, slits above. Lit ones say somebody is in. */
function openings(m: Mason, x: number, z: number, y: number, w: number, h: number, paint: Paint) {
  const n = Math.max(1, Math.round(w / 3.4));
  for (let i = 0; i < n; i++) {
    const at = x + (w * (i + 0.5)) / n;
    m.box({ at: [at, y, z + 0.35], size: [1.9, 0.28, 0.7], paint }).door({ at: [at, y, z], size: [1, 2.1] });
    for (let k = 0; k < Math.floor((h - 4) / 3); k++) m.add(new THREE.PlaneGeometry(0.34, 1.2).translate(at, y + 4 + k * 3, z + 0.02), (i + k * 2) % 3 ? "ink" : "door");
  }
}

function arc(m: Mason, paint: Paint) {
  const { y, r, thick } = ARC, depth = 5;
  m.arc({ at: [X, y, 0], inner: r - thick, outer: r, from: 180, to: 360, depth, paint: "sandstone", segments: 120 });
  for (let i = 1; i < 24; i++) {
    const a = Math.PI + (Math.PI * i) / 24, long = i % 6 ? 0.85 : 2, at = r - 0.4 - long / 2;
    m.add(new THREE.PlaneGeometry(long, i % 6 ? 0.17 : 0.26).rotateZ(a).translate(X + Math.cos(a) * at, y + Math.sin(a) * at, depth / 2 + 0.03), "line");
  }
  const step = (y - FLOOR - r + 1.2) / 2;
  m.box({ at: [X, FLOOR, 0], size: [r * 1.42, step, depth + 4], paint }).box({ at: [X, FLOOR + step, 0], size: [r * 1.08, step, depth + 2], paint });
  for (let i = 0; i < 5; i++) m.door({ at: [X + (i - 2) * 2.7, FLOOR + step, depth / 2 + 1], size: [0.62, step * 0.72] });
}

function dial(m: Mason, paint: Paint) {
  const { y, r } = DIAL;
  m.drum({ at: [X, FLOOR, 0], radius: r + 1.6, height: 1, paint: "brick" }).drum({ at: [X, FLOOR + 1, 0], radius: r, height: y - FLOOR - 1, paint });
  m.drum({ at: [X, y, 0], radius: r - 3.2, height: 0.35, paint: "sandstone" });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI, long = i % 6 ? 1.1 : 2;
    m.add(new THREE.PlaneGeometry(long, i % 6 ? 0.22 : 0.36).rotateX(-Math.PI / 2).translate(r - 3.6 - long / 2, y + 0.37, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(a)).translate(X, 0, 0), "line");
  }
  // The gnomon: a stair that points at the pole, with its shadow lying across the marks.
  m.stairs({ at: [X + 0.6, y + 0.35, 0], size: [9, 8, 1.5], steps: 16, paint: "bone" });
  for (let i = -2; i <= 2; i++) m.door({ at: [X + Math.sin(i * 0.42) * r, FLOOR + 1, Math.cos(i * 0.42) * r], size: [0.9, 1.9], turn: (i * 0.42 * 180) / Math.PI });
}

function towers(m: Mason, paint: Paint, which: 0 | 1) {
  const { r, h, gap } = TOWERS, x = X + (which ? 1 : -1) * (gap / 2 + r), one: Paint = which ? "bone" : paint;
  m.drum({ at: [x, FLOOR, 0], radius: r + 0.9, height: 0.8, paint: "sandstone" }).drum({ at: [x, FLOOR + 0.8, 0], radius: r, height: h - 1.6, paint: one }).drum({ at: [x, FLOOR + h - 0.8, 0], radius: r + 0.4, height: 0.8, paint: one });
  // Twelve sectors: where one tower is open, the other is solid.
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.4, turn = (a * 180) / Math.PI, at = (y: number): [number, number, number] => [x + Math.sin(a) * r, FLOOR + y, Math.cos(a) * r];
    if (Math.abs(i) % 2 === which) m.door({ at: at(3), size: [1.3, h - 6], turn });
    else if (i === (which ? 0 : 1)) m.door({ at: at(0.8), size: [1, 2.1], turn });
  }
}

function bowl(m: Mason, paint: Paint) {
  const { y, r } = BOWL, out = r + 1.1, line: THREE.Vector2[] = [];
  // One turned profile: down the outside, then the inside of the bowl.
  line.push(new THREE.Vector2(3.4, FLOOR + 1.2 - y), new THREE.Vector2(3.4, -r - 0.4));
  for (let i = 0; i <= 20; i++) { const a = (i / 20) * (Math.PI / 2 - 0.28) + 0.28; line.push(new THREE.Vector2(Math.sin(a) * out, -Math.cos(a) * out)); }
  line.push(new THREE.Vector2(out, 0.5), new THREE.Vector2(r, 0.5));
  for (let i = 0; i <= 28; i++) { const a = Math.PI / 2 - (i / 28) * (Math.PI / 2 - 0.09); line.push(new THREE.Vector2(Math.sin(a) * r, -Math.cos(a) * r)); }
  m.add(new THREE.LatheGeometry(line, 96), paint, new THREE.Matrix4().setPosition(X, y, 0));
  m.drum({ at: [X, FLOOR, 0], radius: 7.4, height: 0.7, paint: "sandstone" }).drum({ at: [X, FLOOR + 0.7, 0], radius: 5.6, height: 0.7, paint: "sandstone" });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI + 0.2; m.box({ at: [X + Math.cos(a) * 9.4, FLOOR, Math.sin(a) * 9.4], size: [1.1, 5.6, 1.1], paint: "sandstone" }); }
}

const PARADE: Paint[] = ["cobalt", "bone", "plum", "mint", "brick", "marigold", "cobalt"];
function landing(m: Mason, stages: number, i: number) {
  const { x, top, w } = landings(stages)[i], paint = PARADE[i % 7], h = top - FLOOR;
  m.box({ at: [x + w / 2, FLOOR, 0], size: [w - 0.4, h, 7], paint });
  openings(m, x + 0.2, 3.5, FLOOR, w - 0.4, h, paint);
}

/** One of the five, in one colour. Parts that the marble lands on give way under it. */
export function InstrumentScene({ station, kind, paint = "cobalt", stages = 4 }: Partial<StationProps> & { kind: Instrument; paint?: Paint; stages?: number }) {
  const parts = kind === "well" ? stages : kind === "towers" ? 2 : 0, groups = useRef<(THREE.Group | null)[]>([]), whole = useRef<THREE.Group>(null);
  useFrame(() => {
    const place = world.place;
    if (!place) return;
    const hand = station && handOf(station.slug);
    if (whole.current) whole.current.position.y = hand?.depth(0, 0.35) ?? 0;
    if (!parts || place.segment.station.slug !== station?.slug) { groups.current.forEach((g, i) => { if (g && hand) g.position.y = hand.depth(i, 0.55); }); return; }
    const s = place.segment, lands = s.notes.filter((n) => n.voice === "stone");
    groups.current.forEach((g, i) => { if (g?.parent && lands[i]) g.position.y = sink((place.u - lands[i].at) * s.seconds) + (hand?.depth(i, 0.55) ?? 0); });
  }, 5);
  return (
    <>
      <Setting from={outFrom(kind)} />
      {parts > 0 ? Array.from({ length: parts }, (_, i) => (
        <group key={`${kind}${i}`} ref={(g) => { groups.current[i] = g; }}>
          <Building deps={[kind, paint, stages, i]} make={(m) => (kind === "well" ? landing(m, stages, i) : towers(m, paint, i as 0 | 1))} />
        </group>
      )) : <group ref={whole}><Building deps={[kind, paint]} make={(m) => ({ arc, dial, bowl } as Record<string, (m: Mason, p: Paint) => void>)[kind](m, paint)} /></group>}
      {kind === "towers" && <Building make={(m) => { m.box({ at: [X + 20, FLOOR, 0], size: [5, 6, 5], paint: "brick" }); openings(m, X + 17.5, 2.5, FLOOR, 5, 6, "brick"); }} />}
    </>
  );
}
