"use client";
import type { ReactNode } from "react";
import { world } from "@/engine/world";

/** A link to another station. It glides there, like the marks on the scale. */
export function GoTo({ slug, children }: { slug: string; children: ReactNode }) {
  return <a href={`#${slug}`} onClick={(e) => {
    if (!world.glide || !world.night) return;
    e.preventDefault();
    world.glide(slug === "opening" ? 0 : world.night.progress(slug, 0.3), 2);
  }}>{children}</a>;
}
