import type { ReactNode } from "react";
import Idea from "@content/stations/arteniq/idea.mdx";
import Made from "@content/stations/arteniq/made.mdx";
import { spans } from "@/engine/night";
import { stations } from "@/stations/generated/data";
import { Beat, Gap } from "@/ui/Beat";
import { JOURNEY } from "./plan";
import { Turn } from "./Turn";
import "./words.css";

const { marks: m } = JOURNEY;
const Stone = ({ children }: { children: ReactNode }) => <div className="slab arteniq-words">{children}<i className="foot" aria-hidden="true" /></div>;

export default function Words() {
  const { start, end } = spans(stations).find((s) => s.slug === "arteniq")!;
  return (
    <>
      <Gap hold={0.6} />
      <Beat from={m.tells} to={m.told} hold={1.1} className="arteniq">
        <Stone><Idea /></Stone>
      </Beat>
      <Beat from={m.first} to={m.last} hold={2.6} className="arteniq">
        <Stone><Turn start={start} end={end} /></Stone>
      </Beat>
      <Beat from={m.made} to={m.done} hold={1.1} className="arteniq">
        <Stone><Made /></Stone>
      </Beat>
      <Gap hold={0.4} />
    </>
  );
}
