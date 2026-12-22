"use client";
// A plain stand-in, to prove the machine works. The real opening replaces it in step 1.
import type { StationProps } from "@/engine/contract";
import { Building, Ground } from "@/engine/Building";
import { LETTERS, STEP } from "./station";

const PAINT = ["cobalt", "bone", "plum", "mint", "brick", "bone", "cobalt", "mint"] as const;

export default function Scene(_: StationProps) {
  return (
    <>
      <Ground />
      <Building make={(m) => {
        [...LETTERS].forEach((_, i) => {
          m.box({ at: [i * STEP.width, 0, 0], size: [STEP.width, STEP.top(i), STEP.depth], paint: PAINT[i] });
          m.door({ at: [i * STEP.width, 0, STEP.depth / 2], size: [0.9, 1.7] });
        });
        m.arc({ at: [86, 22, -30], inner: 18, outer: 22, from: 180, to: 360, depth: 5, paint: "sandstone" });
      }} />
    </>
  );
}
