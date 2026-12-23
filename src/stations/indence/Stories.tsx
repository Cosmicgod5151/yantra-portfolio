"use client";
// Two small doors in the wall. Behind each is a short story about how he works. A story takes the place of
// the level's words, and the instrument beside it changes with it. Escape or Close brings the level back.
import { useEffect, useRef, type ReactNode } from "react";
import { clip, touch } from "@/audio";
import { useSignal } from "@/engine/signal";
import { world } from "@/engine/world";
import { fixed, flipped, story, wordSearch } from "./state";

type Door = 3 | 4;
function open(k: Door) { clip("latch", 0.3); story.set(k); }
function close() { if (!story.value) return; clip("latch", 0.22, 0.85); story.set(0); wordSearch.set(true); }

export function SideDoor({ to, children }: { to: Door; children: ReactNode }) {
  return <button type="button" className="side-door" aria-expanded={useSignal(story, 0) === to} aria-controls={`story-${to}`} data-door={to} onClick={() => open(to)}>{children}</button>;
}

/** Shows the level's own words, or the story behind its door. */
export function Room({ door, tale, children }: { door: Door; tale: ReactNode; children: ReactNode }) {
  const here = useSignal(story, 0) === door, box = useRef<HTMLDivElement>(null), was = useRef(false);
  useEffect(() => {
    if (here) {
      was.current = true;
      const title = box.current?.querySelector<HTMLElement>("h3");
      if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    }
    else if (was.current) { was.current = false; document.querySelector<HTMLElement>(`[data-door="${door}"]`)?.focus({ preventScroll: true }); }
    if (!here) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    // Walking on closes the door behind you.
    const from = world.progress, off = world.listen(() => { if (Math.abs(world.progress - from) > 0.035) close(); });
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); off(); };
  }, [here, door]);
  return (
    <>
      <div className="level" hidden={here}>{children}</div>
      <div className="level tale" id={`story-${door}`} ref={box} hidden={!here}>
        {tale}
      </div>
    </>
  );
}

export const CloseDoor = () => <button type="button" className="text-button" onClick={close}>Close the door</button>;

/** Story one: turn the word search off and lose one of the two voices. */
export function Switch() {
  const on = useSignal(wordSearch, true);
  return (
    <button type="button" className="switch" role="switch" aria-checked={on} onClick={() => {
      wordSearch.set(!on);
      touch({ voice: "stone", note: "D4", force: 0.45 });
      if (!on) touch({ voice: "stone", note: "A4", force: 0.45 });
    }}><i aria-hidden="true" /><span>Exact-word search is {on ? "on" : "off"}</span></button>
  );
}
export const LogLine = () => <p><code className="log">Sparse terms: 0</code></p>;

/** Story two: the same questions before and after the fix. */
export function Flip({ before, after, better, worse }: { before: ReactNode; after: ReactNode; better: ReactNode; worse: ReactNode }) {
  const done = useSignal(fixed, false);
  const set = (v: boolean) => { if (v === fixed.value) return; flipped.now(); fixed.set(v); for (let i = 0; i < 5; i++) setTimeout(() => clip("tick", 0.12, 0.8 + i * 0.12), i * 90); };
  return (
    <>
      <div className="flip" role="group" aria-label="His ranking">
        <button type="button" className="chip" aria-pressed={!done} onClick={() => set(false)}>Before the fix</button>
        <button type="button" className="chip" aria-pressed={done} onClick={() => set(true)}>After the fix</button>
      </div>
      <p role="status">{done
        ? <>Now {after} land in the top ten. The right paper moved up for {better} questions. For {worse} it moved down: they are the blue blocks.</>
        : <>Only {before} of them land in the top ten, between the first block and the post.</>}</p>
    </>
  );
}
