"use client";
// The small instruments around the monument's feet, and the great arc further off. They carry the rest of the palette.
import * as THREE from "three";
import type { V3 } from "@/engine/contract";
import type { Mason } from "@/engine/mason";
import type { Paint } from "@/engine/palette";

/** A half ring with 24 divisions. y is where its lowest point rests. */
export function greatArc(m: Mason, [x, y, z]: V3, { inner, outer, depth }: { inner: number; outer: number; depth: number }) {
  const cy = y + outer, band = outer - inner;
  m.arc({ at: [x, cy, z], inner, outer, from: 180, to: 360, depth, paint: "sandstone" });
  for (let i = 1; i < 24; i++) {
    const long = i % 6 === 0, a = Math.PI + (Math.PI * i) / 24, l = band * (long ? 0.55 : 0.26), r = outer - band * 0.13 - l / 2;
    m.add(new THREE.PlaneGeometry(l, long ? 0.24 : 0.17).rotateZ(a).translate(x + Math.cos(a) * r, cy + Math.sin(a) * r, z + depth / 2 + 0.03), "line");
  }
}

/** The arc throws its shadow from its front face only, so it never shades its own inner side. */
export const arcShadow = (m: Mason, [x, y, z]: V3, { inner, outer, depth }: { inner: number; outer: number; depth: number }) =>
  m.arc({ at: [x, y + outer, z + depth / 2 - 0.05], inner, outer, from: 180, to: 360, depth: 0.05, paint: "sandstone" });

/** A wall of arches. The low light comes through them and lays them on the ground. */
export function arcade(m: Mason, { from, to, z, height, arch: [w, h], pier, depth = 1, paint }: { from: number; to: number; z: number; height: number; arch: [number, number]; pier: number; depth?: number; paint: Paint }) {
  const count = Math.floor((to - from - pier) / (w + pier)), side = (to - from - count * (w + pier) + pier) / 2, s = new THREE.Shape(), r = w / 2;
  // One outline that goes up and over each arch, so nothing lies across the openings on the ground.
  s.moveTo(from, height).lineTo(from, 0);
  for (let i = 0; i < count; i++) {
    const x = from + side + i * (w + pier);
    s.lineTo(x, 0).lineTo(x, h - r).absarc(x + r, h - r, r, Math.PI, 0, true).lineTo(x + w, 0);
  }
  s.lineTo(to, 0).lineTo(to, height).lineTo(from, height);
  m.slab({ at: [0, 0, z], shape: s, depth, curve: 10, paint });
}

/** After the Rama Yantra: a round wall with tall slits, open to the sky. */
export function drum(m: Mason, [x, y, z]: V3, radius: number, height: number, paint: Paint, slits = 7) {
  m.drum({ at: [x, y, z], radius, height, paint });
  m.drum({ at: [x, y + height - 0.1, z], radius: radius * 0.8, height: 0.14, paint: "ink" });
  for (let i = 0; i < slits; i++) {
    const a = ((i + 0.5) / slits - 0.5) * Math.PI * 0.94;
    m.door({ at: [x + Math.sin(a) * radius, y + 0.7, z + Math.cos(a) * radius], size: [0.5, height - 1.6], turn: (a * 180) / Math.PI });
  }
}

/** A small sundial of the same kind: a stair that points at the pole. */
export function gnomon(m: Mason, [x, y, z]: V3, [w, h, d]: V3, paint: Paint, falls: "left" | "right" = "left") {
  m.stairs({ at: [x, y, z], size: [w, h, d], steps: Math.round(h / 0.42), turn: falls === "right" ? 180 : 0, paint });
  m.door({ at: [x + (falls === "right" ? -1 : 1) * (w / 2 - 0.95), y, z + d / 2], size: [0.8, 1.6] });
}
