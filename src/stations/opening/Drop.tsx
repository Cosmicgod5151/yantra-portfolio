"use client";
import { world } from "@/engine/world";

/** Lets the star fall. The page scrolls itself to the end of the opening, and the marble goes with it. */
export function Drop() {
  return <button type="button" className="press" onClick={() => world.scrollTo?.(world.night?.progress("opening", 1) ?? 0, 8)}>Drop the marble</button>;
}
