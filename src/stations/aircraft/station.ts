import type { CameraKey, Station } from "@/engine/contract";
import { PITCH, VIEW, YAW } from "./plan.mjs";
import { JOURNEY, ROUND_AT, BEST } from "./track";

const { marks } = JOURNEY;
const key = (at: number, { look, fit }: typeof VIEW.wide, horizon: number, words?: CameraKey["words"]): CameraKey => ({ at, look, yaw: YAW, pitch: PITCH, fit, horizon, words });

const aircraft: Station = {
  slug: "aircraft", order: 4, title: "Aircraft damage", time: [0.5, 0.62],
  oneLine: "A camera model that looks for damage on aircraft skin.",
  path: JOURNEY.path, pace: JOURNEY.pace, seconds: JOURNEY.seconds, notes: JOURNEY.notes, rolls: JOURNEY.rolls,
  formation: "main", formations: [{ name: "main", from: 0, to: marks.landed, grain: 0.3 }, { name: "heaps", from: marks.free, to: marks.off + 0.04, grain: 0.2 }],
  camera: [key(0.11, VIEW.wide, 0.56, "right"), key(marks.free, VIEW.wide, 0.56, "right"), key(0.9, VIEW.wide, 0.56, "right")],
  room: "open",
  skills: ["Python", "Deep learning", "Computer vision", "PyTorch", "OpenCV", "Ultralytics YOLO"],
  claims: [
    { text: "Rounds of training:", factId: "aircraft.rounds" }, { text: "Best score:", factId: "aircraft.map50" }, { text: "Target:", factId: "aircraft.target.map50" },
    { text: "Damage it finds:", factId: "aircraft.recall" }, { text: "Alarms that are right:", factId: "aircraft.precision" },
  ],
  poster: "/posters/aircraft", posterAt: ROUND_AT[BEST - 1],
  tall: { camera: [key(0.11, VIEW.tall, 0.36), key(marks.free, VIEW.tall, 0.36), key(0.9, VIEW.tall, 0.36)] },
};
export default aircraft;
