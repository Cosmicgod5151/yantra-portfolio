import { Beat } from "@/ui/Beat";
import Intro from "@content/stations/opening/intro.mdx";

export default function Words() {
  return <Beat from={0} to={1} hold={2} side="left"><div className="prose"><Intro /></div></Beat>;
}
