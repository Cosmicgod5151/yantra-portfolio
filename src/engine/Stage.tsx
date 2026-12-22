"use client";
// The 3D world. One canvas behind the words, one loop that reads the one number.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, lazy, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import * as THREE from "three";
import { stations } from "@/stations/generated/data";
import { scenes } from "@/stations/generated/scenes";
import type { Layout, StationProps } from "./contract";
import { Grains, STARS, grainUniforms, skyMatrix, starAt } from "./Grains";
import { FOV, aim, skyPlane, viewAt, type View } from "./lens";
import { Marble } from "./Marble";
import { clamp } from "./math";
import { Night } from "./night";
import { SKY, blend } from "./palette";
import { quality, watchFrames } from "./quality";
import { useSignal } from "./signal";
import { Sky, skyUniforms } from "./Sky";
import { ShadowPass, setTime, shared } from "./toon";
import { world } from "./world";

const parts: Record<string, ComponentType<StationProps>> = Object.fromEntries(Object.entries(scenes).map(([slug, get]) => [slug, lazy(() => world.wait(get()))]));

/** The view of the current frame, for anything that needs to know what is on screen. */
export const now: { view: View | null; camera: THREE.PerspectiveCamera | null; calls: number; triangles: number } = { view: null, camera: null, calls: 0, triangles: 0 };

function Loop({ night }: { night: Night }) {
  const { gl, scene, size } = useThree();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const shadow = useMemo(() => new ShadowPass(), []);
  const { shadow: detail } = useSignal(quality);
  useEffect(() => { shadow.resize(detail); world.touch(); }, [shadow, detail]);
  useEffect(() => () => shadow.dispose(), [shadow]);
  useEffect(() => {
    now.camera = starAt.camera = camera;
    gl.info.autoReset = false;
    world.stats = () => ({ calls: now.calls, triangles: now.triangles });
    world.qualityName = () => quality.value.name;
  }, [camera, gl]);
  const state = useMemo(() => ({ progress: -1, changes: -1, awake: 0 }), []);
  // No stars behind words that never move: anything on the page marked data-quiet.
  useEffect(() => {
    const measure = () => {
      const all = document.querySelectorAll("[data-quiet]"), pad = 10;
      grainUniforms.uQuiet.value.forEach((v, i) => {
        const r = all[i]?.getBoundingClientRect();
        if (r?.width) v.set(((r.left - pad) / size.width) * 2 - 1, 1 - ((r.bottom + pad) / size.height) * 2, ((r.right + pad) / size.width) * 2 - 1, 1 - ((r.top - pad) / size.height) * 2);
        else v.set(9, 9, 9, 9);
      });
      world.touch();
    };
    measure();
    world.wait(document.fonts.ready.then(measure));
  }, [size]);

  // First: read the world (the scroll driver has already moved it on) and point the camera.
  useFrame(() => {
    const place = world.place ?? night.locate(world.progress), aspect = size.width / size.height;
    const m = setTime(place.time);
    SKY.dusk.forEach((c, i) => blend(m, c, SKY.night[i], SKY.dawn[i]).forEach((v, k) => { skyUniforms.uBands.value[i * 3 + k] = v; }));
    const view = viewAt(night, place, aspect, night.marble(place.segment, place.u), size.height);
    now.view = view;
    skyUniforms.uHorizon.value = view.horizon;
    shared.uHorizonPx.value = (1 - view.horizon) * size.height * gl.getPixelRatio();
    aim(camera, view, aspect);
    skyPlane(camera, view, skyMatrix);
    const dpr = gl.getPixelRatio();
    grainUniforms.uScale.value = (size.height * dpr) / (2 * Math.tan((FOV * Math.PI) / 360));
    grainUniforms.uPixel.value = dpr;
    grainUniforms.uAspect.value = aspect;
    grainUniforms.uStar.value = 1.25 * clamp(size.height / 900, 0.95, 1.6);
    STARS.share = (size.width * size.height * view.horizon) / (1440 * 560);
  }, 1);

  // Last: draw, but only if something changed. A still world costs nothing.
  useFrame((_, dt) => {
    if (state.progress === world.progress && state.changes === world.changes && state.awake <= 0) return;
    state.awake = state.progress === world.progress && state.changes === world.changes ? state.awake - 1 : 3;
    state.progress = world.progress;
    state.changes = world.changes;
    gl.info.reset();
    const v = now.view!;
    shadow.render(gl, scene, v.cover, v.fine);
    gl.render(scene, camera);
    now.calls = gl.info.render.calls;
    now.triangles = gl.info.render.triangles;
    watchFrames(dt);
    if (!world.ready && scene.getObjectByName("station")) { world.ready = true; world.touch(); }
  }, 1000);
  return null;
}

/** Only the station we are in and its neighbours exist. */
function Stations({ night }: { night: Night }) {
  const [here, setHere] = useState(() => world.place?.segment.index ?? 0);
  useEffect(() => world.listen(() => { const i = world.place?.segment.index ?? 0; setHere((old) => (old === i ? old : i)); }), []);
  return night.segments.filter((s) => Math.abs(s.index - here) <= 1).map((s) => {
    const Part = parts[s.station.slug];
    return (
      <Suspense key={s.station.slug} fallback={null}>
        <group position={s.at} name="station"><Part station={s.station} layout={night.layout} /></group>
      </Suspense>
    );
  });
}

class Safe extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.warn("The 3D world stopped. The words and pictures still work.", error); this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function Stage({ onFail }: { onFail: () => void }) {
  const [layout, setLayout] = useState<Layout>(() => (innerWidth / innerHeight < 0.8 ? "tall" : "wide"));
  const { dpr } = useSignal(quality);
  useEffect(() => {
    const check = () => setLayout(innerWidth / innerHeight < 0.8 ? "tall" : "wide");
    addEventListener("resize", check);
    return () => removeEventListener("resize", check);
  }, []);
  const night = useMemo(() => { world.setup(stations, layout); return world.night!; }, [layout]);
  return (
    <Safe onFail={onFail}>
      <Canvas
        flat linear frameloop="always" dpr={[Math.min(1, dpr), dpr]}
        gl={{ antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" }}
        camera={{ manual: true, fov: FOV, near: 1, far: 1000 } as never}
        onCreated={({ gl }) => { gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onFail(); }); }}
      >
        <Loop night={night} />
        <Sky />
        <Grains night={night} />
        <Stations night={night} />
        <Marble night={night} />
      </Canvas>
    </Safe>
  );
}
