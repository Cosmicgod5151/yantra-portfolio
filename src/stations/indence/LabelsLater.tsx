"use client";
// The words on the 3D things need the 3D, so they come with it and never slow down the first seconds.
import { Suspense, lazy, useEffect, useState } from "react";
import { world } from "@/engine/world";

const Real = lazy(() => import("./Labels").then((m) => ({ default: m.Labels })));

export function Labels({ k }: { k: number }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (world.ready) { setReady(true); return; }
    const off = world.listen(() => { if (world.ready) { off(); setReady(true); } });
    return () => { off(); };
  }, []);
  return ready ? <Suspense fallback={null}><Real k={k} /></Suspense> : null;
}
