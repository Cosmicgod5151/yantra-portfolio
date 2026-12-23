"use client";
import type { ReactNode } from "react";
import { world } from "@/engine/world";
import { run } from "@/ui/run";

/** Back to dusk, and the whole night once more. Where nothing can run by itself it is a plain link to the start. */
export function Again() {
  return (
    <>
      <button type="button" className="line-button needs-3d runs" onClick={() => { world.jump?.(0); run(); }}>Run it again</button>
      <a className="line-button to-start" href="#opening">Back to the start</a>
    </>
  );
}
/** A link to another station. It glides there, like the marks on the scale. */
export function GoTo({ slug, children }: { slug: string; children: ReactNode }) {
  return <a href={`#${slug}`} onClick={(e) => {
    if (!world.glide || !world.night) return;
    e.preventDefault();
    world.glide(world.night.progress(slug, 0.3), 2);
  }}>{children}</a>;
}
