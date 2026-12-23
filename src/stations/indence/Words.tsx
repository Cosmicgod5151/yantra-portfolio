import { Beat } from "@/ui/Beat";
import { BEATS } from "./station";

export default function Words() {
  return <>{Object.entries(BEATS).map(([name, [a, b]]) => <Beat key={name} from={a} to={b} hold={0.6}><p>{name}</p></Beat>)}</>;
}
