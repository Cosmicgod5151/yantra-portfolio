"use client";
// The screen: one flat picture, a frame of the real site for every key. It is cut hard from one frame to the next,
// the way an editor cuts. It opens from its middle, as the site's own first screen does.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { smooth } from "@/engine/math";
import { rgb } from "@/engine/palette";
import { world } from "@/engine/world";
import { HOUSE, JOURNEY, KEYS, SCREEN, frameAt } from "./plan";

const { marks, seconds } = JOURNEY;

export function Screen() {
  const { mesh, map, uniforms, reel } = useMemo(() => {
    const map = new THREE.Texture();
    // One cut must never cost a frame: small pictures, ready in memory, and nothing computed on arrival.
    map.generateMipmaps = false;
    map.minFilter = THREE.LinearFilter;
    map.colorSpace = THREE.NoColorSpace;
    const uniforms = { uMap: { value: map }, uOpen: { value: 0 }, uDark: { value: new THREE.Vector3(...rgb("#0B0E2A")) } };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.w, SCREEN.h), new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms,
      vertexShader: `out vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uOpen; uniform vec3 uDark; in vec2 vAt; out vec4 color;
void main() { vec3 c = texture(uMap, vAt).rgb; color = vec4(abs(vAt.y - .5) * 2. < uOpen ? c : uDark, 1.); }`,
    }));
    mesh.position.set(HOUSE.x, SCREEN.y + SCREEN.h / 2, HOUSE.front + 0.12);
    return { mesh, map, uniforms, reel: { frames: [] as (HTMLCanvasElement | undefined)[], shown: -1 } };
  }, []);
  useEffect(() => {
    let gone = false;
    const frames = Array.from({ length: KEYS }, (_, i) => { const im = new Image(); im.src = `/stations/arteniq/${String(i).padStart(2, "0")}.webp`; return im; });
    const w = Math.min(1280, Math.max(512, Math.round(innerWidth * Math.min(devicePixelRatio, 2) * 0.62))), h = Math.round((w * SCREEN.h) / SCREEN.w);
    void world.wait(Promise.all(frames.map((im) => im.decode().then(() => {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d", { willReadFrequently: true })!.drawImage(im, 0, 0, w, h);
      return c;
    }).catch(() => undefined)))).then((list) => { if (!gone) { reel.frames = list; world.touch(); } });
    return () => { gone = true; reel.frames = []; reel.shown = -1; map.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); };
  }, [map, mesh, reel]);
  useFrame(() => {
    const place = world.place;
    if (!place) return;
    const slug = place.segment.station.slug, u = slug === "arteniq" ? place.u : place.segment.station.order < 6 ? 0 : 1, n = frameAt(u), im = reel.frames[n];
    uniforms.uOpen.value = im ? smooth(0, 0.55, (u - marks.lands) * seconds) : 0;
    if (n === reel.shown || !im) return;
    reel.shown = n;
    map.image = im;
    map.needsUpdate = true;
  }, 5);
  return <primitive object={mesh} />;
}
