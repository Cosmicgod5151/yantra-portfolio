"use client";
// The three things that are always in reach: read instead, run, sound.
import Link from "next/link";
import { soundOn, toggle } from "@/audio";
import { useSignal } from "@/engine/signal";
import { drop, pause, run, running } from "./run";

export function Controls() {
  const on = useSignal(soundOn, false), going = useSignal(running, false);
  return (
    <div className="controls ui">
      <Link className="control" href="/read" prefetch={false}>Read instead</Link>
      <button type="button" className="control needs-3d" aria-pressed={going} onClick={() => (going ? pause() : run())}>{going ? "Pause" : "Let it run"}</button>
      <button type="button" className="control sound" aria-pressed={on} onClick={toggle} aria-label={on ? "Turn sound off" : "Turn sound on"}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor" />
          {on ? <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" /> : <path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" strokeWidth="2" />}
        </svg>
      </button>
    </div>
  );
}

export function DropButton() {
  return <button type="button" className="button" onClick={drop}>Drop the marble</button>;
}
