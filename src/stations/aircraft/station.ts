import type { CameraKey, Layout, Station } from "@/engine/contract";
import { along } from "@/engine/night";
import { ARRIVAL, FLOOR, HEAP_VIEW, PITCH, VIEW, X, YAW } from "./plan.mjs";
import { JOURNEY, ROUND_AT, BEST } from "./track";

const { marks } = JOURNEY;
/** When the grains pour down: only once the marble has left the arc, so it is never lost among them. */
export const POUR: [number, number] = [marks.off - 0.012, 0.908];
/** From where to where along the station each block of words stands still. */
export const BEATS = { intro: [marks.landed, marks.lip + 0.01], rounds: [marks.first, marks.last], lesson: [0.9, 0.93] } as Record<"intro" | "rounds" | "lesson", [number, number]>;
const key = (at: number, { look, fit }: typeof VIEW.wide, horizon: number, words?: CameraKey["words"]): CameraKey => ({ at, look, yaw: YAW, pitch: PITCH, fit, horizon, words });

/** It rides in with the marble, is there before it lands, stands still for the climb and the swing, and then looks down at the heaps. */
const cameras = (layout: Layout, horizon: number, words?: CameraKey["words"]) => {
  const at = (u: number, view: typeof VIEW.wide) => key(u, view, horizon, words);
  return [{ ...at(0.1, { look: along(JOURNEY.path, JOURNEY.pace, 0.1), fit: ARRIVAL[layout].fit }), follow: 0.9 }, at(marks.landed - 0.012, ARRIVAL[layout]), at(marks.landed + 0.012, ARRIVAL[layout]), at(marks.first + 0.012, VIEW[layout]),
    at(marks.off, VIEW[layout]), at(0.9, HEAP_VIEW[layout]), at(0.92, HEAP_VIEW[layout])];
};

const aircraft: Station = {
  slug: "aircraft", order: 4, title: "Aircraft damage", time: [0.5, 0.62],
  oneLine: "A camera model that looks for damage on aircraft skin.",
  path: JOURNEY.path, pace: JOURNEY.pace, seconds: JOURNEY.seconds, notes: JOURNEY.notes, rolls: JOURNEY.rolls,
  // The aircraft is there before the marble lands. When the marble is let go, its grains pour down in front of the arc.
  formation: "main", formations: [{ name: "main", from: 0, to: 0.13, grain: 0.3, spouts: [[X - 6, FLOOR + 58, -6]] }, { name: "heaps", from: POUR[0], to: POUR[1], grain: 0.24, spouts: [[X + 7, FLOOR + 20, 20]] }],
  camera: cameras("wide", 0.56, "right"),
  room: "open",
  skills: ["Python", "Deep learning", "Computer vision", "PyTorch", "OpenCV", "Ultralytics YOLO"],
  claims: [
    { text: "Rounds of training:", factId: "aircraft.rounds" }, { text: "Best score:", factId: "aircraft.map50" }, { text: "Target:", factId: "aircraft.target.map50" },
    { text: "Damage it finds:", factId: "aircraft.recall" }, { text: "Alarms that are right:", factId: "aircraft.precision" },
  ],
  poster: "/posters/aircraft", posterAt: ROUND_AT[BEST - 1],
  tall: { camera: cameras("tall", 0.36) },
};
export default aircraft;
