// Tiny note notation for the in-browser carols.
//   "E5:1 G5:0.5 -:2 | C5:4"  →  note:beats pairs, "-" is a rest, "|" marks bars (ignored).

/** One note (or rest, when hz is null), timed in beats from the start of the line. */
export type NoteEvent = { at: number; hz: number | null; beats: number };

const SEMITONES_FROM_A: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };

/** "F#4" → frequency in Hz, tuned to A4 = 440. */
export function noteToHz(note: string): number {
  const match = /^([A-G])([#b]?)(\d)$/.exec(note);
  if (!match) throw new Error(`Unknown note "${note}"`);
  const [, letter, accidental, octave] = match;
  const shift = accidental === "#" ? 1 : accidental === "b" ? -1 : 0;
  const semitones = SEMITONES_FROM_A[letter] + shift + (Number(octave) - 4) * 12;
  return 440 * 2 ** (semitones / 12);
}

/** Parse a line of notation into timed events. */
export function parseLine(line: string): NoteEvent[] {
  const events: NoteEvent[] = [];
  let at = 0;
  for (const token of line.split(/\s+/)) {
    if (!token || token === "|") continue;
    const [note, length] = token.split(":");
    const beats = Number(length);
    if (!(beats > 0)) throw new Error(`Bad length in "${token}"`);
    events.push({ at, hz: note === "-" ? null : noteToHz(note), beats });
    at += beats;
  }
  return events;
}

/** Total length of a parsed line, in beats. */
export const lineLength = (events: NoteEvent[]) => events.reduce((sum, e) => sum + e.beats, 0);
