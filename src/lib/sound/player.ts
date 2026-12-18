// The app's one sound player: background carols plus action effects, all synthesized in the browser.
//
// Browsers only allow audio after a user gesture, so nothing is created until unlockSound() or
// toggleSound() runs inside one. After that the carols loop, pausing while the tab is hidden.
// Turning sound off suspends the whole AudioContext and is remembered in localStorage.

import { CAROLS, type Carol } from "./carols";
import { EFFECTS, type SoundEffect } from "./effects";
import { lineLength, parseLine } from "./notes";
import { bass, bell, jingle } from "./synth";

export type { SoundEffect };
export type SoundState = { enabled: boolean; ready: boolean };

const STORAGE_KEY = "ss-sound";
const MUSIC_LEVEL = 0.16;
const EFFECTS_LEVEL = 0.6;
const DUCKED = 0.35; // music level while an effect plays, relative to MUSIC_LEVEL
const LOOKAHEAD = 0.3; // seconds of music scheduled ahead of the clock
const PUMP_MS = 80;
const PAUSE_BETWEEN_CAROLS = 1.6; // seconds

// ---------- State, readable from React via useSyncExternalStore ----------

const SERVER_STATE: SoundState = { enabled: true, ready: false };
let state: SoundState = { enabled: readPreference(), ready: false };
const listeners = new Set<() => void>();

function readPreference() {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

function setState(patch: Partial<SoundState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export const subscribeSound = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const getSoundState = () => state;
export const getServerSoundState = () => SERVER_STATE;

// ---------- Audio graph ----------

type Audio = { ctx: AudioContext; music: GainNode; effects: GainNode };
let audio: Audio | null = null;

function createAudio(): Audio | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;

  // iOS mutes web audio on the silent switch unless the page asks for media playback (Safari 16.4+).
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";

  const ctx = new AudioContext();
  const master = ctx.createDynamicsCompressor();
  master.connect(ctx.destination);
  const music = ctx.createGain();
  music.gain.value = MUSIC_LEVEL;
  music.connect(master);
  const effects = ctx.createGain();
  effects.gain.value = EFFECTS_LEVEL;
  effects.connect(master);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void ctx.suspend();
    else if (state.enabled) void ctx.resume();
  });

  return { ctx, music, effects };
}

// ---------- Carol scheduler ----------

type Hit = { at: number; length: number } & ({ voice: "melody" | "bass"; hz: number } | { voice: "bells" });
type Arrangement = { hits: Hit[]; length: number };

function arrange(carol: Carol): Arrangement {
  const melody = parseLine(carol.melody);
  const totalBeats = lineLength(melody);
  const hits: Hit[] = [];

  for (const [voice, events] of [["melody", melody], ["bass", parseLine(carol.bass)]] as const) {
    for (const e of events) {
      if (e.hz !== null) hits.push({ voice, hz: e.hz, at: e.at * carol.beat, length: e.beats * carol.beat });
    }
  }
  if (carol.bellsOn) {
    const { every, offsets } = carol.bellsOn;
    for (let bar = 0; bar < totalBeats; bar += every) {
      for (const offset of offsets) {
        if (bar + offset < totalBeats) hits.push({ voice: "bells", at: (bar + offset) * carol.beat, length: 0 });
      }
    }
  }
  hits.sort((a, b) => a.at - b.at);
  return { hits, length: totalBeats * carol.beat };
}

const arrangements: Arrangement[] = [];
const arrangement = (index: number) => (arrangements[index] ??= arrange(CAROLS[index]));

let song = { index: 0, start: 0, next: 0 };
let pump: number | undefined;

function startMusic() {
  if (!audio || pump !== undefined) return;
  song = { index: Math.floor(Math.random() * CAROLS.length), start: audio.ctx.currentTime + 0.2, next: 0 };
  pump = window.setInterval(scheduleMusic, PUMP_MS);
  scheduleMusic();
}

/** Schedule every note that starts within the lookahead window, moving on to the next carol when one ends. */
function scheduleMusic() {
  if (!audio) return;
  const { ctx, music } = audio;
  const horizon = ctx.currentTime + LOOKAHEAD;

  for (;;) {
    const { hits, length } = arrangement(song.index);
    while (song.next < hits.length && song.start + hits[song.next].at < horizon) {
      const hit = hits[song.next++];
      const at = Math.max(song.start + hit.at, ctx.currentTime);
      if (hit.voice === "melody") bell(ctx, music, hit.hz, at, 0.5, 1.2 + hit.length);
      else if (hit.voice === "bass") bass(ctx, music, hit.hz, at, hit.length);
      else jingle(ctx, music, at, 0.22);
    }
    const nextStart = song.start + length + PAUSE_BETWEEN_CAROLS;
    if (song.next < hits.length || nextStart >= horizon) return;
    song = { index: (song.index + 1) % CAROLS.length, start: nextStart, next: 0 };
  }
}

// ---------- Public API ----------

function start() {
  audio ??= createAudio();
  if (!audio) return;
  startMusic();
  void audio.ctx.resume().then(() => {
    if (audio?.ctx.state === "running" && !state.ready) setState({ ready: true });
  });
}

/** Call from any user gesture: starts the music if sound is on and not yet started. */
export function unlockSound() {
  if (state.enabled && !state.ready) start();
}

/** The music button: starts sound if it isn't playing, otherwise turns it off. Remembered across visits. */
export function toggleSound() {
  const enabled = !(state.enabled && state.ready);
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Private mode or storage disabled: the choice just won't be remembered.
  }
  setState({ enabled });
  if (enabled) start();
  else void audio?.ctx.suspend();
}

/** Play a sound effect, dipping the music under it. Silent until sound is unlocked, or when it's off. */
export function playSound(effect: SoundEffect) {
  if (!audio || !state.enabled) return;
  const { ctx, music, effects } = audio;
  const { play, length } = EFFECTS[effect];
  const now = ctx.currentTime + 0.01;
  play(ctx, effects, now);

  // Hold the current level (Firefox lacks cancelAndHoldAtTime) so overlapping effects don't make it jump.
  if (typeof music.gain.cancelAndHoldAtTime === "function") music.gain.cancelAndHoldAtTime(now);
  else music.gain.cancelScheduledValues(now);
  music.gain.setTargetAtTime(MUSIC_LEVEL * DUCKED, now, 0.03);
  music.gain.setTargetAtTime(MUSIC_LEVEL, now + length, 0.3);
}
