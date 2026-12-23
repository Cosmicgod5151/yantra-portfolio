// The visitor's choice at the fork. Kept apart from the 3D, because the page needs it before the 3D arrives.
import { clip, touch } from "@/audio";
import { signal } from "@/engine/signal";
import { world } from "@/engine/world";
import { pause } from "@/ui/run";

export type Side = "hiring" | "website";
export const side = signal<Side | null>(null);
/** The side somebody is pointing at: the crescent leans a little towards it, to show what a press would do. */
export const near = signal<Side | null>(null);
export const hint = (to: Side | null) => { near.set(to); world.stir(0.2); };
/** Tips the crescent. It is the visitor's marble now, so a night that runs by itself stops here. */
export function choose(to: Side) {
  if (side.value === to) return;
  pause();
  side.set(to);
  world.stir(0.2);
  // Stone gives way, then the marble arrives on the other side.
  const pan = to === "hiring" ? -0.6 : 0.6;
  clip("thud", 0.2, 0.8, pan / 2);
  clearTimeout(arriving);
  arriving = setTimeout(() => touch({ voice: "brass", step: to === "hiring" ? 2 : 4, force: 0.5, pan }), 620);
}
let arriving: ReturnType<typeof setTimeout> | undefined;
