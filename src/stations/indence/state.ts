// What the visitor has chosen in the well. The page's buttons set these; the 3D reads them every frame.
import { signal } from "@/engine/signal";
import { world } from "@/engine/world";

/** The four recorded questions, by what happens to them. */
export type Question = "answered" | "zorvatinib" | "patient" | "paneer";
export const QUESTIONS: Question[] = ["answered", "zorvatinib", "patient", "paneer"];
/** The level each question is stopped at. The answered one is never stopped. */
export const STOP: Record<Question, number> = { answered: 99, patient: 1, paneer: 2, zorvatinib: 3 };

export const question = signal<Question>("answered");
/** The question comes as far as level k (and may be stopped there). */
export const arrives = (k: number) => STOP[question.value] >= k;
/** The question gets through level k. */
export const passes = (k: number) => STOP[question.value] > k;

/** A moment on the clock that something was pressed. In pictures and with reduced motion everything has already settled. */
export function press() {
  let at = -99;
  return {
    now() { at = world.clock; world.stir(1.6); },
    /** Seconds since the press. */
    get since() { return world.still || world.reduced ? 99 : world.clock - at; },
  };
}
/** When the question last changed, so its little arch can light up. */
export const picked = press();
export function pick(q: Question) { if (q !== question.value) { picked.now(); question.set(q); } }

/** The side doors: which story is open. 3 is the half search, 4 the test that caught its author. */
export const story = signal<0 | 3 | 4>(0);
/** In the first story: is the word search switched on? */
export const wordSearch = signal(true);
/** In the second story: his ranking before or after the fix. */
export const fixed = signal(false);
export const flipped = press();

/** Level 7: which test claim lies on the scales, as a row of indence-claims.json. null: the recorded claims. */
export const weighed = signal<number | null>(null);
export const dropped = press();
