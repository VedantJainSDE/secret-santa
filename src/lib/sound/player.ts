// The app's one sound player: background carols plus action effects, all synthesized in the browser.
//
// Browsers only allow audio after a user gesture, so nothing is created until a gesture calls
// unlockSound(), turnSoundOn(), toggleSound() or chooseTrack(). After that the chosen carol (or a
// shuffled mix of all of them) loops, pausing while the tab is hidden. The on/off choice and the
// track are remembered in localStorage.

import { CAROLS, type Carol } from "./carols";
import { EFFECTS, type SoundEffect } from "./effects";
import { lineLength, parseLine } from "./notes";
import { bass, bell, jingle } from "./synth";

export type { SoundEffect };
/** "mix" shuffles every carol; otherwise a carol id that repeats. */
export type TrackId = "mix" | Carol["id"];
export type SoundState = {
  enabled: boolean;
  /** True once the browser has let audio start. */
  ready: boolean;
  track: TrackId;
  /** Title of the carol currently playing, once music has started. */
  nowPlaying: string | null;
};

const KEYS = { enabled: "ss-sound", track: "ss-track" };
const MUSIC_LEVEL = 0.16;
const EFFECTS_LEVEL = 0.6;
const DUCKED = 0.35; // music level while an effect plays, relative to MUSIC_LEVEL
const LOOKAHEAD = 0.3; // seconds of music scheduled ahead of the clock
const PUMP_MS = 80;
const PAUSE_BETWEEN_CAROLS = 1.6; // seconds

// ---------- State, readable from React via useSyncExternalStore ----------

const SERVER_STATE: SoundState = { enabled: true, ready: false, track: "mix", nowPlaying: null };
const isTrack = (value: string | null): value is TrackId => value === "mix" || CAROLS.some((c) => c.id === value);

let state: SoundState =
  typeof window === "undefined"
    ? SERVER_STATE
    : { ...SERVER_STATE, enabled: load(KEYS.enabled) !== "off", track: validTrack(load(KEYS.track)) };
const listeners = new Set<() => void>();

function validTrack(value: string | null): TrackId {
  return isTrack(value) ? value : "mix";
}

function load(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or storage disabled: the choice just won't be remembered.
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

/** `song` is the bus for the current track, replaced (with a fade) when the listener switches tracks. */
type Audio = { ctx: AudioContext; music: GainNode; song: GainNode; effects: GainNode };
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
  const song = ctx.createGain();
  song.connect(music);
  const effects = ctx.createGain();
  effects.gain.value = EFFECTS_LEVEL;
  effects.connect(master);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void ctx.suspend();
    else if (state.enabled) void ctx.resume();
  });

  return { ctx, music, song, effects };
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

/** The carol being scheduled: which one, when it started (AudioContext time), and its next note. */
let song: { index: number; start: number; next: number } | null = null;
let pump: number | undefined;

/** The carol to play after `previous`: the chosen one, or in a mix any other carol at random. */
function pickCarol(previous: number | null) {
  if (state.track !== "mix") return CAROLS.findIndex((c) => c.id === state.track);
  const choices = CAROLS.map((_, i) => i).filter((i) => i !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

function beginCarol(index: number, start: number) {
  song = { index, start, next: 0 };
  setState({ nowPlaying: CAROLS[index].title });
}

function startMusic() {
  if (!audio) return;
  pump ??= window.setInterval(scheduleMusic, PUMP_MS);
  if (!song) beginCarol(pickCarol(null), audio.ctx.currentTime + 0.2);
  scheduleMusic();
}

/** Schedule every note that starts within the lookahead window, moving on to the next carol when one ends. */
function scheduleMusic() {
  if (!audio || !song) return;
  const { ctx, song: out } = audio;
  const horizon = ctx.currentTime + LOOKAHEAD;

  for (;;) {
    const { hits, length } = arrangement(song.index);
    while (song.next < hits.length && song.start + hits[song.next].at < horizon) {
      const hit = hits[song.next++];
      const at = Math.max(song.start + hit.at, ctx.currentTime);
      if (hit.voice === "melody") bell(ctx, out, hit.hz, at, 0.5, 1.2 + hit.length);
      else if (hit.voice === "bass") bass(ctx, out, hit.hz, at, hit.length);
      else jingle(ctx, out, at, 0.22);
    }
    const nextStart = song.start + length + PAUSE_BETWEEN_CAROLS;
    if (song.next < hits.length || nextStart >= horizon) return;
    beginCarol(pickCarol(song.index), nextStart);
  }
}

/** Fade out whatever is playing and start the chosen track straight away. */
function restartMusic() {
  if (!audio) return;
  const { ctx, music, song: old } = audio;
  old.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
  setTimeout(() => old.disconnect(), 800);
  audio.song = ctx.createGain();
  audio.song.connect(music);
  song = null;
  startMusic();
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

/** Turn sound on and start the music. Call from a user gesture. */
export function turnSoundOn() {
  save(KEYS.enabled, "on");
  if (!state.enabled) setState({ enabled: true });
  start();
}

/** Turn sound off and remember it. */
export function turnSoundOff() {
  save(KEYS.enabled, "off");
  setState({ enabled: false });
  void audio?.ctx.suspend();
}

/** The music button: starts sound if it isn't playing, otherwise turns it off. */
export function toggleSound() {
  if (state.enabled && state.ready) turnSoundOff();
  else turnSoundOn();
}

/** Pick a carol (or the mix) and play it now, turning sound on. Call from a user gesture. */
export function chooseTrack(track: TrackId) {
  save(KEYS.track, track);
  setState({ track });
  // Switching to the mix keeps the current carol going; picking a different carol starts it now.
  const current = song ? CAROLS[song.index].id : null;
  if (track !== "mix" && track !== current) restartMusic();
  turnSoundOn();
}

/** The carols a listener can choose from, in menu order. */
export const TRACKS: { id: TrackId; title: string }[] = [
  { id: "mix", title: "Mix" },
  ...CAROLS.map(({ id, title }) => ({ id, title })),
];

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
