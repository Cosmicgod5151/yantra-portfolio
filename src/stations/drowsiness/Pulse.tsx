"use client";
// The one control: any pulse, from slow to fast. A real slider, drawn as a stone channel with the marble in it.
// It has no numbers, because a drawn pulse isn't a measurement. The answer is the one the network always gave.
import { useId, type CSSProperties } from "react";
import { useSignal } from "@/engine/signal";
import { give, pulse } from "./heart";

const STEPS = 12, WORDS = ["Very slow", "Slow", "Medium", "Fast", "Very fast"];
const word = (v: number) => WORDS[Math.min(WORDS.length - 1, Math.floor(v * WORDS.length))];

export function Pulse() {
  const v = useSignal(pulse, 0.5), id = useId();
  return (
    <div className="pulse">
      <label htmlFor={id}>Set any pulse you like.</label>
      <div className="pulse-row">
        <span aria-hidden="true">slow</span>
        <div className="pulse-way" style={{ "--v": v } as CSSProperties}>
          <input id={id} name="pulse" type="range" min={0} max={STEPS} step={1} value={Math.round(v * STEPS)} aria-valuetext={word(v).toLowerCase()} onChange={(e) => give(Number(e.target.value) / STEPS)} />
        </div>
        <span aria-hidden="true">fast</span>
      </div>
      <output htmlFor={id} aria-live="polite">{word(v)} pulse. The dial says drowsy.</output>
    </div>
  );
}
