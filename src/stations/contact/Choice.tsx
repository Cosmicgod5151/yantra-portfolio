"use client";
// The fork's switch: two real radio buttons, shown as two blocks of stone. Choosing one tips the crescent.
// The words that belong to a side are shown by CSS alone (see words.css), so they work without scripts too.
import { useId, type ReactNode } from "react";
import { useSignal } from "@/engine/signal";
import { choose, hint, side, type Side } from "./side";

export const SIDES: { id: Side; name: string }[] = [{ id: "hiring", name: "I’m hiring" }, { id: "website", name: "I need a website" }];

export function Choice({ question, children }: { question: ReactNode; children?: ReactNode }) {
  const now = useSignal(side, null), group = useId();
  return (
    <fieldset className="ways">
      <legend>{question}</legend>
      {children}
      <div className="ways-row">
        {SIDES.map(({ id, name }) => (
          <label key={id} className="block-button way" onPointerEnter={() => hint(id)} onPointerLeave={() => hint(null)}>
            <input type="radio" name={group} value={id} checked={now === id} onChange={() => choose(id)} onFocus={() => hint(id)} onBlur={() => hint(null)} />
            <i aria-hidden="true" />{name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
