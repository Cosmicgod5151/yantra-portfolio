"use client";
// A real button that sits on something in the 3D world, so mouse, touch and keyboard all work.
// It lives in the page where it belongs in the reading order; the stage moves it into place.
import { useEffect, useRef, type ReactNode } from "react";
import type { V3 } from "@/engine/contract";
import { hotspots, type Spot } from "@/engine/hotspots";

interface Props {
  station: string;
  /** The middle of the thing, in station units. A pair when it stands elsewhere on a phone: [wide, tall]. */
  at: V3 | { wide: V3; tall: V3 };
  /** How big the pressable area is, in station units. */
  size: [number, number] | { wide: [number, number]; tall: [number, number] };
  label: string;
  onPress: () => void;
  /** Only while the marble is in this part of the station (0 to 1). */
  during?: [number, number];
  className?: string;
  children?: ReactNode;
}

export function Hotspot({ station, at, size, label, onPress, during = [0, 1], className = "", children }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const both = <T,>(v: T | { wide: T; tall: T }) => (Array.isArray(v) ? { wide: v as T, tall: v as T } : (v as { wide: T; tall: T }));
    const spot: Spot = { el: ref.current!, station, at: both(at), size: both(size), during };
    hotspots.add(spot);
    return () => { hotspots.delete(spot); };
  }, [station, at, size, during]);
  return <button type="button" ref={ref} className={`hotspot ${className}`} aria-label={label} onClick={onPress} hidden>{children}</button>;
}
