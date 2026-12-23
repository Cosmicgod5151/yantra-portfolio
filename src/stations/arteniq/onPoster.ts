// Without the 3D world the chosen frame is laid over the screen on the still poster, so there is only one screen.
// It stands there through the same camera, written as a CSS transform. Lengths are shares of the poster's height,
// which is --poster in words.css. Runs only while the page is built.
import type { CSSProperties } from "react";
import type { Layout } from "@/engine/contract";
import { FOV, viewAt } from "@/engine/lens";
import { Night } from "@/engine/night";
import { HOUSE, PITCH, SCREEN, YAW } from "./plan";
import station from "./station";

const DEG = Math.PI / 180, sy = Math.sin(YAW * DEG), cy = Math.cos(YAW * DEG), sp = Math.sin(PITCH * DEG), cp = Math.cos(PITCH * DEG);
/** The posters' own shapes, from scripts/posters.mjs. */
const SHAPE: Record<Layout, number> = { wide: 1600 / 1000, tall: 780 / 1688 };

function place(layout: Layout, name: string) {
  const night = new Night([station], layout), aspect = SHAPE[layout], v = viewAt(night, night.locate(station.posterAt!), aspect, [0, 0, 0]);
  const deep = 1 / (2 * Math.tan((FOV * DEG) / 2)), unit = deep / v.distance;
  const [x, y, z] = [HOUSE.x, SCREEN.y + SCREEN.h / 2, HOUSE.front + 0.12].map((n, i) => n - v.look[i]);
  const right = x * cy - z * sy, up = -x * sy * sp + y * cp - z * cy * sp, near = x * sy * cp + y * sp + z * cy * cp;
  const all = { w: SCREEN.w * unit, h: SCREEN.h * unit, x: (v.shift[0] / 2) * aspect, y: -v.shift[1] / 2, deep, a: right * unit, b: -up * unit, c: near * unit };
  return Object.fromEntries(Object.entries(all).map(([k, n]) => [`--${name}${k}`, n.toFixed(5)]));
}
export const ON_POSTER = { ...place("wide", "w"), ...place("tall", "t") } as CSSProperties;
