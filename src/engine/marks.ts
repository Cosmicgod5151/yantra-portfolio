// Picks out single papers among the 17,530 grains: "these fifty, found by meaning".
// Marked grains grow and take a colour; the others can be dimmed.
import * as THREE from "three";
import { rgb, type RGB } from "./palette";
import { world } from "./world";

export interface Mark { grain: number; /** Which of the mark colours: 1, 2 or 3. */ kind: 1 | 2 | 3 }

export const markUniforms = {
  /** How far the marks are in, 0 to 1. */
  uMark: { value: 0 },
  /** How much the unmarked grains fade while marks are in, 0 to 1. */
  uDim: { value: 0.5 },
  /** Size of a marked grain, in units. */
  uMarkSize: { value: 0.55 },
  uMarkColors: { value: [new THREE.Vector3(...rgb("#8FD0B5")), new THREE.Vector3(...rgb("#F7B32B")), new THREE.Vector3(...rgb("#F8F5EE"))] },
};
export const markBuffer = new THREE.BufferAttribute(new Uint8Array(17530), 1);
markBuffer.setUsage(THREE.DynamicDrawUsage);

/** Says which papers are marked. Call it when the choice changes, not every frame. */
export function setMarks(marks: Mark[], { colors, dim, size }: { colors?: [RGB, RGB, RGB]; dim?: number; size?: number } = {}) {
  const a = markBuffer.array as Uint8Array;
  a.fill(0);
  for (const m of marks) a[m.grain] = m.kind;
  markBuffer.needsUpdate = true;
  if (colors) colors.forEach((c, i) => markUniforms.uMarkColors.value[i].set(...c));
  if (dim !== undefined) markUniforms.uDim.value = dim;
  if (size !== undefined) markUniforms.uMarkSize.value = size;
  world.touch();
}
/** How far they are in, 0 to 1. Safe to call every frame. */
export function showMarks(amount: number) { if (markUniforms.uMark.value !== amount) markUniforms.uMark.value = amount; }
