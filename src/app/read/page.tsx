import type { Metadata } from "next";
import profile from "@content/profile.json";
import { stations } from "@/stations/generated/data";
import { Fact } from "@/ui/Fact";

export const metadata: Metadata = { title: "Read instead", description: "Everything on the site as a fast plain page." };

export default function Read() {
  return (
    <main className="read">
      <h1>{profile.name}</h1>
      <p>{profile.role}</p>
      {stations.map((s) => (
        <section key={s.slug}>
          <h2>{s.title}</h2>
          <p>{s.oneLine}</p>
          <ul>{s.claims.map((c) => <li key={c.factId}>{c.text} <Fact id={c.factId} /></li>)}</ul>
        </section>
      ))}
    </main>
  );
}
