"use client";
import { world } from "@/engine/world";
import { run } from "@/ui/run";

/** Back to dusk, and the whole night once more. */
export function Again() {
  return <button type="button" className="line-button needs-3d" onClick={() => { world.jump?.(0); run(); }}>Run it again</button>;
}
