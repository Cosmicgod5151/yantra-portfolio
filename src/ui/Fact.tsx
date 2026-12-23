// A number with its source. Every number in the words goes through here, so none can appear without one.
// Works without JavaScript: the browser's own popover shows the source.
import facts from "@content/facts.json";
import { useId, type ReactNode } from "react";
import { factText, type FactEntry } from "./facts";

const all = new Map((facts.facts as FactEntry[]).map((f) => [f.id, f]));

export function Fact({ id, children }: { id: string; children?: ReactNode }) {
  const fact = all.get(id), key = "src" + useId().replace(/[^a-zA-Z0-9]/g, "");
  if (!fact) throw new Error(`Unknown fact "${id}". Add it to content/facts.json with its source first.`);
  const { source } = fact;
  return (
    <>
      <button type="button" className="fact" data-fact={id} popoverTarget={key} style={{ anchorName: `--${key}` } as never}>{children ?? factText(fact)}<span className="unseen">, show source</span></button>
      <span popover="auto" id={key} role="note" className="source" style={{ positionAnchor: `--${key}` } as never} data-source={id}>
        <span className="source-say">{fact.say}</span>
        <span className="source-from">Source: {source.file}{source.where ? `, ${source.where}` : ""}</span>
        {source.url ? <a href={source.url} target="_blank" rel="noreferrer">Open the source</a> : <span className="source-own">Read from the project's own files. Not published online.</span>}
      </span>
    </>
  );
}
