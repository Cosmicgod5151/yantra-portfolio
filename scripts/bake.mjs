// Turns each station's formation.mjs into baked grain positions in public/formations.
//
// formation.mjs exports a function that gets { count, papers, layout, random, normal } and returns
// a Float32Array of count * 4 numbers (x, y, z in station units, w = 1 for "stay a star in the sky"),
// or an object of several named ones, for example { main, plot }.
// Files: <slug>.<name>.<layout>.bin, Int16 x 4 per grain, 256 steps per unit.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readPapers } from "./lib/papers.mjs";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/[\\/]$/, "");
const dir = join(root, "src", "stations"), out = join(root, "public", "formations");
const STEPS = 256, force = process.argv.includes("--force");
mkdirSync(out, { recursive: true });

// The sound thread needs its code as a plain file.
if (existsSync(join(root, "src/audio/worklet.js"))) { mkdirSync(join(root, "public/sound"), { recursive: true }); copyFileSync(join(root, "src/audio/worklet.js"), join(root, "public/sound/worklet.js")); }

/** Same numbers every time: a formation never changes unless its code does. */
function randomFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const listFile = join(out, "index.json");
const old = existsSync(listFile) ? JSON.parse(readFileSync(listFile, "utf8")) : {};
const list = {};
let papers;
for (const slug of readdirSync(dir)) {
  const src = join(dir, slug, "formation.mjs");
  if (!existsSync(src)) continue;
  const near = readdirSync(join(dir, slug)).filter((f) => f.endsWith(".mjs") || f.endsWith(".json")).sort();
  const hash = createHash("sha1").update(readFileSync(fileURLToPath(import.meta.url)));
  for (const f of near) hash.update(readFileSync(join(dir, slug, f)));
  const key = hash.update(readFileSync(join(root, "public/data/papers.json"))).digest("hex").slice(0, 12);
  if (!force && old[slug]?.key === key && old[slug].files.every((f) => existsSync(join(out, f)))) {
    list[slug] = old[slug];
    continue;
  }
  papers ??= readPapers(root);
  const { default: bake } = await import(pathToFileURL(src).href);
  const files = [];
  for (const layout of ["wide", "tall"]) {
    const random = randomFrom(20261222);
    const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    const result = await bake({ count: papers.count, papers, layout, random, normal, root });
    for (const [name, pos] of Object.entries(ArrayBuffer.isView(result) ? { main: result } : result)) {
      if (pos.length !== papers.count * 4) throw new Error(`${slug}.${name}: expected ${papers.count * 4} numbers, got ${pos.length}`);
      const ints = new Int16Array(pos.length);
      for (let i = 0; i < pos.length; i++) {
        const v = Math.round(pos[i] * (i % 4 === 3 ? 1 : STEPS));
        if (!Number.isFinite(v) || Math.abs(v) > 32767) throw new Error(`${slug}.${name}: grain ${i >> 2} is out of range (${pos[i]}). Keep positions within 127 units of the station.`);
        ints[i] = v;
      }
      const file = `${slug}.${name}.${layout}.bin`;
      writeFileSync(join(out, file), Buffer.from(ints.buffer));
      files.push(file);
    }
  }
  list[slug] = { key, files };
  console.log(`baked ${slug}: ${files.join(", ")}`);
}
writeFileSync(listFile, JSON.stringify(list, null, 1));
