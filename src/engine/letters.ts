// Letter outlines as three.js shapes. A capital is 1 high and stands on y = 0, starting at x = 0.
import * as THREE from "three";
import outlines from "./letters.json";

type Command = [string, ...number[]];
/** "monument" has only the letters of the name, drawn for carving: see scripts/letters.mjs. */
export type LetterWidth = "narrow" | "normal" | "wide" | "monument";

export function letterShapes(letter: string, { height = 1, width = "normal" }: { height?: number; width?: LetterWidth } = {}) {
  const glyph = (outlines as unknown as Record<LetterWidth, Record<string, { width: number; path: Command[] }>>)[width][letter];
  const path = new THREE.ShapePath(), k = height;
  for (const [c, ...n] of glyph.path) {
    const v = n.map((x) => x * k);
    if (c === "M") path.moveTo(v[0], v[1]);
    else if (c === "L") path.lineTo(v[0], v[1]);
    else if (c === "Q") path.quadraticCurveTo(v[0], v[1], v[2], v[3]);
    else if (c === "C") path.bezierCurveTo(v[0], v[1], v[2], v[3], v[4], v[5]);
  }
  const box = new THREE.Box2(), shapes = path.toShapes();
  for (const s of shapes) for (const p of s.getPoints(12)) box.expandByPoint(p);
  return { shapes, advance: glyph.width * k, left: box.min.x, right: box.max.x };
}
