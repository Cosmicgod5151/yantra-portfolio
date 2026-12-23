"use client";
import { useSignal } from "@/engine/signal";
import { side, type Side } from "./fork";
import { world } from "@/engine/world";

const SIDES: [Side, string][] = [["hiring", "I'm hiring"], ["website", "I need a website"]];
export function Choice() {
  const now = useSignal(side, null);
  return (
    <fieldset>
      <legend>What brings you here?</legend>
      {SIDES.map(([id, name]) => <label key={id}><input type="radio" name="side" checked={now === id} onChange={() => { side.set(id); world.stir(1); }} />{name}</label>)}
    </fieldset>
  );
}
