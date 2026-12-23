"use client";
// The control: two real radio groups, one for each tower, in the same order from left to right.
import { useId } from "react";
import { useSignal } from "@/engine/signal";
import { FIRST, verdictOf, type Say, type Verdict } from "./plan";
import { say, says } from "./sort";

const STUDIES = ["The first study says", "The second study says"], ANSWERS: { id: Say; name: string }[] = [{ id: "helps", name: "it helps" }, { id: "doesnt", name: "it doesn’t help" }, { id: "else", name: "about something else" }];
const MEANS: Record<Verdict, [string, string]> = {
  agree: ["They agree.", "Both found the same."],
  disagree: ["They disagree.", "One says it helps, the other says it doesn’t."],
  unrelated: ["They are unrelated.", "They aren’t about the same thing."],
};

export function Choice() {
  const now = useSignal(says, FIRST), id = useId(), [verdict, why] = MEANS[verdictOf(now)];
  return (
    <>
      <div className="twins-studies">
        {STUDIES.map((name, i) => (
          <fieldset key={name}>
            <legend>{name}</legend>
            {ANSWERS.map((a) => (
              <label key={a.id}>
                <input type="radio" name={`${id}${i}`} value={a.id} checked={now[i] === a.id} onChange={() => say(i as 0 | 1, a.id)} />
                <i aria-hidden="true" />{a.name}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
      <p className="twins-verdict" aria-live="polite"><b>{verdict}</b> <span>{why}</span></p>
    </>
  );
}
