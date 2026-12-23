"use client";
// Level 3. The grains are the map of all papers. Two lamps on the horns of a half ring send out strings of
// light: one to the papers found by meaning, one to the papers found by exact word. The higher a paper
// stands on that search's list, the thicker its string.
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import type { Layout, V3 } from "@/engine/contract";
import { Building } from "@/engine/Building";
import type { Mason } from "@/engine/mason";
import { markUniforms, setMarks, showMarks } from "@/engine/marks";
import { smooth } from "@/engine/math";
import { rgb } from "@/engine/palette";
import { Pieces } from "@/engine/Pieces";
import { world } from "@/engine/world";
import runs from "../../../public/data/indence-runs.json";
import { tinted } from "./flat";
import { slit } from "./masonry";
import { MAP, PITCH, PLAN, YAW } from "./plan.mjs";
import { arrives, passes, question, story, wordSearch } from "./state";
import { MARKS } from "./track";
import { along, second, useWell } from "./use";

/** The fifty passages come from thirty-five papers. For each paper: its best place on either list. */
export const papersFound = (() => {
  const by = new Map<number, { grain: number; meaning: number; word: number; chosen: boolean }>();
  for (const c of runs.answered.candidates) {
    const p = by.get(c.grain) ?? { grain: c.grain, meaning: 999, word: 999, chosen: false };
    by.set(c.grain, { grain: c.grain, meaning: Math.min(p.meaning, c.meaningRank), word: Math.min(p.word, c.wordRank), chosen: p.chosen || c.chosen });
  }
  return [...by.values()];
})();

const a0 = (MAP.horn * Math.PI) / 180, mid = MAP.ring - 0.55;
/** The middle of each lamp's light, from the foot of the instrument. */
const LAMPS: V3[] = [-1, 1].map((s) => [s * Math.cos(a0) * mid, MAP.at[1] - Math.sin(a0) * mid + 1.45, MAP.at[2]]);

function ring(m: Mason) {
  const [x, y, z] = MAP.at, r = MAP.ring;
  m.arc({ at: [x, y, z], inner: r - 1.1, outer: r, from: 180 + MAP.horn, to: 360 - MAP.horn, depth: 2.4, paint: "sandstone", segments: 90 });
  for (let i = 1; i < 18; i++) {
    const a = Math.PI + a0 + ((Math.PI - 2 * a0) * i) / 18, long = i % 3 ? 0.36 : 0.7, at = r - 0.12 - long / 2;
    m.add(new THREE.PlaneGeometry(long, i % 3 ? 0.09 : 0.14).rotateZ(a).translate(x + Math.cos(a) * at, y + Math.sin(a) * at, z + 1.22), "line");
  }
  m.box({ at: [x, 0, z], size: [9, 0.9, 4.6], paint: "brick" }).box({ at: [x, 0.9, z], size: [6.4, 0.75, 3.4], paint: "brick" });
  for (let i = -1; i <= 1; i++) m.door({ at: [x + i * 1.9, 0.06, z + 2.3], size: [0.5, 0.78] });
  // Two lamp houses, one for each way of searching.
  LAMPS.forEach(([lx, ly, lz], i) => {
    const paint = i ? "marigold" : "mint", foot = ly - 1.45;
    m.box({ at: [lx, foot, lz], size: [1.9, 0.5, 2.6], paint }).box({ at: [lx, foot + 0.5, lz], size: [1.4, 1.9, 1.9], paint });
    m.box({ at: [lx, foot + 2.4, lz], size: [2, 0.35, 2.5], paint }).box({ at: [lx, foot + 2.75, lz], size: [1, 0.5, 1.2], paint });
  });
  void slit;
}

/** Where each found paper stands on the map, read from the very positions the grains fly to. */
function usePlaces(layout: Layout) {
  const [places, set] = useState<V3[] | null>(null);
  useEffect(() => {
    let gone = false;
    const [x, y, z] = PLAN[layout].stand(3);
    void world.wait(fetch(`/formations/indence.map.${layout}.bin`).then((r) => r.arrayBuffer())).then((b) => {
      const a = new Int16Array(b);
      if (!gone) set(papersFound.map(({ grain: g }): V3 => [a[g * 4] / 256 - x, a[g * 4 + 1] / 256 - y, a[g * 4 + 2] / 256 - z]));
    });
    return () => { gone = true; };
  }, [layout]);
  return places;
}

const rad = Math.PI / 180, eye = new THREE.Vector3(Math.sin(YAW * rad) * Math.cos(PITCH * rad), Math.sin(PITCH * rad), Math.cos(YAW * rad) * Math.cos(PITCH * rad));
const MINT = rgb("#8FD0B5"), GOLD = rgb("#F7B32B");
/** How strongly a place on a list shows: 1 for the first, close to 0 for the hundredth. */
const weight = (rank: number) => Math.max(0, 1 - (rank - 1) / 100) ** 2;

function Strings({ layout, places }: { layout: Layout; places: V3[] }) {
  const n = places.length;
  const mesh = useMemo(() => {
    const g = new THREE.BufferGeometry(), index: number[] = [];
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 2 * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("tint", new THREE.BufferAttribute(new Float32Array(n * 2 * 4 * 4), 4).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < n * 2; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    g.setIndex(index);
    const m = new THREE.Mesh(g, tinted);
    m.frustumCulled = false;
    m.renderOrder = 6;
    return m;
  }, [n]);
  useEffect(() => () => mesh.geometry.dispose(), [mesh]);
  const was = useMemo(() => ({ key: "" }), []);
  useWell(layout, (u, m) => {
    const s = second(layout), on = passes(3) && u < m.in5;
    const reach = [on ? smooth(m.lampA, m.lampA + 0.55 * s, u) : 0, on && wordSearch.value ? smooth(m.lampB, m.lampB + 0.55 * s, u) : 0], fade = 1 - smooth(m.out3 + 1.2 * s, m.out3 + 2.4 * s, u);
    const key = `${reach.map((v) => v.toFixed(3))} ${fade.toFixed(3)}`;
    if (key === was.key) return;
    was.key = key;
    mesh.visible = fade > 0 && (reach[0] > 0 || reach[1] > 0);
    const p = mesh.geometry.attributes.position as THREE.BufferAttribute, t = mesh.geometry.attributes.tint as THREE.BufferAttribute;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), side = new THREE.Vector3();
    for (let l = 0; l < 2; l++) for (let i = 0; i < n; i++) {
      const k = weight(l ? papersFound[i].word : papersFound[i].meaning), at = (l * n + i) * 4, c = l ? GOLD : MINT, alpha = (0.34 + 0.6 * k) * fade;
      a.set(...LAMPS[l]);
      b.set(...places[i]).sub(a).multiplyScalar(reach[l]).add(a);
      side.copy(b).sub(a).cross(eye).normalize().multiplyScalar(0.018 + 0.075 * k);
      p.setXYZ(at, a.x - side.x * 0.3, a.y - side.y * 0.3, a.z - side.z * 0.3); p.setXYZ(at + 1, a.x + side.x * 0.3, a.y + side.y * 0.3, a.z + side.z * 0.3);
      p.setXYZ(at + 2, b.x - side.x, b.y - side.y, b.z - side.z); p.setXYZ(at + 3, b.x + side.x, b.y + side.y, b.z + side.z);
      for (let q = 0; q < 4; q++) t.setXYZW(at + q, c[0], c[1], c[2], reach[l] > 0 ? alpha : 0);
    }
    p.needsUpdate = t.needsUpdate = true;
  });
  return <primitive object={mesh} />;
}

export function Search({ layout }: { layout: Layout }) {
  const places = usePlaces(layout);
  useWell(layout, (u, m) => {
    // The other papers step back while the found ones shine.
    const s = second(layout), at3 = passes(3) ? smooth(m.lampA, m.lampA + 0.4 * s, u) * (1 - smooth(m.out3 + 0.6 * s, m.out3 + 1.4 * s, u)) : 0;
    if (u < m.in5) { markUniforms.uDim.value = 0.5; showMarks(at3); }
    // At the bottom a refusal leaves the water dark: no star shows in it. Out on the plain the sky is back.
    else { markUniforms.uDim.value = 0.96; showMarks(passes(7) ? 0 : smooth(m.out7 - 0.004, m.out7 + 0.004, u) * (1 - smooth(m.quay + 0.016, m.quay + 0.04, u))); }
  });
  useEffect(() => { setMarks([], { dim: 0.5 }); return () => showMarks(0); }, []);
  return (
    <>
      <Building make={ring} />
      {/* The lamps' windows: dark until the marble rolls past. */}
      <Pieces count={4} place={(i, w) => {
        const u = along(), m = MARKS[layout], l = i % 2, lit = arrives(3) && u > (l ? m.lampB : m.lampA) && (!l || wordSearch.value || story.value !== 3);
        const [x, y, z] = LAMPS[l];
        if (i < 2) { w.position.set(x, y + 0.05, z + 0.96); w.scale.set(0.8, 1.25, 0.06); }
        else { w.position.set(x + 0.71, y + 0.05, z); w.scale.set(0.06, 1.25, 1); }
        w.paint = lit && (!l || wordSearch.value) ? "door" : l ? "brickDeep" : "mintDeep";
      }} />
      {/* Two plates in the floor. The marble rolls over them and the lamps come on. */}
      <Pieces count={2} shape="disc" place={(i, d) => {
        const u = along(), m = MARKS[layout], down = smooth(0, 1, 1 - Math.min(1, Math.abs(u - (i ? m.lampB : m.lampA)) / (0.25 * second(layout))));
        d.position.set(i ? 6 : -8.6, 0.06 - down * 0.08, i ? 7.6 : 5.6);
        d.scale.set(2.1, 0.16, 2.1);
        d.paint = i ? "marigold" : "mint";
      }} />
      {places && <Strings layout={layout} places={places} />}
      {places && <Pieces count={papersFound.length} shape="ball" place={(i, b) => {
        const u = along(), m = MARKS[layout], s = second(layout), q = papersFound[i];
        if (!passes(3) || question.value !== "answered") return false;
        const a = smooth(m.lampA + 0.4 * s, m.lampA + 0.7 * s, u) * weight(q.meaning), w = wordSearch.value ? smooth(m.lampB + 0.4 * s, m.lampB + 0.7 * s, u) * weight(q.word) : 0, k = Math.max(a, w), out = 1 - smooth(m.out3 + 1 * s, m.out3 + 2 * s, u);
        const seen = u > m.lampA + 0.5 * s;
        if (!seen || out <= 0) return false;
        b.position.set(...places[i]);
        b.scale.setScalar((0.2 + 0.3 * k) * out);
        b.paint = w > a + 0.12 ? "marigold" : a > w + 0.12 ? "mint" : "bone";
      }} />}
    </>
  );
}
