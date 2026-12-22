"use client";
// Point at any star to read the paper's title. Press it to keep the card open and follow the link.
import { useEffect, useRef, useState } from "react";
import { world } from "@/engine/world";

interface Card { i: number; x: number; y: number; kept: boolean; title?: string; year?: number; topic?: string; url?: string }

/** For the keyboard, and for anyone who can't hit a two-pixel star: shows any paper. */
export function ShowStar() {
  return <button type="button" className="text-button needs-3d" onClick={() => dispatchEvent(new Event("any-star"))}>Show me a star</button>;
}

export function StarCard({ station = "opening" }: { station?: string }) {
  const [card, setCard] = useState<Card | null>(null), ref = useRef<HTMLDivElement>(null), kept = useRef(false);
  const show = async (i: number, x: number, y: number, keep: boolean) => {
    const { paper } = await import("@/engine/papers");
    kept.current = keep;
    setCard({ i, x, y, kept: keep });
    const p = await paper(i);
    setCard((c) => (c?.i === i ? { ...c, ...p } : c));
    if (keep) requestAnimationFrame(() => ref.current?.querySelector("a")?.focus({ preventScroll: true }));
  };
  const close = () => { kept.current = false; setCard(null); void import("@/engine/Grains").then((g) => g.pointStar(-1)); };

  useEffect(() => {
    let grains: typeof import("@/engine/Grains") | null = null, busy = false;
    const here = () => world.ready && world.place?.segment.station.slug === station;
    const load = async () => (grains ??= await import("@/engine/Grains"));
    const at = (e: PointerEvent, reach: number) => grains!.starAt((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, innerWidth / innerHeight, reach);
    /** Only where nothing else is: not over words, buttons or a building. */
    const open = (e: PointerEvent) => !(e.target as Element).closest?.("a, button, input, .slab, .ui, .star-card") && !grains!.blocked((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    const move = async (e: PointerEvent) => {
      if (busy || kept.current || e.pointerType === "touch" || !here()) return;
      busy = true;
      await load();
      requestAnimationFrame(() => { busy = false; });
      const i = open(e) ? at(e, 0.022) : -1;
      grains!.pointStar(i);
      if (i < 0) setCard(null);
      else void show(i, e.clientX, e.clientY, false);
    };
    const press = async (e: PointerEvent) => {
      if ((e.target as Element).closest?.(".star-card")) return;
      if (!here()) return;
      await load();
      const i = open(e) ? at(e, e.pointerType === "touch" ? 0.06 : 0.03) : -1;
      if (i < 0) { if (kept.current) close(); return; }
      grains!.pointStar(i);
      void show(i, e.clientX, e.clientY, true);
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && kept.current) close(); };
    const off = world.listen(() => { if (!here()) { if (kept.current || ref.current) close(); } });
    addEventListener("pointermove", move);
    addEventListener("pointerup", press);
    addEventListener("keydown", key);
    return () => { off(); removeEventListener("pointermove", move); removeEventListener("pointerup", press); removeEventListener("keydown", key); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station]);

  const any = async () => {
    const g = await import("@/engine/Grains"), i = g.anyStar(), p = g.starPlace(i);
    if (!p) return;
    g.pointStar(i);
    void show(i, (p[0] * 0.5 + 0.5) * innerWidth, (0.5 - p[1] * 0.5) * innerHeight, true);
  };
  useEffect(() => { const show = () => void any(); addEventListener("any-star", show); return () => removeEventListener("any-star", show); });
  const right = card && card.x > innerWidth / 2, low = card && card.y > innerHeight / 2;
  return (
    <>
      {card && (
        <div ref={ref} className="star-card" data-real="public/data/titles" data-kept={card.kept || undefined} role={card.kept ? "dialog" : undefined} aria-label="A paper"
          style={{ [right ? "right" : "left"]: Math.max(12, right ? innerWidth - card.x + 14 : card.x + 14), [low ? "bottom" : "top"]: Math.max(12, low ? innerHeight - card.y + 14 : card.y + 14) }}>
          <p className="quote">{card.title ?? "Finding the paper"}</p>
          {card.year && <p>{card.topic}, {card.year}</p>}
          {card.kept && <p className="star-card-row">{card.url && <a href={card.url} target="_blank" rel="noreferrer">Open on PubMed Central</a>}<button type="button" className="text-button" onClick={close}>Close</button></p>}
        </div>
      )}
    </>
  );
}
