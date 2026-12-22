"use client";
// Words that belong to a thing in the 3D world. Real HTML, moved to where the thing is.
// Inside, 1em can follow the world's scale: font-size: calc(var(--unit) * 0.9px) is 0.9 units high.
import { useEffect, useRef, type ReactNode } from "react";
import type { V3 } from "@/engine/contract";
import { hotspots, type Spot } from "@/engine/hotspots";

export function Pin({ station, at, during = [0, 1], align = "middle", className = "", children, ...rest }: {
  station: string;
  at: V3 | { wide: V3; tall: V3 };
  during?: [number, number];
  /** Which part of the words sits on the point. */
  align?: "middle" | "left" | "right" | "top" | "bottom";
  className?: string;
  children: ReactNode;
  "data-real"?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const both = Array.isArray(at) ? { wide: at, tall: at } : at;
    const spot: Spot = { el: ref.current!, station, at: both, size: null, during };
    hotspots.add(spot);
    return () => { hotspots.delete(spot); };
  }, [station, at, during]);
  return <div ref={ref} className={`pin ${align} ${className}`} hidden {...rest}><div>{children}</div></div>;
}
