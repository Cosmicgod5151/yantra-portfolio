import { Beat, Gap } from "@/ui/Beat";
import { JOURNEY } from "./track";

const { marks } = JOURNEY;

export default function Words() {
  return (
    <>
      <Gap hold={1} />
      <Beat from={marks.first} to={marks.last} hold={2.5} className="aircraft"><p>.</p></Beat>
      <Gap hold={1} />
    </>
  );
}
