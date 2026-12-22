// Outlines of the letters, taken from Anek Latin at its heaviest, for building them in 3D.
// Run once: node scripts/letters.mjs. Writes src/engine/letters.json (height of a capital = 1).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";

const root = fileURLToPath(new URL("..", import.meta.url));
const font = fontkit.openSync(root + "node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-standard-normal.woff2");
const out = {};
for (const [name, wdth] of [["normal", 100], ["wide", 125], ["narrow", 75]]) {
  const f = font.getVariation({ wght: 800, wdth }), cap = f.capHeight, r = (v) => Math.round((v / cap) * 1e4) / 1e4;
  out[name] = {};
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    const g = f.glyphForCodePoint(ch.codePointAt(0));
    out[name][ch] = { width: r(g.advanceWidth), path: g.path.commands.map((c) => [{ moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }[c.command], ...c.args.map(r)]) };
  }
}
writeFileSync(root + "src/engine/letters.json", JSON.stringify(out));
console.log("src/engine/letters.json", Object.keys(out).join(", "), JSON.stringify(out.normal.A).length, "bytes for A");
