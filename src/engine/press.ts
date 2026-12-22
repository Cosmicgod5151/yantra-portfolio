// Things that give way when someone presses them: how long ago each was touched.
import { sink } from "./track";
import { world } from "./world";

export function pressable(count: number) {
  const at = new Float64Array(count).fill(-99);
  return {
    press(i: number) { at[i] = world.clock; world.stir(1.3); },
    /** How far thing i has sunk because of a hand, in units. */
    depth: (i: number, deep: number) => (world.still ? 0 : sink(world.clock - at[i], deep)),
  };
}
