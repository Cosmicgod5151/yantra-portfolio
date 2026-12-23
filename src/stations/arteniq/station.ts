import type { CameraKey, Station, V3 } from "@/engine/contract";
import { FLOOR, JOURNEY, KEY_AT, PITCH, X, YAW } from "./plan";

const { path, pace, notes, rolls, seconds } = JOURNEY;
const key = (at: number, look: V3, fit: [number, number], horizon: number, words?: CameraKey["words"]): CameraKey => ({ at, look, yaw: YAW, pitch: PITCH, fit, horizon, words });
const WIDE: V3 = [X - 1.8, FLOOR + 13.1, 0], TALL: V3 = [X - 1.8, FLOOR + 13, 0];

const arteniq: Station = {
  slug: "arteniq", order: 6, title: "Arteniq website", time: [0.7, 0.8],
  oneLine: "A website for a film-editing studio, built around the decisions an editor makes every second.",
  path, pace, notes, rolls, seconds,
  formation: "sky",
  camera: [key(0.11, WIDE, [40.5, 37], 0.56, "right"), key(0.92, WIDE, [40.5, 37], 0.56, "right")],
  room: "open", skills: ["Next.js", "GSAP", "Lenis"],
  claims: [{ text: "Decisions an editor makes every second:", factId: "arteniq.frames" }],
  poster: "/posters/arteniq", posterAt: KEY_AT[0] - 0.02,
  tall: { camera: [key(0.11, TALL, [40.5, 46.5], 0.36), key(0.92, TALL, [40.5, 46.5], 0.36)] },
};
export default arteniq;
