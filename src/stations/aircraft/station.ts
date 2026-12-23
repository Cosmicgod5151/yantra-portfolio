import type { CameraKey, Station } from "@/engine/contract";
import { FLOOR, HEAP_VIEW, PITCH, VIEW, X, YAW } from "./plan.mjs";
import { JOURNEY, ROUND_AT, BEST } from "./track";

const { marks } = JOURNEY;
/** From where to where along the station each block of words stands still. */
export const BEATS = { intro: [0.115, marks.lip + 0.01], rounds: [marks.first, marks.last], lesson: [marks.caught + 0.03, 0.93] } as Record<"intro" | "rounds" | "lesson", [number, number]>;
const key = (at: number, { look, fit }: typeof VIEW.wide, horizon: number, words?: CameraKey["words"]): CameraKey => ({ at, look, yaw: YAW, pitch: PITCH, fit, horizon, words });

const aircraft: Station = {
  slug: "aircraft", order: 4, title: "Aircraft damage", time: [0.5, 0.62],
  oneLine: "A camera model that looks for damage on aircraft skin.",
  path: JOURNEY.path, pace: JOURNEY.pace, seconds: JOURNEY.seconds, notes: JOURNEY.notes, rolls: JOURNEY.rolls,
  // The aircraft is there before the marble lands. When the marble is let go, its grains pour down in front of the arc.
  formation: "main", formations: [{ name: "main", from: 0, to: 0.13, grain: 0.3, spouts: [[X - 6, FLOOR + 58, -6]] }, { name: "heaps", from: marks.free, to: marks.caught + 0.03, grain: 0.24, spouts: [[X + 7, FLOOR + 20, 20]] }],
  camera: [key(0.11, VIEW.wide, 0.56, "right"), key(marks.free + 0.02, VIEW.wide, 0.56, "right"), key(marks.caught - 0.02, HEAP_VIEW.wide, 0.56, "right"), key(0.92, HEAP_VIEW.wide, 0.56, "right")],
  room: "open",
  skills: ["Python", "Deep learning", "Computer vision", "PyTorch", "OpenCV", "Ultralytics YOLO"],
  claims: [
    { text: "Rounds of training:", factId: "aircraft.rounds" }, { text: "Best score:", factId: "aircraft.map50" }, { text: "Target:", factId: "aircraft.target.map50" },
    { text: "Damage it finds:", factId: "aircraft.recall" }, { text: "Alarms that are right:", factId: "aircraft.precision" },
  ],
  poster: "/posters/aircraft", posterAt: ROUND_AT[BEST - 1],
  tall: { camera: [key(0.11, VIEW.tall, 0.36), key(marks.free + 0.02, VIEW.tall, 0.36), key(marks.caught - 0.02, HEAP_VIEW.tall, 0.36), key(0.92, HEAP_VIEW.tall, 0.36)] },
};
export default aircraft;
