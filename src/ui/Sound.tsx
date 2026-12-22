"use client";
// Sound never starts by itself. This says what a press will do, in words and with a small horn.
import { signal, useSignal } from "@/engine/signal";

/** Whether the visitor has asked for sound. The audio engine listens to this. */
export const sound = signal(false);

export function Sound() {
  const on = useSignal(sound, false);
  return (
    <button type="button" className="link sound" onClick={() => sound.set(!on)}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M2 9h5l7-6v18l-7-6H2z" fill="currentColor" />
        {on ? <path d="M17 8a5.6 5.6 0 0 1 0 8M19.6 5a10 10 0 0 1 0 14" fill="none" stroke="currentColor" strokeWidth="2.2" /> : <path d="M17 9l6 6M23 9l-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" />}
      </svg>
      <span>{on ? "Turn sound off" : "Turn sound on"}</span>
    </button>
  );
}
