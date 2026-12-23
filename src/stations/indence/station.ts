import type { CameraKey, Station, V3 } from "@/engine/contract";
import { PITCH, PLAN, YAW, lookAt, type Plan } from "./plan.mjs";
import { MARKS, WAY } from "./track";

/** Point p lands a units right of the middle of the screen and b units above it; w by h units fit. */
const view = (at: number, p: V3, a: number, b: number, w: number, h: number, horizon = 0): CameraKey =>
  ({ at, look: lookAt(p, a, b), yaw: YAW, pitch: PITCH, fit: [w * 0.94, h * 0.9], words: "none", horizon });

const LEVELS = [1, 2, 3, 4, 5, 6, 7];
const m = MARKS.wide;
/** From where to where along the well each block of words stands still. */
export const BEATS = {
  intro: [0.018, 0.036], pick: [0.054, m.out0 - 0.004],
  ...Object.fromEntries(LEVELS.map((k) => ["level" + k, [m["in" + k], m["out" + k] - 0.003]])),
  water: [m.in8, m.quay + 0.012], score: [m.quay + 0.026, m.quay + 0.045], next: [0.94, 0.949], made: [0.961, 0.97],
} as Record<string, [number, number]>;

function cameras(p: Plan, tall: boolean): CameraKey[] {
  const rim: V3 = [p.left[1], p.rim, 0], [w, h] = p.window, B = BEATS;
  const both = ([a, b]: [number, number], ...v: [V3, number, number, number, number, number?]) => [view(a, ...v), view(b, ...v)];
  const keys = tall
    ? [...both(B.intro, rim, -10, 98, 118, 255.6, 0.075), ...both(B.pick, [13, p.rim, 0], 0, 5.4, 23, 50, 0.28)]
    : [...both(B.intro, rim, 34, 25, 204, 127.5, 0.2), ...both(B.pick, rim, 18, 7.4, 64, 40, 0.2)];
  for (const k of LEVELS) {
    // The camera is there first: it stands still while the marble takes the last steps and does its work.
    const early: [number, number] = [m["out" + (k - 1)] + (m["in" + k] - m["out" + (k - 1)]) * 0.62, B["level" + k][1]];
    const t: V3 = [p.tip(k), p.floor(k), p.face(k - 1)], mid: V3 = [p.stand(k)[0], p.floor(k), p.face(k - 1)];
    keys.push(...(tall ? both(early, mid, 0, 0.6, w, h) : p.isRight(k) ? both(early, t, 3.7, -2, w, h) : both(early, t, -6, -2.6, w, h)));
  }
  const quay: V3 = [p.left[1], p.floor(8), p.lane(8)];
  if (tall) keys.push(...both(B.water, quay, 2, 6, 34, 73.7), ...both(B.score, [117.5, p.plain, 40], 0, 4, 40, 86.7, 0.3), ...both([B.next[0], B.made[1]], [p.out[0] - 8, p.plain, 56], 9.5, 23, 34, 73.7, 0.16));
  else keys.push(...both(B.water, quay, -12, 1.5, 72, 45), ...both(B.score, [117.5, p.plain, 40], -11.8, -9.5, 66, 41.25, 0.55), ...both([B.next[0], B.made[1]], [p.out[0], p.plain, 56], -2, -15.5, 70, 43.75, 0.6));
  return keys;
}

const indence: Station = {
  slug: "indence", order: 2, title: "Indence", time: [0.12, 0.42],
  oneLine: "Indence answers cancer-treatment questions, and checks every sentence against the study it came from.",
  path: WAY.wide.path, pace: WAY.wide.pace, seconds: WAY.wide.seconds, notes: WAY.wide.notes, rolls: WAY.wide.rolls,
  // The grains pour down from the sky to be the map, the drawing and the stars in the water.
  formation: "map", formations: [{ name: "map", from: m.in2 + 0.012, to: m.in3 - 0.004 }, { name: "plot", from: m.out3 + 0.03, to: m.drawB }, { name: "water", from: m.out7 - 0.004, to: m.in8 + 0.006 }],
  camera: cameras(PLAN.wide, false),
  room: "well",
  skills: ["Python", "SQL", "LLMs", "RAG", "Prompt engineering", "Hybrid and vector search", "Reranking", "LLM evaluation", "Embeddings", "NLP", "PyTorch", "Hugging Face Transformers", "FastAPI", "REST APIs", "PostgreSQL", "Qdrant", "SQLite", "Docker", "Git", "Pytest", "Next.js"],
  claims: [
    { text: "Papers it can search:", factId: "indence.papers.findable" }, { text: "Passages found in the recorded run:", factId: "indence.run.fused" },
    { text: "Of them about the right patients:", factId: "indence.run.rightPatients" }, { text: "Chosen as evidence:", factId: "indence.run.chosen" },
    { text: "Test claims judged correctly:", factId: "indence.checker.accuracy" }, { text: "Questions refused when they should be:", factId: "indence.safety.refused.indence" },
  ], poster: "/posters/indence", posterAt: 0.03,
  tall: { path: WAY.tall.path, pace: WAY.tall.pace, seconds: WAY.tall.seconds, notes: WAY.tall.notes, rolls: WAY.tall.rolls, camera: cameras(PLAN.tall, true) },
};
export default indence;
