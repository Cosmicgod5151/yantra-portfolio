"use client";
// Always at hand, top right: the plain page, the night running by itself, and the sound.
import { soundOn, toggle } from "@/audio";
import { useSignal } from "@/engine/signal";
import { drop, pause, run, running } from "./run";

export function Controls() {
  const on = useSignal(soundOn, false), going = useSignal(running, false);
  return (
    <div className="corner" data-quiet>
      <a className="corner-link corner-read" href="/read">Read instead</a>
      <button type="button" className="corner-link needs-3d" onClick={() => (going ? pause() : run())}>{going ? "Pause" : "Let it run"}</button>
      <button type="button" className="sound" aria-pressed={on} aria-label={on ? "Turn sound off" : "Turn sound on"} title={on ? "Turn sound off" : "Turn sound on"} onClick={toggle}>
        <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
          <path d="M3 10h5l7-6v20l-7-6H3z" fill="currentColor" />
          {on
            ? <path d="M18.5 9.5a6.4 6.4 0 0 1 0 9M21.6 6.2a11 11 0 0 1 0 15.6" fill="none" stroke="currentColor" strokeWidth="2.4" />
            : <path d="M18.5 10.5l7 7M25.5 10.5l-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" />}
        </svg>
      </button>
    </div>
  );
}

/** Turns sound on, drops the star and hands the night back once it has hopped down the name. */
export function DropButton() {
  return <button type="button" className="block-button needs-3d" onClick={drop}>Drop the marble</button>;
}
