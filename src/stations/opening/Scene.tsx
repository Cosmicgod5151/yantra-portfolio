"use client";
// One monument: a colossal staircase with the eight letters of his name cut right through its wall.
// The sky shows through them, the low light throws them on the ground, and at night they are lit from inside.
import type { StationProps } from "@/engine/contract";
import { Building, Ground } from "@/engine/Building";
import { Lanterns, LetterLight, Trail } from "./Light";
import { CASTS, Monument, SEEN } from "./Monument";
import { ARC, PLAN } from "./plan";
import { arcShadow, arcade, drum, gnomon, greatArc } from "./Town";

export default function Scene({ station, layout }: StationProps) {
  const plan = PLAN[layout], arc = ARC[layout], end = plan.tiers[0].steps[plan.tiers[0].steps.length - 1].x1;
  return (
    <>
      <Ground size={900} />
      <Monument plan={plan} />
      <LetterLight plan={plan} />
      <Lanterns plan={plan} />
      <Trail station={station} layout={layout} />
      <Building layers={SEEN} deps={[arc]} make={(m) => greatArc(m, arc.at, arc)} />
      <Building layers={CASTS} deps={[arc]} make={(m) => arcShadow(m, arc.at, arc)} />
      <Building deps={[layout]} make={(m) => {
        if (layout === "wide") {
          arcade(m, { from: -40, to: end + 44, z: arc.at[2] + 2.6, height: arc.at[1] + 0.2, arch: [1.6, 2.7], pier: 0.8, paint: "brick" });
          drum(m, [end + 5.2, 0, -4], 2.5, 4.6, "bone");
          gnomon(m, [end + 24, 0, -4], [6.4, 5.2, 2.4], "mint", "right");
        } else {
          // In two parts: behind the wall it would show through the lower letters.
          const o = { z: arc.at[2] + 1.8, height: arc.at[1] + 0.2, arch: [1.5, 2.4] as [number, number], pier: 0.8, paint: "brick" as const };
          arcade(m, { ...o, from: -20, to: 2 });
          arcade(m, { ...o, from: end - 1, to: end + 24 });
          drum(m, [end + 5.4, 0, 1], 1.8, 3.4, "bone", 6);
        }
      }} />
    </>
  );
}
