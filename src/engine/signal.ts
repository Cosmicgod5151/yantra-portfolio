// A small value that both the page and the 3D can read. The 3D reads .value inside the frame
// loop, so nothing re-renders there; React components use useSignal.
import { useSyncExternalStore } from "react";
import { world } from "./world.ts";

export interface Signal<T> { value: T; set(next: T): void; listen(fn: () => void): () => void }

export function signal<T>(first: T): Signal<T> {
  const listeners = new Set<() => void>();
  return {
    value: first,
    set(next) {
      if (Object.is(next, this.value)) return;
      this.value = next;
      for (const fn of listeners) fn();
      world.touch();
    },
    listen(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
  };
}

export function useSignal<T>(s: Signal<T>, onServer: T = s.value): T {
  return useSyncExternalStore((fn) => s.listen(fn), () => s.value, () => onServer);
}
