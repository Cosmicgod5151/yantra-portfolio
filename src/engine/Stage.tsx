"use client";
// The 3D world. One canvas behind the words, one loop that reads the one number.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, lazy, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import * as THREE from "three";
import { stations } from "@/stations/generated/data";
import { scenes } from "@/stations/generated/scenes";
import type { Layout, StationProps } from "./contract";
import { eyes } from "@/audio";
import { Grains, grainUniforms, grainsAt, grainsInShape, layChart, setBlocked, skyMatrix, starAt } from "./Grains";
import { placeHotspots } from "./hotspots";
import { FOV, aim, skyPlane, viewAt, type View } from "./lens";
import { Marble } from "./Marble";
import { Night } from "./night";
import { SKY, blend } from "./palette";
import { quality, rescue, watchFrames } from "./quality";
import { useSignal } from "./signal";
import { Sky, skyUniforms } from "./Sky";
import { ShadowPass, setTime, shared } from "./toon";
import { world } from "./world";

const parts: Record<string, ComponentType<StationProps>> = Object.fromEntries(Object.entries(scenes).map(([slug, get]) => [slug, lazy(() => world.wait(get()))]));

/** The view of the current frame, for anything that needs to know what is on screen. */
export const now: { view: View | null; camera: THREE.PerspectiveCamera | null; calls: number; triangles: number } = { view: null, camera: null, calls: 0, triangles: 0 };

const hand = { x: 9, y: 9, on: 0 };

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
    const ray = new THREE.Raycaster(), spot = new THREE.Vector2();
    setBlocked((x, y) => {
      ray.setFromCamera(spot.set(x, y), camera);
      const hits = ray.intersectObjects(scene.children.filter((c) => c.name === "station"), true);
      // The endless floor is drawn only up to the horizon, so it can't hide a star above it.
      return hits.some((h) => !(h.object.userData.floor && 0.5 - y / 2 < (now.view?.horizon ?? 1)));
    });
  }, [camera, gl, scene]);
  const state = useMemo(() => ({ progress: -1, changes: -1, awake: 0, centre: new THREE.Vector3() }), []);

  // Where things are on screen, for the sound: left, middle or right.
  useEffect(() => {
    const probe = new THREE.PerspectiveCamera(), v = new THREE.Vector3();
    eyes.now = {
      pan: (p) => {
        const place = night.locate(p), at = night.marble(place.segment, place.u), aspect = innerWidth / innerHeight;
        aim(probe, viewAt(night, place, aspect, at), aspect);
        return Math.max(-1, Math.min(1, v.set(...at).project(probe).x)) || 0;
      },
      grains: (p) => grainsAt.now(p),
    };
  }, [night]);

  // Grains in a shape move aside for the visitor's hand, and close again behind it.
  useEffect(() => {
    if (world.still) return;
    const move = (e: PointerEvent) => { hand.x = (e.clientX / innerWidth) * 2 - 1; hand.y = 1 - (e.clientY / innerHeight) * 2; hand.on = 1; if (grainsInShape()) world.stir(0.5); };
    const leave = () => { hand.on = 0; world.stir(0.6); };
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    addEventListener("pointercancel", leave);
    return () => { removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", leave); removeEventListener("pointercancel", leave); };
  }, []);
  useFrame((_, dt) => {
    const p = grainUniforms.uPointer.value, k = 1 - Math.exp(-9 * dt);
    p.set(p.x + (hand.x - p.x) * k, p.y + (hand.y - p.y) * k, p.z + (hand.on - p.z) * k);
  }, 2);

  // First: read the world (the scroll driver has already moved it on) and point the camera.
  useFrame(() => {
    const place = world.place ?? night.locate(world.progress), aspect = size.width / size.height;
    const m = setTime(place.time);
    SKY.dusk.forEach((c, i) => blend(m, c, SKY.night[i], SKY.dawn[i]).forEach((v, k) => { skyUniforms.uBands.value[i * 3 + k] = v; }));
    const view = viewAt(night, place, aspect, night.marble(place.segment, place.u));
    now.view = view;
    skyUniforms.uHorizon.value = view.horizon;
    shared.uHorizonPx.value = (1 - view.horizon) * size.height * gl.getPixelRatio();
    aim(camera, view, aspect);
    skyPlane(camera, view, skyMatrix);
    layChart(size.width, size.height * Math.max(0.25, view.horizon));
    const dpr = gl.getPixelRatio();
    grainUniforms.uScale.value = (size.height * dpr) / (2 * Math.tan((FOV * Math.PI) / 360));
    grainUniforms.uPixel.value = dpr;
    grainUniforms.uAspect.value = aspect;
  }, 1);

  // Last: draw, but only if something changed. A still world costs nothing.
  useFrame((_, dt) => {
    if (state.progress === world.progress && state.changes === world.changes && state.awake <= 0 && world.clock >= world.awakeUntil) return;
    state.awake = state.progress === world.progress && state.changes === world.changes ? state.awake - 1 : 3;
    state.progress = world.progress;
    state.changes = world.changes;
    gl.info.reset();
    const v = now.view!;
    shadow.render(gl, scene, state.centre.set(...v.look), v.radius * 1.35);
    gl.render(scene, camera);
    placeHotspots(night, world.place!, camera, size.width, size.height);
    now.calls = gl.info.render.calls;
    now.triangles = gl.info.render.triangles;
    watchFrames(dt);
    if (!world.ready && scene.getObjectByName("station")) { world.ready = true; world.touch(); }
  }, 1000);
  return null;
}

/** Says that a station's scene has loaded and stands in the world. */
function Standing({ slug }: { slug: string }) {
  useEffect(() => { world.standing.add(slug); world.touch(); return () => { world.standing.delete(slug); }; }, [slug]);
  return null;
}

/** Only the station we are in and its neighbours exist. */
function Stations({ night }: { night: Night }) {
  const [here, setHere] = useState(() => world.place?.segment.index ?? 0);
  useEffect(() => world.listen(() => { const i = world.place?.segment.index ?? 0; setHere((old) => (old === i ? old : i)); }), []);
  // Where a jump leads is built at once, while the marble is still on its way.
  const [ahead, setAhead] = useState(world.heading);
  useEffect(() => world.listen(() => setAhead((old) => (old === world.heading ? old : world.heading))), []);
  // The one in view first. The others follow in quiet moments, so the first seconds stay smooth.
  const [reach, setReach] = useState(world.still || world.reduced ? 1 : 0);
  useEffect(() => {
    if (reach) return;
    const quiet = (f: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 300));
    let gone = false;
    const off = world.listen(() => {
      if (!world.ready) return;
      off();
      quiet(() => { if (!gone) setReach(1); });
      // The rest of the night is fetched ahead, so a lost connection doesn't stop it.
      if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) setTimeout(() => { for (const get of Object.values(scenes)) quiet(() => { if (!gone) get().catch(() => {}); }); }, 1500);
    });
    return () => { gone = true; off(); };
  }, [reach]);
  return night.segments.filter((s) => Math.abs(s.index - here) <= reach || s.station.slug === ahead).map((s) => {
    const Part = parts[s.station.slug];
    return (
      <Suspense key={s.station.slug} fallback={null}>
        <group position={s.at} name="station"><Part station={s.station} layout={night.layout} /></group>
        <Standing slug={s.station.slug} />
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
        onCreated={({ gl }) => { gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; rescue.now = onFail; gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onFail(); }); }}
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
