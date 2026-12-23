"use client";
// Level 5. A stone ruler at the foot of the wall. The grains draw a forest plot over it: one line per
// study, a square where its result lies. The thin blade stands at 1, where a treatment changes nothing.
import * as THREE from "three";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { PLOT, onRuler } from "./plan.mjs";

export const TICKS = [0.25, 0.5, 1];
function ruler(m: Mason) {
  const w = PLOT.right - PLOT.left, x = (PLOT.left + PLOT.right) / 2;
  m.box({ at: [x, 0, 1.2], size: [w + 0.8, 1.75, 2], paint: "sandstone" }).box({ at: [x, 0, 1.5], size: [w + 1.4, 0.4, 3], paint: "sandstone" });
  for (let v = 0.2; v <= 1.201; v += 0.05) {
    const big = TICKS.some((t) => Math.abs(t - v) < 0.01), long = big ? 0.8 : 0.4;
    m.add(new THREE.PlaneGeometry(big ? 0.13 : 0.08, long).translate(onRuler(v), 1.75 - long / 2, 2.22), "line");
  }
  // The blade at 1, with a small foot.
  m.box({ at: [onRuler(1), 1.75, 0.6], size: [0.16, PLOT.high + 0.6 - 1.75, 0.5], paint: "bone" }).box({ at: [onRuler(1), 1.75, 0.6], size: [0.9, 0.5, 0.9], paint: "bone" });
}
export const Drawing = () => <Building make={ruler} />;
