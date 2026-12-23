"use client";
// 17,530 grains, one per paper, in one draw call. Each grain blends between two baked places,
// at its own moment and along its own curve, so they stream like sand.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "./contract";
import { clamp, lerp, randomFrom, smooth } from "./math";
import { markBuffer, markUniforms } from "./marks";
import type { Night } from "./night";
import { GRAINS, blend, mood } from "./palette";
import { loadPapers, papers, type Papers } from "./papers";
import { quality } from "./quality";
import { useSignal } from "./signal";
import { skyUniforms } from "./Sky";
import { world } from "./world";

const STEPS = 256;
export const skyMatrix = new THREE.Matrix4();
let inShape = false;
/** Are most grains part of a shape right now, instead of stars? */
export const grainsInShape = () => inShape;
export const grainsAt: { now: (p: number) => { mix: number; height: number; pan: number } } = { now: (p) => ({ mix: p, height: 0.5, pan: 0 }) };

interface Stop { start: number; end: number; file: string | null; at: V3; spouts: V3[]; grain: number }

/** Every formation of the night in order, with the progress at which grains leave and arrive. */
function stops(night: Night): Stop[] {
  const list: Stop[] = [];
  for (const s of night.segments) {
    const own = (night.layout === "tall" && s.station.tall?.formations) || s.station.formations
      || [{ name: s.station.formation, from: 0, to: 0.35 }];
    for (const f of own) list.push({
      start: lerp(s.start, s.end, f.from), end: lerp(s.start, s.end, f.to), at: s.at, spouts: f.spouts ?? [[0, 26, -6]], grain: f.grain ?? 0.16,
      file: f.name === "sky" ? null : `${s.station.slug}.${f.name}.${night.layout}.bin`,
    });
  }
  return list;
}

const cache = new Map<string, Promise<Loaded>>();
interface Loaded { place: THREE.BufferAttribute; delay: THREE.BufferAttribute }

function prepare(place: Int16Array, count: number): Loaded {
  // Fill from the bottom up, with some disorder, the way sand settles.
  const delay = new Uint8Array(count), random = randomFrom(7);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < count; i++) if (!place[i * 4 + 3]) { lo = Math.min(lo, place[i * 4 + 1]); hi = Math.max(hi, place[i * 4 + 1]); }
  for (let i = 0; i < count; i++) {
    const h = place[i * 4 + 3] ? random() : (place[i * 4 + 1] - lo) / (hi - lo || 1);
    delay[i] = Math.round(255 * clamp(0.62 * h + 0.38 * random()));
  }
  return { place: new THREE.BufferAttribute(place, 4), delay: new THREE.BufferAttribute(delay, 1, true) };
}
function load(file: string | null, count: number) {
  const key = file ?? "sky";
  if (!cache.has(key)) cache.set(key, file
    ? fetch(`/formations/${file}`).then((r) => { if (!r.ok) throw new Error(`No formation ${file}`); return r.arrayBuffer(); }).then((b) => prepare(new Int16Array(b), count))
    : Promise.resolve(prepare(Int16Array.from({ length: count * 4 }, (_, i) => (i % 4 === 3 ? 1 : 0)), count)));
  return cache.get(key)!;
}

export const grainUniforms = {
  ...markUniforms,
  uFrom: { value: new THREE.Matrix4() },
  uTo: { value: new THREE.Matrix4() },
  uStars: { value: skyMatrix },
  uMix: { value: 0 },
  /** How far the sky has turned round its pole, and the chart on the sky: the pole's x and y, then its radius both ways. */
  uTurn: { value: 0 },
  uChart: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** The first stars come out at the top. How much each band of sky shows, and how bright a star must be to be seen. */
  uEdges: skyUniforms.uEdges,
  uBandStars: { value: new Float32Array(5) },
  uFaint: { value: 0 },
  uPale: { value: 0 },
  /** The parts of the screen that belong to words: left, top, right, bottom, -1 to 1. Stars step back there. */
  uQuiet: { value: Array.from({ length: 4 }, () => new THREE.Vector4(9, 9, 9, 9)) },
  /** Where the grains pour through on their way into a shape: one point for each colour family. */
  uSpouts: { value: Array.from({ length: 5 }, () => new THREE.Vector3()) },
  uColors: { value: new Float32Array(15) },
  /** Pixels per world unit at distance 1, and pixels per CSS pixel. */
  uScale: { value: 1000 },
  uPixel: { value: 1 },
  /** Size of a grain at rest in a shape, in units, and of a star, in pixels. */
  uGrain: { value: 0.16 },
  uStar: { value: 1 },
  /** The star someone is pointing at: drawn larger. */
  uPicked: { value: -1 },
  /** Where the visitor points, on screen (-1 to 1), and how strongly grains move aside. */
  uPointer: { value: new THREE.Vector3(9, 9, 0) },
  uAspect: { value: 1 },
};

/** At dusk the first stars show high up, at night all of them, at dawn the last few. */
const BAND_STARS = { dusk: [1, 0.75, 0.3, 0, 0], night: [1, 1, 1, 0.9, 0.8], dawn: [0.9, 0.5, 0, 0, 0] };
/** The sky turns about 70 degrees between dusk and dawn. */
const turnAt = (time: number) => 0.35 - time * 1.2;

/** Lays the chart over the sky: always the same number of stars per square centimetre, whatever the screen. */
export function layChart(width: number, skyHeight: number) {
  const pole = [width * 0.56, skyHeight * 0.3], reach = Math.hypot(Math.max(pole[0], width - pole[0]), Math.max(pole[1], skyHeight - pole[1]));
  const radius = Math.max(reach * 1.02, 900);
  grainUniforms.uChart.value.set((pole[0] / width) * 2 - 1, 1 - (pole[1] / skyHeight) * 2, radius / (width / 2), radius / (skyHeight / 2));
  grainUniforms.uStar.value = Math.min(1.8, Math.max(1, radius / 900));
}
/** Where a star is on the sky plane, the same way the shader works it out. */
function onSky(star: Float32Array, i: number): [number, number] {
  const { uTurn, uChart } = grainUniforms, c = Math.cos(uTurn.value), n = Math.sin(uTurn.value), x = star[i * 2], y = star[i * 2 + 1], v = uChart.value;
  return [v.x + v.z * (c * x - n * y), v.y + v.w * (n * x + c * y)];
}

const vertexShader = /* glsl */ `
in vec2 star;
in vec4 a;
in vec4 b;
in float delay;
in float mark;
in vec4 look;
in float bright;
uniform mat4 uFrom, uTo, uStars;
uniform float uMix, uTurn, uFaint, uPale, uScale, uPixel, uGrain, uStar, uAspect, uPicked;
uniform vec4 uChart, uQuiet[4];
uniform float uMark, uDim, uMarkSize;
uniform vec3 uMarkColors[3];
uniform vec3 uSpouts[5], uPointer;
uniform vec3 uColors[5];
uniform float uEdges[5], uBandStars[5];
out vec4 vColor;
flat out vec2 vTurn;
flat out float vStar;
void main() {
  // The sky turns round its pole as the night passes.
  float c = cos(uTurn), n = sin(uTurn);
  vec2 s = uChart.xy + uChart.zw * vec2(c * star.x - n * star.y, n * star.x + c * star.y);
  vec3 sky = (uStars * vec4(s, 0., 1.)).xyz;
  vec3 from = mix((uFrom * vec4(a.xyz / ${STEPS}., 1.)).xyz, sky, a.w);
  vec3 to = mix((uTo * vec4(b.xyz / ${STEPS}., 1.)).xyz, sky, b.w);
  float t = clamp((uMix * 1.62 - delay * .62), 0., 1.);
  float e = t * t * (3. - 2. * t);
  // Pour through a spout above the shape. Each grain keeps its own lane, so streams stay loose.
  vec3 lane = (look.yzw - .5) * vec3(7., 9., 5.);
  vec3 spout = uSpouts[int(look.x * 255. + .5)] + lane;
  vec3 p = mix(mix(mix(from, spout, e), mix(spout, to, e), e), mix(from, to, e), step(.5, a.w * b.w));
  float resting = mix(a.w, b.w, e);
  vec4 clip = projectionMatrix * viewMatrix * vec4(p, 1.);
  vec2 away = (clip.xy / clip.w - uPointer.xy) * vec2(uAspect, 1.);
  float d = length(away);
  clip.xy += normalize(away + 1e-5) / vec2(uAspect, 1.) * uPointer.z * (1. - resting) * .09 * pow(max(0., 1. - d / .16), 2.) * clip.w;
  gl_Position = clip;
  float size = .62 + look.y * .76, grain = uGrain * uScale / clip.w * size, spark = uStar * uPixel * (1. + 2.3 * bright * bright + .5 * bright);
  gl_PointSize = max(uPixel, mix(grain, spark, resting));
  float down = (1. - s.y) * .5, shown = down > 1. ? 0. : uBandStars[down < uEdges[0] ? 0 : down < uEdges[1] ? 1 : down < uEdges[2] ? 2 : down < uEdges[3] ? 3 : 4];
  shown *= smoothstep(uFaint - .06, uFaint + .06, bright + .061) * (.3 + .7 * smoothstep(0., .5, bright));
  vec2 at = clip.xy / clip.w;
  for (int i = 0; i < 4; i++) {
    float off = length(max(max(uQuiet[i].xw - at, at - uQuiet[i].zy), 0.) * vec2(uAspect, 1.)), wide = uQuiet[i].z - uQuiet[i].x;
    shown *= mix(.25, 1., smoothstep(0., .04 + .1 * wide, off));
  }
  vColor = vec4(mix(uColors[int(look.x * 255. + .5)], vec3(1.), uPale * resting), mix(1., shown, resting));
  vStar = resting;
  if (mark > .5) {
    vColor = mix(vColor, vec4(uMarkColors[int(mark - .5)], 1.), uMark);
    gl_PointSize = mix(gl_PointSize, max(3. * uPixel, uMarkSize * uScale / clip.w), uMark);
  } else vColor.a *= 1. - uDim * uMark;
  if (abs(float(gl_VertexID) - uPicked) < .5) { gl_PointSize = 13. * uPixel; vColor = vec4(1., .97, .9, 1.); }
  float turn = look.w * 6.283;
  vTurn = vec2(cos(turn), sin(turn));
}`;

const fragmentShader = /* glsl */ `
in vec4 vColor;
flat in vec2 vTurn;
flat in float vStar;
out vec4 color;
void main() {
  // A grain is a small chip, not a dot: a turned square with its corners off. A star is a round dot, as on a chart.
  vec2 p = gl_PointCoord * 2. - 1.;
  float dot = length(p);
  p = vec2(p.x * vTurn.x - p.y * vTurn.y, p.x * vTurn.y + p.y * vTurn.x);
  float d = mix(max(max(abs(p.x), abs(p.y)) * 1.22, (abs(p.x) + abs(p.y)) * .92), dot, step(.5, vStar));
  float w = fwidth(d);
  float a = 1. - smoothstep(1. - w, 1. + w * .2, d);
  if (a * vColor.a < .02) discard;
  color = vec4(vColor.rgb, a * vColor.a);
}`;

function Points({ all, night }: { all: Papers; night: Night }) {
  const count = useSignal(quality).grains;
  const list = useMemo(() => stops(night), [night]);
  const points = useMemo(() => {
    const n = all.count, g = new THREE.BufferGeometry(), look = new Uint8Array(n * 4), random = randomFrom(3);
    for (let i = 0; i < n; i++) { look[i * 4] = all.family[i]; for (let k = 1; k < 4; k++) look[i * 4 + k] = random() * 255; }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("star", new THREE.BufferAttribute(all.star, 2));
    g.setAttribute("look", new THREE.BufferAttribute(look, 4, true));
    g.setAttribute("mark", markBuffer);
    g.setAttribute("bright", new THREE.BufferAttribute(all.bright, 1, true));
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: grainUniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    p.visible = false;
    return p;
  }, [all]);
  useEffect(() => () => { points.geometry.dispose(); (points.material as THREE.Material).dispose(); }, [points]);
  useEffect(() => { points.geometry.setDrawRange(0, Math.min(count, all.count)); world.touch(); }, [points, count, all]);

  // Tells the sound how the grains move, for any point of the night.
  useEffect(() => {
    const at = (p: number) => { let k = 0; while (k < list.length - 1 && p >= list[k + 1].start) k++; return k; };
    grainsAt.now = (p) => {
      const k = at(p), s = list[k], mix = k === 0 ? 1 : clamp((p - s.start) / (s.end - s.start || 1e-6));
      const from = list[Math.max(0, k - 1)].file ? 0.35 : 0.95, to = s.file ? 0.35 : 0.95;
      return { mix: k + mix, height: lerp(from, to, mix), pan: 0 };
    };
  }, [list]);
  const state = useMemo(() => ({ pair: "" }), []);
  useFrame(() => {
    const p = world.progress;
    let k = 0;
    while (k < list.length - 1 && p >= list[k + 1].start) k++;
    const to = list[k], from = list[Math.max(0, k - 1)], pair = `${from.file}|${to.file}`;
    if (state.pair !== pair) {
      state.pair = pair;
      world.wait(Promise.all([load(from.file, all.count), load(to.file, all.count)])).then(([f, t]) => {
        if (state.pair !== pair) return;
        const g = points.geometry;
        g.setAttribute("a", f.place).setAttribute("b", t.place).setAttribute("delay", t.delay);
        points.visible = true;
        world.touch();
      });
      const next = list[k + 1];
      if (next) load(next.file, all.count);
    }
    const u = grainUniforms, m = mood(world.place?.time ?? 0);
    inShape = to.file !== null || (from.file !== null && u.uMix.value < 1);
    u.uFrom.value.makeTranslation(...from.at);
    u.uTo.value.makeTranslation(...to.at);
    u.uMix.value = k === 0 ? 1 : clamp((p - to.start) / (to.end - to.start || 1e-6));
    u.uGrain.value = lerp(from.grain, to.grain, u.uMix.value);
    u.uSpouts.value.forEach((v, i) => { const [x, y, z] = to.spouts[i] ?? to.spouts[0]; v.set(to.at[0] + x, to.at[1] + y, to.at[2] + z); });
    u.uTurn.value = turnAt(world.place?.time ?? 0);
    for (let i = 0; i < 5; i++) blend(m, GRAINS.night[i], GRAINS.night[i], GRAINS.dawn[i]).forEach((v, c) => { u.uColors.value[i * 3 + c] = v; });
    BAND_STARS.dusk.forEach((v, i) => { u.uBandStars.value[i] = v * m.dusk + BAND_STARS.night[i] * m.night + BAND_STARS.dawn[i] * m.dawn; });
    u.uFaint.value = 0.12 * m.dusk + 0.6 * m.dawn;
    u.uPale.value = m.dawn;
    u.uQuiet.value.forEach((v, i) => v.fromArray(world.quiet[i] ?? [9, 9, 9, 9]));
  }, 3);
  return <primitive object={points} renderOrder={5} />;
}

export function Grains({ night }: { night: Night }) {
  const all = useSignal(papers);
  useEffect(() => { world.wait(loadPapers()); }, []);
  return all ? <Points all={all} night={night} /> : null;
}

/** The star nearest to a point on screen (-1 to 1), or -1. Only looks at grains that rest in the sky. */
export function starAt(x: number, y: number, aspect: number, reach = 0.03) {
  const all = papers.value;
  if (!all) return -1;
  const e = skyMatrix.elements, view = starAt.camera;
  if (!view) return -1;
  const v = new THREE.Vector3(), o = new THREE.Vector3(e[12], e[13], e[14]).project(view);
  const dx = v.set(e[12] + e[0], e[13] + e[1], e[14] + e[2]).project(view).x - o.x, dy = v.set(e[12] + e[4], e[13] + e[5], e[14] + e[6]).project(view).y - o.y;
  let best = -1, near = reach * reach;
  for (let i = 0; i < Math.min(all.count, quality.value.grains); i++) {
    const [sx, sy] = onSky(all.star, i);
    if (sy < -1) continue;
    const px = (o.x + sx * dx - x) * aspect, py = o.y + sy * dy - y, d = px * px + py * py;
    if (d < near) { near = d; best = i; }
  }
  return best;
}
starAt.camera = null as THREE.PerspectiveCamera | null;
export function pointStar(i: number) { if (grainUniforms.uPicked.value !== i) { grainUniforms.uPicked.value = i; world.touch(); } }
/** Set by the stage: is there a building in front of this point of the sky? */
export let blocked = (_x: number, _y: number) => false;
export const setBlocked = (fn: typeof blocked) => { blocked = fn; };
/** Any star that is easy to see right now. */
export function anyStar() {
  const all = papers.value;
  for (let k = 0; all && k < 400; k++) {
    const i = Math.floor(Math.random() * Math.min(all.count, quality.value.grains)), p = starPlace(i);
    if (p && Math.abs(p[0]) < 0.8 && p[1] > 0.1 && p[1] < 0.85 && !blocked(p[0], p[1])) return i;
  }
  return -1;
}
/** Where a star is on screen, -1 to 1. */
export function starPlace(i: number): [number, number] | null {
  const all = papers.value, view = starAt.camera;
  if (!all || !view || i < 0) return null;
  const v = new THREE.Vector3(...onSky(all.star, i), 0).applyMatrix4(skyMatrix).project(view);
  return [v.x, v.y];
}
