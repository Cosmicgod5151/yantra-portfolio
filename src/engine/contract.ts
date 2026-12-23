// The station contract. A new project plugs in by following this. Nothing outside its own folders changes.
//
//   src/stations/<slug>/station.ts      this object: plain data, no three.js, so words can load first
//   src/stations/<slug>/Scene.tsx       the 3D instrument
//   src/stations/<slug>/Words.tsx       the words, laid out in beats
//   src/stations/<slug>/formation.mjs   where the grains go (baked by npm run bake)
//   content/stations/<slug>/*.mdx       the words and claims themselves
import type { ComponentType } from "react";

/** x to the right, y up, z towards the viewer. A doorway is 1 wide and 2 high; the marble's radius is 0.95. */
export type V3 = [number, number, number];
/** "tall" is a screen higher than it is wide, such as a phone. */
export type Layout = "wide" | "tall";
export type Room = "open" | "well" | "tower" | "hall";
/** What the marble touches. stone, brass, wood, glass and bowl have a pitch; the others are plain sounds. */
export type Voice = "stone" | "brass" | "wood" | "glass" | "bowl" | "water" | "gate" | "tick";

export interface NoteEvent {
  /** Where along the station (0 to 1) the marble touches something. */
  at: number;
  voice: Voice;
  /** A fixed note such as "A4". The theme keeps its own notes whatever the scale. */
  note?: string;
  /** Or a step in the current scale: 0 is the home note D, 7 or so is an octave up. */
  step?: number;
  /** How hard it lands, 0 to 1. */
  force?: number;
}

export interface Claim { text: string; factId: string }

export interface CameraKey {
  /** Where along the station (0 to 1) the camera is here. */
  at: number;
  /** The point it looks at, in station units. */
  look: V3;
  /** Degrees around the point: 0 is straight on, positive moves the camera to the right. */
  yaw: number;
  /** Degrees above the horizon. */
  pitch: number;
  /** How much of the world must fit in the free part of the screen: [width, height] in units. */
  fit: [number, number];
  /** Where the words are, so the subject sits in the free part. On phones words are at the bottom. */
  words?: "left" | "right" | "none";
  /** Height of the horizon on screen, 0 top to 1 bottom. Below it is flat ground colour. 0 means no sky. */
  horizon?: number;
  /** 0 to 1: how much the camera keeps the marble in the middle. */
  follow?: number;
}

export interface FormationKey {
  /** The name baked by formation.mjs, or "sky" for the star chart. */
  name: string;
  /** The grains leave their last place at from and have arrived at to (0 to 1 along the station). */
  from: number;
  to: number;
  /** Where they pour through on the way, in station units: one point, or one for each of the five colour families. */
  spouts?: V3[];
  /** Size of a grain at rest in this shape, in units. 0.16 if left out; larger for a shape that should look solid. */
  grain?: number;
}

export interface Station {
  slug: string;
  order: number;
  title: string;
  oneLine: string;
  /** Start and end, 0 dusk to 1 dawn. Sets the sky, the shadows and the musical scale. */
  time: [number, number];
  /** The marble's track, inlet to outlet, in station units. */
  path: V3[];
  /** When it passes each point of the path, 0 to 1. Left out: even speed. */
  pace?: number[];
  /** How long the station takes when the night runs by itself. Track.done() gives it. */
  seconds?: number;
  /** The main grain formation, or "sky". */
  formation: string;
  /** When there are several, or they need their own timing. */
  formations?: FormationKey[];
  camera: CameraKey[];
  notes: NoteEvent[];
  /** Where it is a falling star with a trail behind it, 0 to 1. Only the opening uses this. */
  star?: [number, number];
  /** Stretches (0 to 1) where the marble rolls on something, for the sound of rolling. */
  rolls?: [number, number][];
  room: Room;
  /** Feeds the astrolabe. */
  skills: string[];
  /** Every number the station states. An unknown factId fails the build. */
  claims: Claim[];
  /** Picture shown before the 3D arrives, and instead of it without WebGL. */
  poster: string;
  /** Where along the station that picture is taken, 0 to 1. Half way if left out. */
  posterAt?: number;
  /** What changes on a tall screen. */
  tall?: Partial<Pick<Station, "path" | "pace" | "seconds" | "camera" | "notes" | "rolls" | "star" | "formations">>;
}

export interface StationProps {
  station: Station;
  layout: Layout;
}
export interface SceneModule { default: ComponentType<StationProps> }
