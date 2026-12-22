// Where the words and the world meet when the words stand on the ground (words: "below").
// The camera and the page's CSS read the same numbers, so a letter carved in a wall and a letter
// printed on the page share one grid at every screen size.
import type { Layout } from "./contract.ts";

interface Stage {
  /** Edges of the scene, as fractions of the screen. */
  left: number; right: number; top: number;
  /** The line where the ground in front begins: a fraction of the height, minus this many CSS pixels kept for the words. */
  ground: number; words: number;
}
export const STAGE: Record<Layout, Stage> = {
  wide: { left: 0.0444, right: 0.944, top: 0.075, ground: 0.742, words: 0 },
  tall: { left: 0.0444, right: 0.9556, top: 0.048, ground: 1, words: 334 },
};
/** Height of the ground line on a screen this many CSS pixels high, 0 top to 1 bottom. */
export const groundLine = (layout: Layout, height: number) => Math.max(0.3, STAGE[layout].ground - STAGE[layout].words / height);

/** CSS pixels in one unit of the world, for a scene that must fit this many units. */
export function unitPx(layout: Layout, [w, h]: [number, number], width: number, height: number) {
  const a = STAGE[layout];
  return Math.min(((groundLine(layout, height) - a.top) * height) / h, ((a.right - a.left) * width) / w);
}
/** Hands the grid to the page: --u is one unit of the world, --line is where the ground begins. Used by .beat.below. */
export function grid(fit: Record<Layout, [number, number]>) {
  const n = (v: number) => +(v * 100).toFixed(4);
  const line = ({ ground, words }: Stage, off = 0) => `(${n(ground - off)}svh - ${words}px)`;
  const unit = (layout: Layout) => { const a = STAGE[layout], [w, h] = fit[layout]; return `min(calc(${line(a, a.top)} / ${h}), ${n((a.right - a.left) / w)}cqw)`; };
  return { "--u-wide": unit("wide"), "--u-tall": unit("tall"), "--line-wide": `calc${line(STAGE.wide)}`, "--line-tall": `calc${line(STAGE.tall)}` };
}
