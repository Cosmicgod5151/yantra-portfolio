"use client";
// Connects the page to the one number. Scrolling sets progress; seek and "Let it run" move the scroll.
import Lenis from "lenis";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { clamp, find, lerp } from "@/engine/math";
import { hourAt } from "@/engine/night";
import { door } from "./door";
import { world } from "@/engine/world";
import * as sound from "@/audio";
import { pause, runStep, running } from "./run";

const TAKES_OVER = ["wheel", "touchmove", "keydown"] as const;

export interface Stop { slug: string; title: string; start: number; end: number; posterAt?: number; time: [number, number]; own: number }

/** Pairs of scroll position and progress, both rising. */
let ys: number[] = [0, 1], ps: number[] = [0, 1];
const progressAt = (y: number) => { const i = Math.min(find(ys, y), ys.length - 2); return clamp(lerp(ps[i], ps[i + 1], clamp((y - ys[i]) / (ys[i + 1] - ys[i] || 1)))); };
export const scrollFor = (p: number) => { const i = Math.min(find(ps, p), ps.length - 2); return lerp(ys[i], ys[i + 1], clamp((p - ps[i]) / (ps[i + 1] - ps[i] || 1e-9))); };

/** Every block of words: where it stands still, how much of it is lit, and whether it is on its way out. */
let beats: { el: HTMLElement; from: number; to: number; lit: number; leaving: boolean; state: string }[] = [];
const SWEEP = 0.34;
/** Words light up this much of a screen before they stand still. */
const EARLY = 0.15;

/**
 * Words never slide across the picture. They stand still while a slanted edge of light crosses the
 * screen and brings them in; later a shadow with the same edge takes them away, left to right, the way
 * it would on a sundial. Once started, a sweep always finishes, so no word is ever left cut in half.
 */
function light(y: number, dt: number) {
  const early = innerHeight * EARLY;
  let changed = false;
  const wanted = (b: (typeof beats)[number]) => y > b.from - early && y < b.to + early / 3;
  // One block at a time: the next waits until the last is quite gone.
  const leaving = beats.find((b) => b.lit > 0 && !wanted(b));
  for (const b of beats) {
    const goal = wanted(b) ? 1 : 0;
    if (goal && b.lit === 0 && leaving && dt) continue;
    if (b.lit === 0 || b.lit === 1) b.leaving = y > (b.from + b.to) / 2;
    b.lit = dt ? clamp(b.lit + Math.sign(goal - b.lit) * (dt / (goal ? SWEEP : SWEEP / 2))) : goal;
    const e = (b.leaving ? 1 - b.lit : b.lit) * 122, state = b.lit ? "in" : "out";
    const clip = b.lit === 1 ? "none" : !b.lit ? "polygon(0 0, 0 0, 0 0)" : b.leaving ? `polygon(${e - 22}% 0, 130% 0, 130% 100%, ${e}% 100%)` : `polygon(0 0, ${e - 22}% 0, ${e}% 100%, 0 100%)`;
    const move = !b.lit ? "none" : y < b.from ? `0 ${(y - b.from).toFixed(1)}px` : y > b.to ? `0 ${(y - b.to).toFixed(1)}px` : "none";
    if (b.el.style.clipPath !== clip) b.el.style.clipPath = clip;
    if (b.el.style.translate !== move) b.el.style.translate = move;
    if (b.state !== state) { b.el.dataset.light = b.state = state; changed = true; }
  }
  return changed;
}

function measure(stops: Stop[]) {
  const old = beats;
  beats = [];
  const pairs: [number, number][] = [[0, 0]], top = (el: Element) => el.getBoundingClientRect().top + scrollY;
  const end = document.documentElement.scrollHeight - innerHeight;
  stops.forEach((s, i) => {
    const section = document.getElementById(s.slug);
    if (!section) return;
    if (i) pairs.push([top(section) - innerHeight * 0.2, s.start]);
    section.querySelectorAll<HTMLElement>("[data-from]").forEach((beat) => {
      const stay = beat.firstElementChild as HTMLElement, y = top(beat), end = y + Math.max(1, beat.offsetHeight - stay.offsetHeight);
      const was = old.find((x) => x.el === stay);
      beats.push({ el: stay, from: y, to: end, lit: was?.lit ?? 0, leaving: was?.leaving ?? false, state: was?.state ?? "" });
      // The marble is there by the time the words light up, so no instrument stands empty beside them.
      pairs.push([y - innerHeight * EARLY, lerp(s.start, s.end, Number(beat.dataset.from))], [end, lerp(s.start, s.end, Number(beat.dataset.to))]);
    });
  });
  // The first words are there from the start and the last ones stay to the end.
  const last = beats[beats.length - 1];
  if (beats[0]) beats[0].from = Math.min(beats[0].from, 0);
  if (last && Number(last.el.parentElement!.dataset.to) >= 1) last.to = Math.max(last.to, end);
  pairs.push([Math.max(1, end), 1]);
  // Both lists must rise, or the marble would jump.
  ys = []; ps = [];
  for (const [y, p] of pairs) {
    const y2 = clamp(y, 0, Math.max(1, end));
    if (ys.length && (y2 <= ys[ys.length - 1] || p < ps[ps.length - 1])) continue;
    ys.push(y2); ps.push(p);
  }
  if (ps[ps.length - 1] < 1) { if (ys[ys.length - 1] >= end - 1) ps[ps.length - 1] = 1; else { ys.push(Math.max(1, end)); ps.push(1); } }
}

/** Signs that somebody is here. */
const SIGNS = ["pointermove", "pointerdown", "touchstart", "wheel", "keydown", "scroll"];

/** A graphics chip, that is. Drawing this world on the processor alone would freeze the page. */
export function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch { return false; }
}

export function Driver({ stops }: { stops: Stop[] }) {
  const [Stage, setStage] = useState<ComponentType<{ onFail: () => void }> | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = new URLSearchParams(location.search), root = document.documentElement;
    world.still = query.has("shoot");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    world.reduced = calm.matches && !world.still;
    history.scrollRestoration = "manual";

    const lenis = world.still || world.reduced ? null : new Lenis({ lerp: 0.12, wheelMultiplier: 0.9, anchors: false });
    let held: number | null = null, stillAt = -1;
    /** The words on screen ask the stars behind them to be quiet. Mark them with data-quiet. */
    const hush = () => {
      const boxes = [...document.querySelectorAll("[data-quiet]")].filter((el) => !el.closest('[data-light="out"]')).map((el) => el.getBoundingClientRect())
        .filter((r) => r.width && r.bottom > 0 && r.top < innerHeight).slice(0, 4)
        .map((r) => [(r.left / innerWidth) * 2 - 1, 1 - (r.top / innerHeight) * 2, (r.right / innerWidth) * 2 - 1, 1 - (r.bottom / innerHeight) * 2]);
      if (String(boxes) !== String(world.quiet)) { world.quiet = boxes; world.touch(); }
    };
    const read = () => {
      hush();
      if (held !== null) return;
      const p = progressAt(scrollY);
      if (!world.reduced) { world.target = p; return; }
      // Reduced motion: no travel. Fade between still frames, one per block of words.
      const next = stillFor(p, stops);
      if (next === stillAt) return;
      const first = stillAt < 0;
      stillAt = next;
      if (first || !box.current) { world.seek(next); return; }
      box.current.style.opacity = "0";
      setTimeout(() => { world.seek(stillAt); if (box.current) box.current.style.opacity = "1"; }, 200);
    };
    const fit = () => { measure(stops); lenis?.resize(); light(scrollY, 0); read(); };
    const seek = (p: number) => {
      held = p;
      const y = scrollFor(p);
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      scrollTo({ top: y, behavior: "instant" });
      world.seek(p);
      requestAnimationFrame(() => requestAnimationFrame(() => { held = world.still ? p : null; }));
    };
    world.jump = seek;
    // Any link to a station travels there, and stops where its first words stand.
    const travel = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]'), s = link && stops.find((x) => "#" + x.slug === link.getAttribute("href"));
      if (!s || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      link.closest<HTMLElement>("[popover]")?.hidePopover();
      world.heading = s.slug;
      world.touch();
      world.glide?.(door(s), 1.6);
      history.replaceState(null, "", "#" + s.slug);
      // The keyboard goes along: the next Tab starts at the words you came for.
      setTimeout(() => {
        const title = document.getElementById(s.slug)?.querySelector<HTMLElement>("h1, h2, h3");
        if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
      }, world.reduced ? 60 : 1700);
    };
    addEventListener("click", travel);
    world.glide = (p, seconds) => {
      held = null;
      pause();
      if (lenis) lenis.scrollTo(scrollFor(p), { duration: seconds, force: true, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
      else scrollTo({ top: scrollFor(p), behavior: "instant" });
    };

    // A visitor who scrolls, swipes or uses the arrow keys takes the marble back.
    const taken = (e: Event) => {
      if (!running.value) return;
      // Other keys don't move the page, and Space on a button presses the button.
      if (e instanceof KeyboardEvent && (!/^(Arrow|Page|Home|End| )/.test(e.key) || (e.key === " " && (e.target as Element).closest?.("button, a, input, select, textarea, summary")))) return;
      pause();
      held = null;
    };
    for (const e of TAKES_OVER) addEventListener(e, taken, { passive: true });

    let frame = 0, last = performance.now(), wasRunning = false;
    const loop = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000), auto = runStep(dt);
      if (auto !== null) {
        // The page follows the marble, instead of the other way round.
        held = auto;
        world.target = auto;
        const y = scrollFor(auto);
        if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
        else scrollTo({ top: y, behavior: "instant" });
      } else if (wasRunning) requestAnimationFrame(() => { held = null; });
      wasRunning = auto !== null;
      lenis?.raf(t);
      if (light(scrollY, world.still || world.reduced ? 0 : dt)) hush();
      world.step(dt);
      sound.tick(dt);
      last = t;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    root.dataset.driven = "";
    fit();
    const sizes = new ResizeObserver(fit);
    sizes.observe(document.querySelector("main")!);
    addEventListener("resize", fit);
    addEventListener("scroll", read, { passive: true });
    // Tabbing into words that aren't lit brings them into the light.
    const focus = (e: FocusEvent) => {
      const b = beats.find((x) => x.el.contains(e.target as Node));
      if (!b || (scrollY >= b.from - 1 && scrollY <= b.to + 1)) return;
      pause();
      held = null;
      const y = scrollY < b.from ? b.from + 1 : b.to - 1;
      if (lenis) lenis.scrollTo(y, { duration: 0.5, force: true }); else scrollTo({ top: y, behavior: "instant" });
    };
    addEventListener("focusin", focus);
    // The sounds are fetched when a hand comes near a button that makes sound, not before.
    const near = (e: Event) => { if ((e.target as Element).closest?.(".sound, .drop")) { sound.warm(); removeEventListener("pointerover", near); removeEventListener("focusin", near); } };
    addEventListener("pointerover", near);
    addEventListener("focusin", near);
    document.fonts?.ready.then(fit);
    if (location.hash) { const s = stops.find((x) => "#" + x.slug === location.hash); if (s) { world.heading = s.slug; seek(door(s)); } }

    if (process.env.NODE_ENV !== "production" || world.still || query.has("test")) {
      (window as unknown as { __world: unknown }).__world = {
        seek, get progress() { return world.progress; }, get ready() { return world.ready; }, get place() { return world.place && { slug: world.place.segment.station.slug, u: world.place.u, time: world.place.time }; },
        stops, scrollFor, world, settled: () => world.settled, stats: () => world.stats?.() ?? { calls: 0, triangles: 0 }, quality: () => world.qualityName?.() ?? "none",
        record: async (o: object) => (await import("@/audio/record")).record(o),
      };
    }

    // Words first. The 3D comes after, and only if this browser can draw it.
    let gone = false;
    if (query.get("3d") === "off" || (query.get("3d") !== "on" && !hasWebGL())) root.dataset.world = "off";
    else {
      const start = () => Promise.all([import("@/engine/Stage"), import("@/engine/quality")]).then(([m, q]) => {
        if (gone) return;
        if (query.has("quality")) q.setQuality(query.get("quality") as "low"); else q.chooseQuality();
        setStage(() => m.default);
      }).catch(() => { root.dataset.world = "off"; });
      // The words and the still picture come first and answer at once. The heavy work begins with the visitor's
      // first move, or after a few quiet seconds.
      let begun = false;
      const begin = () => {
        if (begun || gone) return;
        begun = true;
        for (const e of SIGNS) removeEventListener(e, begin);
        void start();
      };
      if (world.still) begin();
      else {
        for (const e of SIGNS) addEventListener(e, begin, { passive: true });
        const later = () => setTimeout(begin, 3500);
        if (document.readyState === "complete") later(); else addEventListener("load", later, { once: true });
      }
    }
    const off = world.listen(() => {
      if (world.ready && root.dataset.world !== "on") root.dataset.world = "on";
      // Words turn from pale to dark at the moment the sky is halfway to morning.
      const p = world.progress, s = stops.find((x) => p < x.end) ?? stops[stops.length - 1], t = world.place?.time ?? hourAt(s, (p - s.start) / (s.end - s.start || 1)), sky = t < 0.18 ? "dusk" : t < 0.82 ? "night" : "dawn";
      if (root.dataset.sky !== sky) root.dataset.sky = sky;
      const at = world.place?.segment.station.slug ?? s.slug;
      if (at && root.dataset.at !== at) root.dataset.at = at;
    });
    return () => {
      gone = true;
      off(); cancelAnimationFrame(frame); sizes.disconnect(); lenis?.destroy();
      removeEventListener("resize", fit); removeEventListener("scroll", read); removeEventListener("focusin", focus);
      removeEventListener("pointerover", near); removeEventListener("focusin", near);
      removeEventListener("click", travel);
      world.glide = world.jump = null;
      for (const e of TAKES_OVER) removeEventListener(e, taken);
      pause();
    };
  }, [stops]);

  return <div className="stage" ref={box} aria-hidden="true">{Stage && <Stage onFail={() => { document.documentElement.dataset.world = "off"; setStage(null); }} />}</div>;
}

/** The still picture for a place in the night: the middle of the block of words we are in. */
function stillFor(p: number, stops: Stop[]) {
  let best = p, near = Infinity;
  for (const s of stops) document.getElementById(s.slug)?.querySelectorAll<HTMLElement>("[data-from]").forEach((b) => {
    const a = lerp(s.start, s.end, Number(b.dataset.from)), z = lerp(s.start, s.end, Number(b.dataset.to)), mid = (a + z) / 2;
    const off = p >= a && p <= z ? 0 : Math.min(Math.abs(p - a), Math.abs(p - z));
    if (off < near) { near = off; best = mid; }
  });
  return best;
}
