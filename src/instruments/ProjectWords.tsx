// The words of a ready-made station: three blocks on the calm ground in front of the instrument.
// First what it is, then how and why, then the evidence and the link.
import type { ReactNode } from "react";
import { Beat } from "@/ui/Beat";
import { Parts } from "./Parts";
import type { Instrument } from "./plans";
import "./words.css";

interface Props {
  slug: string;
  kind: Instrument;
  stages?: number;
  what: ReactNode;
  how: ReactNode;
  proof: ReactNode;
  /** Puts the words on a dark block. Needed between 0.72 and 0.9 of the night, where the ground is neither dark nor light. */
  solid?: boolean;
}

export function ProjectWords({ slug, kind, stages, what, how, proof, solid }: Props) {
  const block = (words: ReactNode) => <div className={`project-words${solid ? " slab" : ""}`}>{words}</div>;
  return (
    <>
      <Beat from={0.2} to={0.4} hold={0.8} className="project">{block(what)}</Beat>
      <Parts slug={slug} kind={kind} stages={stages} />
      <Beat from={0.5} to={0.64} hold={0.9} className="project">{block(how)}</Beat>
      <Beat from={0.74} to={0.88} hold={0.8} className="project">{block(proof)}</Beat>
    </>
  );
}
