// How wide every letter of Anek Latin is at its heaviest, for fitting the titles on /read.
// Run once: node scripts/title-widths.mjs. Writes src/app/read/title-widths.json.
// Everything is in thousandths of the font size, three numbers each, for the font's widths 75, 100 and 125.
//   letters  the step to the next letter, then the empty space left and right of the ink
//   pairs    letters that sit closer together or further apart than usual
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";

const root = fileURLToPath(new URL("..", import.meta.url));
const font = fontkit.openSync(root + "node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-standard-normal.woff2");
const cuts = [75, 100, 125].map((wdth) => font.getVariation({ wght: 800, wdth }));
const chars = [..." ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,’&+-/"];
const em = (f, v) => Math.round((v / f.unitsPerEm) * 1000), wide = (f, text) => f.layout(text).advanceWidth;
const letters = {}, pairs = {};
for (const c of chars) letters[c] = cuts.flatMap((f) => {
  const g = f.layout(c).glyphs[0], ink = g.path.bbox, blank = !g.path.commands.length;
  return [[em(f, g.advanceWidth), blank ? 0 : em(f, ink.minX), blank ? 0 : em(f, g.advanceWidth - ink.maxX)]];
});
for (const a of chars) for (const b of chars) {
  const k = cuts.map((f) => em(f, wide(f, a + b) - wide(f, a) - wide(f, b)));
  if (/[a-z ]/i.test(a) && /[a-z ]/i.test(b) && k.some((v) => Math.abs(v) >= 10)) pairs[a + b] = k;
}
writeFileSync(root + "src/app/read/title-widths.json", JSON.stringify({ letters, pairs }));
console.log(`src/app/read/title-widths.json: ${Object.keys(letters).length} letters, ${Object.keys(pairs).length} pairs`);
