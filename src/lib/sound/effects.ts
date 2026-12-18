import { noteToHz } from "./notes";
import { bell, jingle, thud, tick } from "./synth";

export type SoundEffect =
  | "success" // any action that shows a success toast
  | "error" // any action that shows an error toast
  | "join" // created or joined a group
  | "shake" // the gift wiggles before it opens
  | "unwrap" // the gift lid flies off
  | "draw" // names were drawn
  | "reveal" // everyone's Santa is revealed
  | "tick" // countdown, last 10 seconds
  | "tickFinal" // countdown, last 3 seconds
  | "timeUp"; // countdown reached zero

type Play = (ctx: AudioContext, out: AudioNode, now: number) => void;

const notes = (ctx: AudioContext, out: AudioNode, now: number, names: string[], gap: number, volume: number, ring = 1.4) =>
  names.forEach((name, i) => bell(ctx, out, noteToHz(name), now + i * gap, volume, ring));

const shakeBells = (ctx: AudioContext, out: AudioNode, now: number, length: number, gap = 0.07) => {
  for (let t = 0; t < length; t += gap) jingle(ctx, out, now + t, 0.12 + Math.random() * 0.18);
};

/** How each effect sounds, and how long it lasts (so the music can dip under it). */
export const EFFECTS: Record<SoundEffect, { play: Play; length: number }> = {
  success: { length: 0.6, play: (ctx, out, now) => notes(ctx, out, now, ["E6", "B6"], 0.09, 0.32, 0.8) },
  error: {
    length: 0.5,
    play: (ctx, out, now) => {
      thud(ctx, out, now);
      notes(ctx, out, now + 0.02, ["E4", "C4"], 0.14, 0.22, 0.5);
    },
  },
  join: {
    length: 1,
    play: (ctx, out, now) => {
      notes(ctx, out, now, ["G5", "C6", "E6", "G6"], 0.08, 0.32);
      jingle(ctx, out, now + 0.3, 0.25);
    },
  },
  shake: { length: 0.6, play: (ctx, out, now) => shakeBells(ctx, out, now, 0.6, 0.1) },
  unwrap: {
    length: 1.4,
    play: (ctx, out, now) => {
      notes(ctx, out, now, ["C5", "E5", "G5", "C6", "E6", "G6", "C7"], 0.05, 0.3);
      shakeBells(ctx, out, now + 0.35, 0.5);
    },
  },
  draw: {
    length: 1.8,
    play: (ctx, out, now) => {
      shakeBells(ctx, out, now, 1.1);
      notes(ctx, out, now + 0.5, ["G5", "A5", "B5", "D6", "G6"], 0.1, 0.32);
    },
  },
  reveal: {
    length: 2,
    play: (ctx, out, now) => {
      notes(ctx, out, now, ["C5", "E5", "G5"], 0.13, 0.35);
      for (const name of ["C6", "E6", "G6", "C7"]) bell(ctx, out, noteToHz(name), now + 0.42, 0.24, 2);
      shakeBells(ctx, out, now + 0.42, 0.9);
    },
  },
  tick: { length: 0.1, play: (ctx, out, now) => tick(ctx, out, now) },
  tickFinal: { length: 0.1, play: (ctx, out, now) => tick(ctx, out, now, 2000, 0.45) },
  timeUp: {
    length: 1.6,
    play: (ctx, out, now) => {
      for (const name of ["C6", "E6", "G6"]) bell(ctx, out, noteToHz(name), now, 0.25, 1.8);
      shakeBells(ctx, out, now, 0.5);
    },
  },
};
