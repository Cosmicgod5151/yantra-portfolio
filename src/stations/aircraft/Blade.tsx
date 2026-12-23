"use client";
// The blade of light: one flat sheet with hard edges that stands on the marble and cuts through the aircraft.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Layout } from "@/engine/contract";
import { grainUniforms } from "@/engine/Grains";
import { smooth } from "@/engine/math";
import { along } from "@/engine/night";
import { world } from "@/engine/world";
import { ARC, HUB, X } from "./plan.mjs";
import { JOURNEY } from "./track";

const { marks, seconds, path, pace } = JOURNEY;

export function Blade({ layout }: { layout: Layout }) {
  const { sheet, spots, light } = useMemo(() => {
    const light = { uX: { value: 0 }, uOn: { value: 0 }, uAt: { value: new THREE.Vector3() } };
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(18), 3).setUsage(THREE.DynamicDrawUsage));
    const v = Number(new URLSearchParams(location.search).get("v") ?? 0);
    const looks = [[0x3c3f6c, 1], [0x5a5f96, 1], [0x3d6a92, 1], [0x6a6480, 1], [0x5b4f78, 1], [0x3d4a9a, 1]];
    const sheet = new THREE.Mesh(g, new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTone: { value: new THREE.Color().setHex(looks[v][0], THREE.LinearSRGBColorSpace) } },
      // Pushed back a little, so the marble that carries it is always in front.
      vertexShader: `void main() { vec4 p = viewMatrix * modelMatrix * vec4(position, 1.); p.xyz *= 1. + 2.4 / length(p.xyz); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform vec3 uTone; out vec4 color; void main() { color = vec4(uTone, 1.); }`,
    }));
    sheet.frustumCulled = false;
    sheet.renderOrder = 1; // after the stone, before the damage, the boxes and the grains
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: { ...grainUniforms, ...light },
      vertexShader: `in float turn; uniform float uX, uOn, uScale, uPixel; out vec2 vTurn;
void main() { vec4 w = modelMatrix * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * w; bool lit = uOn > .5 && abs(position.x - uX) < .5; gl_PointSize = lit ? max(2. * uPixel, .36 * uScale / gl_Position.w) : 0.; if (!lit) gl_Position = vec4(9., 9., 9., 1.); vTurn = vec2(cos(turn), sin(turn)); }`,
      fragmentShader: `in vec2 vTurn; out vec4 color; void main() { vec2 p = gl_PointCoord * 2. - 1.; p = vec2(p.x * vTurn.x - p.y * vTurn.y, p.x * vTurn.y + p.y * vTurn.x); if (max(max(abs(p.x), abs(p.y)) * 1.22, (abs(p.x) + abs(p.y)) * .92) > 1.) discard; color = vec4(1., .96, .86, 1.); }`,
    });
    const spots = new THREE.Points(new THREE.BufferGeometry(), m);
    spots.frustumCulled = false;
    spots.renderOrder = 6;
    spots.visible = false;
    return { sheet, spots, light };
  }, []);
  useEffect(() => {
    let gone = false;
    void world.wait(fetch(`/formations/aircraft.main.${layout}.bin`).then((r) => r.arrayBuffer())).then((b) => {
      if (gone) return;
      const all = new Int16Array(b), at: number[] = [], turn: number[] = [];
      for (let i = 0; i < all.length; i += 4) if (!all[i + 3]) { at.push(all[i] / 256, all[i + 1] / 256, all[i + 2] / 256); turn.push((i * 2.399) % 6.283); }
      spots.geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("turn", new THREE.Float32BufferAttribute(turn, 1));
      spots.visible = true;
      world.touch();
    });
    return () => { gone = true; };
  }, [layout, spots]);
  useFrame(() => {
    const place = world.place, u = place?.segment.station.slug === "aircraft" ? place.u : 0;
    const on = smooth(0, 0.35, (u - marks.lip) * seconds) * (1 - smooth(0, 0.35, (u - marks.last) * seconds - 0.1));
    sheet.visible = on > 0;
    light.uOn.value = on > 0.98 ? 1 : 0;
    if (!on) return;
    const [x] = along(path, pace, u), foot = HUB - Math.sqrt(ARC.inner ** 2 - (x - X) ** 2), high = foot + (70 - foot) * on, d = ARC.depth / 2, wide = (y: number) => d + (y - foot) * 0.42;
    light.uX.value = x;
    const p = sheet.geometry.attributes.position as THREE.BufferAttribute;
    const q = [[x, foot, -d], [x, foot, d], [x, high, wide(high)], [x, foot, -d], [x, high, wide(high)], [x, high, -wide(high)]];
    q.forEach((v, i) => p.setXYZ(i, v[0], v[1], v[2]));
    p.needsUpdate = true;
  }, 5);
  return <><primitive object={sheet} /><primitive object={spots} /></>;
}
