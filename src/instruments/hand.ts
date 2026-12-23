// Shared by the page's buttons and the 3D parts of the ready-made instruments: pressing a part makes it dip.
import { pressable } from "@/engine/press";

const hands = new Map<string, ReturnType<typeof pressable>>();
export function handOf(slug: string) {
  if (!hands.has(slug)) hands.set(slug, pressable(7));
  return hands.get(slug)!;
}
