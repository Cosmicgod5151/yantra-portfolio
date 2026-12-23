import { spans } from "@/engine/night";
import { stations } from "@/stations/generated/data";
import { words } from "@/stations/generated/words";
import { Controls } from "@/ui/Controls";
import { Driver } from "@/ui/Driver";
import { Poster } from "@/ui/Poster";
import { Scale } from "@/ui/Scale";

export default function Home() {
  const stops = spans(stations);
  return (
    <>
      <Driver stops={stops} />
      <div className="ui"><Controls stops={stops} /><Scale stops={stops} /></div>
      <main>
        {stations.map((s, i) => {
          const Words = words[s.slug];
          return (
            <section key={s.slug} id={s.slug} data-station={s.slug} aria-label={s.title}>
              <Poster src={s.poster} first={i === 0} />
              <Words />
            </section>
          );
        })}
      </main>
    </>
  );
}
