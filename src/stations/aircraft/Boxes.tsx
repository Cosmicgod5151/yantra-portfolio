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
const right = new THREE.Vector3(...SCREEN.right), up = new THREE.Vector3(...SCREEN.up), back = new THREE.Vector3(...SCREEN.back);
/** Boxes face us squarely, like the picture a camera takes. */
const facing = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, back));
/** Thickness of a line, and of the dark edge round it. */
const LINE = 0.16, EDGE = 0.08;

const found = (spots.damage as (Box & { found: number })[]).filter((d) => d.found).sort((a, b) => a.found - b.found), alarms = spots.alarms as Box[];

/** A frame is four bars, drawn twice: a dark one behind and the line itself in front. grown is 1 when it has locked on. */
function bar(piece: Piece, box: Box, i: number, grown: number, paint: Paint) {
  const dark = i > 3, side = i % 4, k = 1 + (1 - grown) * 1.1, w = (box.size[0] / 2) * k, h = (box.size[1] / 2) * k, thick = (LINE + (dark ? EDGE * 2 : 0)) * Math.min(1, grown * 2);
  const [x, y] = side < 2 ? [0, side ? h : -h] : [side > 2 ? w : -w, 0], long = 2 * (side < 2 ? w : h) + thick;
  piece.position.set(box.at[0], box.at[1], box.at[2]).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(back, dark ? 2.2 : 2.4);
  piece.rotation.copy(facing);
  piece.scale.set(side < 2 ? long : thick, side < 2 ? thick : long, 0.02);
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
  return (
    <group ref={all}>
      <Pieces renderOrder={3} count={found.length * 8} place={(i, piece) => {
        const n = i >> 3, s = read(), before = s.u < marks.first ? clamp((s.blade - found[n].at[0]) / 1.2) : 1, grown = clamp(s.right - n) * before * s.on;
        if (grown < 0.02) return false;
        bar(piece, found[n], i & 7, grown, "door");
      }} />
      <Pieces renderOrder={3} count={alarms.length * 8} place={(i, piece) => {
        const n = i >> 3, s = read(), grown = clamp(s.wrong - n) * s.on * smooth(marks.lip, marks.first, s.u);
        if (grown < 0.02) return false;
        bar(piece, alarms[n], i & 7, grown, "cobalt");
      }} />
    </group>
  );
}
