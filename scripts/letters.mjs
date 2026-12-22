// Outlines of the letters, taken from Anek Latin at its heaviest, for building them in 3D.
// Run once: node scripts/letters.mjs. Writes src/engine/letters.json (height of a capital = 1).
//
// "normal", "wide" and "narrow" hold every capital as the font draws it. "monument" holds the letters
// of the name for carving: the font's width axis is turned per letter until each one fills its wall,
// and overlapping strokes are joined into one clean outline, so a letter can be cut out of a wall.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";
import clip from "polygon-clipping";

const root = fileURLToPath(new URL("..", import.meta.url));
const font = fontkit.openSync(root + "node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-standard-normal.woff2");
const out = {};
const round = (v, cap) => Math.round((v / cap) * 1e4) / 1e4;
for (const [name, wdth] of [["normal", 100], ["wide", 125], ["narrow", 75]]) {
  const f = font.getVariation({ wght: 800, wdth }), cap = f.capHeight, r = (v) => round(v, cap);
  out[name] = {};
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const g = f.glyphForCodePoint(ch.codePointAt(0));
    out[name][ch] = { width: r(g.advanceWidth), path: g.path.commands.map((c) => [{ moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }[c.command], ...c.args.map(r)]) };
  }
}

/** Every contour as a ring of points, curves cut into short lines. */
function rings(commands, steps = 14) {
  const all = [];
  let at = [0, 0], ring = [];
  for (const { command, args: a } of commands) {
    if (command === "moveTo") { ring = [a]; all.push(ring); at = a; }
    else if (command === "lineTo") { ring.push(a); at = a; }
    else if (command === "quadraticCurveTo") {
      const [x0, y0] = at, [x1, y1, x2, y2] = a;
      for (let i = 1; i <= steps; i++) { const t = i / steps, u = 1 - t; ring.push([u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2]); }
      at = [x2, y2];
    } else if (command === "bezierCurveTo") {
      const [x0, y0] = at, [x1, y1, x2, y2, x3, y3] = a;
      for (let i = 1; i <= steps; i++) { const t = i / steps, u = 1 - t; ring.push([u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3]); }
      at = [x3, y3];
    }
  }
  return all;
}
const area = (r) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0) / 2;

function monument(ch, wdth, wght) {
  const f = font.getVariation({ wght, wdth }), cap = f.capHeight, g = f.glyphForCodePoint(ch.codePointAt(0)), all = rings(g.path.commands);
  const sign = Math.sign(area(all.reduce((a, b) => (Math.abs(area(b)) > Math.abs(area(a)) ? b : a))));
  const solid = all.filter((r) => Math.sign(area(r)) === sign).map((r) => [r]), gaps = all.filter((r) => Math.sign(area(r)) !== sign).map((r) => [r]);
  let shape = clip.union(...solid);
  if (gaps.length) shape = clip.difference(shape, ...gaps);
  // Left edge at 0, foot at 0, a capital 1 high (round letters reach a hair over, as they should).
  const xs = shape.flat(2).map(([x]) => x), left = Math.min(...xs), right = Math.max(...xs);
  const tidy = shape.map((polygon) => polygon.map((ring) => {
    const p = ring.slice(0, -1).map(([x, y]) => [round(x - left, cap), round(y, cap)]);
    // Drop points that lie on a straight line between their neighbours.
    return p.filter(([x, y], i) => { const [a, b] = p[(i + p.length - 1) % p.length], [c, d] = p[(i + 1) % p.length]; return Math.abs((x - a) * (d - b) - (c - a) * (y - b)) > 1e-7; });
  }));
  return { width: (right - left) / cap, tidy };
}
const FILL = { A: 0.74, S: 0.7, H: 0.7, I: null, R: 0.72, W: 0.98, D: 0.71 };
out.monument = {};
for (const [ch, want] of Object.entries(FILL)) {
  let lo = 75, hi = 125, wdth = 100;
  if (want) for (let i = 0; i < 24; i++) { wdth = (lo + hi) / 2; if (monument(ch, wdth, 800).width > want) hi = wdth; else lo = wdth; }
  const { width, tidy } = monument(ch, wdth, 800);
  console.log(ch, "width axis", wdth.toFixed(1), "width", width.toFixed(3), "outlines", tidy.map((p) => p.map((r) => r.length).join("+")).join(" | "));
  out.monument[ch] = { width: round(width, 1), path: tidy.flatMap((polygon) => polygon.flatMap((ring) => [...ring.map(([x, y], i) => [i ? "L" : "M", x, y]), ["Z"]])) };
}
writeFileSync(root + "src/engine/letters.json", JSON.stringify(out));
console.log("src/engine/letters.json", Object.keys(out).join(", "), JSON.stringify(out).length, "bytes");
