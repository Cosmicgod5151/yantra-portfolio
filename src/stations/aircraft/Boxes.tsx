"use client";
// The boxes the model draws: yellow ones round real damage, blue ones where there is none. As many of each as the
// round's real recall and precision say. A box locks on when the blade of light reaches it.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clamp, smooth } from "@/engine/math";
import type { Paint } from "@/engine/palette";
import { Pieces, type Piece } from "@/engine/Pieces";
import { world } from "@/engine/world";
import { SCREEN } from "./plan.mjs";
import spots from "./spots.json";
import { JOURNEY, bladeAt, countsAt } from "./track";

interface Box { at: number[]; size: number[] }
const { marks, seconds } = JOURNEY;
const across = new THREE.Vector3(...SCREEN.right), up = new THREE.Vector3(...SCREEN.up), back = new THREE.Vector3(...SCREEN.back);
/** Boxes face us squarely, like the picture a camera takes. */
const facing = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, up, back));
/** A square frame, one unit wide: the line itself, and a wider dark one that lies behind it. */
function frame(half: number) {
  const s = new THREE.Shape(), a = 0.5 + half, b = 0.5 - half;
  s.moveTo(-a, -a).lineTo(a, -a).lineTo(a, a).lineTo(-a, a);
  s.holes.push(new THREE.Path().moveTo(-b, -b).lineTo(-b, b).lineTo(b, b).lineTo(b, -b));
  return new THREE.ShapeGeometry(s);
}
const LINE = frame(0.054), DARK = frame(0.1);

const found = (spots.damage as (Box & { found: number })[]).filter((d) => d.found).sort((a, b) => a.found - b.found), alarms = spots.alarms as Box[];

/** grown is 1 when the box has locked on; before that it is larger, and closes in. */
function lock(piece: Piece, box: Box, grown: number, paint: Paint, dark: boolean) {
  const k = 1 + (1 - grown) * 1.1;
  piece.position.set(box.at[0], box.at[1], box.at[2]).addScaledVector(back, dark ? 2.2 : 2.4);
  piece.rotation.copy(facing);
  piece.scale.set(box.size[0] * k, box.size[1] * k, 1);
  piece.paint = dark ? "ink" : paint;
}

export function Boxes() {
  const now = useMemo(() => ({ u: -1, right: 0, wrong: 0, blade: 0, on: 0 }), []);
  const read = () => {
    const place = world.place, u = place?.segment.station.slug === "aircraft" ? place.u : 0;
    if (u === now.u) return now;
    const c = countsAt(u);
    return Object.assign(now, { u, right: c.found, wrong: c.wrong, blade: bladeAt(u), on: smooth(-0.1, 0.5, (u - marks.lip) * seconds) * (1 - smooth(0, 0.4, (u - marks.free) * seconds)) });
  };
  // They are drawn on the picture, not things in the world: no shadow.
  const all = useRef<THREE.Group>(null);
  useEffect(() => { all.current?.traverse((o) => o.layers.set(0)); }, []);
  const right = (dark: boolean) => (n: number, piece: Piece) => {
    const s = read(), grown = clamp(s.right - n) * (s.u < marks.first ? clamp((s.blade - found[n].at[0]) / 1.2) : 1) * s.on;
    if (grown < 0.02) return false;
    lock(piece, found[n], grown, "door", dark);
  };
  const wrong = (dark: boolean) => (n: number, piece: Piece) => {
    const s = read(), grown = clamp(s.wrong - n) * s.on * smooth(marks.lip, marks.first, s.u);
    if (grown < 0.02) return false;
    lock(piece, alarms[n], grown, "cobalt", dark);
  };
  return (
    <group ref={all}>
      <Pieces renderOrder={3} count={found.length} shape={DARK} place={right(true)} />
      <Pieces renderOrder={3} count={found.length} shape={LINE} place={right(false)} />
      <Pieces renderOrder={3} count={alarms.length} shape={DARK} place={wrong(true)} />
      <Pieces renderOrder={3} count={alarms.length} shape={LINE} place={wrong(false)} />
    </group>
  );
}
