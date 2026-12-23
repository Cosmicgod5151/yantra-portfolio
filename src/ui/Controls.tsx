"use client";
// Always at hand, top right: the sound, the night running by itself, and the plain page.
// The sound button says what a press will do, in words and with a small horn.
import { soundOn, toggle } from "@/audio";
import { useSignal } from "@/engine/signal";
import { drop, pause, run, running } from "./run";

export function Controls() {
  const on = useSignal(soundOn, false), going = useSignal(running, false);
  return (
    <div className="corner" data-quiet>
      <button type="button" className="corner-link sound" onClick={toggle}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M2 9h5l7-6v18l-7-6H2z" fill="currentColor" />
          {on ? <path d="M17 8a5.6 5.6 0 0 1 0 8M19.6 5a10 10 0 0 1 0 14" fill="none" stroke="currentColor" strokeWidth="2.2" /> : <path d="M17 9l6 6M23 9l-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" />}
        </svg>
        <span>{on ? "Turn sound off" : "Turn sound on"}</span>
      </button>
      <button type="button" className="corner-link needs-3d runs" onClick={() => (going ? pause() : run())}>{going ? "Pause" : "Let it run"}</button>
      <a className="corner-link" href="/read">Read instead</a>
    </div>
  );
}

/** Turns sound on, drops the star and hands the night back once it has hopped down the name. */
export function DropButton() {
  return <button type="button" className="block-button needs-3d drop" onClick={(e) => { if (e.detail) e.currentTarget.blur(); drop(); }}>Drop the marble</button>;
}
