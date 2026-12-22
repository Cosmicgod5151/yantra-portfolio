import { Beat } from "@/ui/Beat";
import { WIDE } from "./station";

export default function Words() {
  const m = WIDE.marks;
  return (
    <>
      <Beat from={0.03} to={0.05} hold={0.5}><p>Indence</p></Beat>
      {[1, 2, 3, 4, 5, 6, 7].map((k) => <Beat key={k} from={m["in" + k]} to={m["out" + k]} hold={0.6}><p>Level {k}</p></Beat>)}
      <Beat from={m.in8} to={1} hold={0.6}><p>End</p></Beat>
    </>
  );
}
