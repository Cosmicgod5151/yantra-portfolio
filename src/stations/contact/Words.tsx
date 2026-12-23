import { Beat, Gap } from "@/ui/Beat";
import { Choice } from "./Choice";

export default function Words() {
  return (
    <>
      <Gap hold={1.1} />
      <Beat from={0.36} to={0.54} hold={1}><Choice /></Beat>
      <Gap hold={0.8} />
      <Beat from={0.9} to={1} hold={0.5}><h2>Good morning.</h2></Beat>
    </>
  );
}
