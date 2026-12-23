"use client";
// The one hook every instrument uses: "the marble is here, move accordingly".
import { useFrame } from "@react-three/fiber";
import type { Layout } from "@/engine/contract";
import { world } from "@/engine/world";
import { MARKS } from "./track";

const ORDER = 2;
/** How far along the well the marble is: 0 before it, 1 after it. */
export function along() {
  const place = world.place;
  if (!place) return 0;
  const s = place.segment.station;
  return s.slug === "indence" ? place.u : s.order < ORDER ? 0 : 1;
}
/** Runs before every drawn picture. m holds the moment of everything the marble touches. */
export function useWell(layout: Layout, move: (u: number, m: Record<string, number>) => void) {
  useFrame(() => move(along(), MARKS[layout]), 4);
}
/** One second of the marble's way, as a share of the well. */
export const second = (layout: Layout) => 1 / (world.night?.segments.find((s) => s.station.slug === "indence")?.seconds ?? 66);
