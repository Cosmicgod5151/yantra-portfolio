// Turns a picture or a 3D model into a shape the grains can take.
//
//   npm run trace -- logo.svg src/stations/my-project/shape.json
//   npm run trace -- photo.png src/stations/my-project/shape.json --light
//   npm run trace -- model.glb src/stations/my-project/shape.json
//
// Pictures: dark (or, with --light, light) and opaque parts become grains; darker means denser.
// Models: grains lie evenly on the surface.
// Writes 6,000 points as whole numbers, x and y (and z for models) from -1000 to 1000, longest side
// first. formation.mjs reads the file, so building the site needs neither ffmpeg nor a browser.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { options } from "./lib/serve.mjs";

const o = options({ points: "6000" }), [from, to] = o._, N = Number(o.points);
if (!from || !to) { console.error("npm run trace -- <image, svg or glb> <shape.json> [--light] [--points 6000]"); process.exit(1); }
let a = 20261222;
const random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Picks N places from a list of weights, evenly spread rather than clumped. */
function spread(weights, place) {
  const sum = new Float64Array(weights.length + 1);
  for (let i = 0; i < weights.length; i++) sum[i + 1] = sum[i] + weights[i];
  const all = sum[weights.length];
  if (!all) throw new Error("Nothing to draw: the picture is empty. Try --light, or a picture with more contrast.");
  return Array.from({ length: N }, (_, k) => {
    const v = ((k + random()) / N) * all;
    let lo = 0, hi = weights.length;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (sum[mid] <= v) lo = mid; else hi = mid; }
    return place(lo);
  });
}

async function picture(file) {
  let source = file;
  if (extname(file).toLowerCase() === ".svg") {
    // A browser draws SVG best. Transparent parts stay transparent.
    const { launch } = await import("./lib/browser.mjs"), b = await launch(), page = await b.newPage({ viewport: { width: 1000, height: 1000 } });
    await page.setContent(`<body style="margin:0;background:transparent"><img src="data:image/svg+xml;base64,${readFileSync(file).toString("base64")}" style="width:1000px;height:1000px;object-fit:contain">`);
    await page.waitForTimeout(200);
    source = resolve(dirname(to), ".trace.png");
    mkdirSync(dirname(source), { recursive: true });
    await page.screenshot({ path: source, omitBackground: true });
    await b.close();
  }
  const size = 700, r = spawnSync("ffmpeg", ["-v", "error", "-i", source, "-vf", `scale=${size}:${size}:force_original_aspect_ratio=decrease,format=rgba,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=black@0`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { maxBuffer: 1 << 26 });
  if (source !== file) (await import("node:fs")).rmSync(source, { force: true });
  if (r.status !== 0) throw new Error(String(r.stderr));
  const px = r.stdout, w = new Float64Array(size * size);
  for (let i = 0; i < w.length; i++) {
    const [R, G, B, A] = px.subarray(i * 4, i * 4 + 4), light = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255, v = (o.light ? light : 1 - light) * (A / 255);
    w[i] = v < 0.12 ? 0 : v ** 1.4;
  }
  return spread(w, (i) => [(i % size) + random(), size - Math.floor(i / size) - random(), 0]);
}

/** Reads the triangles of a .glb file, with the places its parts have in the scene. */
function model(file) {
  const b = readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error("This is not a .glb file. Export the model as binary glTF (.glb).");
  const n = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(20 + n + 8);
  const kinds = { 5120: [1, "readInt8"], 5121: [1, "readUInt8"], 5122: [2, "readInt16LE"], 5123: [2, "readUInt16LE"], 5125: [4, "readUInt32LE"], 5126: [4, "readFloatLE"] };
  const list = (index, per) => {
    const s = g.accessors[index], v = g.bufferViews[s.bufferView], [bytes, read] = kinds[s.componentType], step = v.byteStride ?? bytes * per, at = (v.byteOffset ?? 0) + (s.byteOffset ?? 0);
    return Array.from({ length: s.count }, (_, i) => Array.from({ length: per }, (_, k) => bin[read](at + i * step + k * bytes)));
  };
  const times = (m, k) => Array.from({ length: 16 }, (_, i) => { const c = i >> 2, r = i & 3; return m[r] * k[c * 4] + m[r + 4] * k[c * 4 + 1] + m[r + 8] * k[c * 4 + 2] + m[r + 12] * k[c * 4 + 3]; });
  const own = ({ matrix, translation: [x, y, z] = [0, 0, 0], rotation: [i, j, k, w] = [0, 0, 0, 1], scale: [p, q, r] = [1, 1, 1] }) => matrix ?? [
    (1 - 2 * (j * j + k * k)) * p, 2 * (i * j + k * w) * p, 2 * (i * k - j * w) * p, 0, 2 * (i * j - k * w) * q, (1 - 2 * (i * i + k * k)) * q, 2 * (j * k + i * w) * q, 0,
    2 * (i * k + j * w) * r, 2 * (j * k - i * w) * r, (1 - 2 * (i * i + j * j)) * r, 0, x, y, z, 1];
  const triangles = [], walk = (id, up) => {
    const node = g.nodes[id], m = times(up, own(node));
    if (node.mesh !== undefined) for (const part of g.meshes[node.mesh].primitives) {
      if ((part.mode ?? 4) !== 4) continue;
      const p = list(part.attributes.POSITION, 3).map(([x, y, z]) => [0, 1, 2].map((c) => m[c] * x + m[c + 4] * y + m[c + 8] * z + m[c + 12]));
      const order = part.indices === undefined ? p.map((_, i) => i) : list(part.indices, 1).flat();
      for (let i = 0; i + 2 < order.length; i += 3) triangles.push([p[order[i]], p[order[i + 1]], p[order[i + 2]]]);
    }
    node.children?.forEach((c) => walk(c, m));
  };
  (g.scenes?.[g.scene ?? 0]?.nodes ?? g.nodes.map((_, i) => i)).forEach((i) => walk(i, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
  const area = triangles.map(([p, q, r]) => { const u = q.map((v, i) => v - p[i]), v = r.map((w, i) => w - p[i]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; });
  return spread(area, (i) => { let s = random(), t = random(); if (s + t > 1) { s = 1 - s; t = 1 - t; } const [p, q, r] = triangles[i]; return p.map((v, k) => v + (q[k] - v) * s + (r[k] - v) * t); });
}

const solid = extname(from).toLowerCase() === ".glb", points = solid ? model(from) : await picture(from);
const lo = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))), half = Math.max(...hi.map((v, k) => v - lo[k])) / 2;
const flat = points.flatMap((p) => (solid ? [0, 1, 2] : [0, 1]).map((k) => Math.round(((p[k] - (lo[k] + hi[k]) / 2) / half) * 1000)));
mkdirSync(dirname(resolve(to)), { recursive: true });
writeFileSync(to, JSON.stringify({ about: `Traced from ${from.split(/[\\/]/).pop()} by scripts/trace.mjs. Each point is ${solid ? "x, y, z" : "x, y"} from -1000 to 1000.`, per: solid ? 3 : 2, size: [0, 1, 2].slice(0, solid ? 3 : 2).map((k) => Math.round(((hi[k] - lo[k]) / half / 2) * 1000) / 1000), points: flat }));
console.log(`${to}: ${points.length} points, ${Math.round(JSON.stringify(flat).length / 1024)} KB`);
process.exit(0);
