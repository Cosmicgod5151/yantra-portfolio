import Ask from "@content/stations/contradiction/ask.mdx";
import Judge from "@content/stations/contradiction/judge.mdx";
import Parts from "@content/stations/contradiction/parts.mdx";
import { Beat, Gap } from "@/ui/Beat";
import { Choice } from "./Choice";
import { JOURNEY } from "./plan";
import { Signs } from "./Signs";
import "./words.css";

const { marks: m } = JOURNEY;

export default function Words() {
  return (
    <>
      <Gap hold={1.1} />
      <Signs />
      <Beat from={m.asks} to={m.asked} hold={1.4} className="twins twins-ask">
        <div className="twins-words" data-quiet><Ask /><Choice /></div>
        <p className="twins-note">Illustration: you set these findings. <span>They come from no real study.</span></p>
      </Beat>
      <Beat from={m.parts} to={m.parted} hold={1.1} className="twins twins-parts">
        <div className="twins-words" data-quiet><Parts /></div>
      </Beat>
      <Beat from={m.leaves} to={0.965} hold={1.1} className="twins twins-judge">
        <div className="twins-words" data-quiet><Judge /></div>
      </Beat>
    </>
  );
}
