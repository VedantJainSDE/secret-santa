// Traditional carols in the public domain, arranged as a music box over a soft bass.
// Notation is described in ./notes.ts. Each melody and its bass must last the same number of beats.

export type Carol = {
  /** Stable id, saved as the listener's choice. */
  id: string;
  title: string;
  /** Seconds per beat. */
  beat: number;
  melody: string;
  bass: string;
  /** Beats (counted from 0 within each bar) that get a sleigh-bell shake. */
  bellsOn?: { every: number; offsets: number[] };
};

export const CAROLS: Carol[] = [
  {
    id: "jingle-bells",
    title: "Jingle Bells",
    beat: 0.34,
    melody: `
      E5:1 E5:1 E5:2 | E5:1 E5:1 E5:2 | E5:1 G5:1 C5:1.5 D5:0.5 | E5:4 |
      F5:1 F5:1 F5:1.5 F5:0.5 | F5:1 E5:1 E5:1 E5:0.5 E5:0.5 | E5:1 D5:1 D5:1 E5:1 | D5:2 G5:2 |
      E5:1 E5:1 E5:2 | E5:1 E5:1 E5:2 | E5:1 G5:1 C5:1.5 D5:0.5 | E5:4 |
      F5:1 F5:1 F5:1 F5:1 | F5:1 E5:1 E5:1 E5:0.5 E5:0.5 | G5:1 G5:1 F5:1 D5:1 | C5:4`,
    bass: `
      C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 |
      F2:2 C3:2 | C3:2 G2:2 | G2:2 D3:2 | G2:2 D3:2 |
      C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 |
      F2:2 C3:2 | C3:2 G2:2 | G2:2 D3:2 | C3:4`,
    bellsOn: { every: 4, offsets: [1, 3] },
  },
  {
    id: "deck-the-halls",
    title: "Deck the Halls",
    beat: 0.4,
    melody: `
      G5:1.5 F5:0.5 E5:1 D5:1 | C5:1 D5:1 E5:1 C5:1 | D5:0.5 E5:0.5 F5:0.5 D5:0.5 E5:1.5 D5:0.5 | C5:1 B4:1 C5:2 |
      G5:1.5 F5:0.5 E5:1 D5:1 | C5:1 D5:1 E5:1 C5:1 | D5:0.5 E5:0.5 F5:0.5 D5:0.5 E5:1.5 D5:0.5 | C5:1 B4:1 C5:2 |
      D5:1.5 E5:0.5 F5:1 D5:1 | E5:1.5 F5:0.5 G5:1 D5:1 | E5:0.5 F#5:0.5 G5:1 A5:0.5 B5:0.5 C6:1 | B5:1 A5:1 G5:2 |
      G5:1.5 F5:0.5 E5:1 D5:1 | C5:1 D5:1 E5:1 C5:1 | A5:0.5 A5:0.5 A5:0.5 A5:0.5 G5:1.5 F5:0.5 | E5:1 D5:1 C5:2`,
    bass: `
      C3:2 G2:2 | C3:2 G2:2 | G2:2 C3:2 | G2:2 C3:2 |
      C3:2 G2:2 | C3:2 G2:2 | G2:2 C3:2 | G2:2 C3:2 |
      G2:2 D3:2 | C3:2 G2:2 | C3:2 D3:2 | D3:2 G2:2 |
      C3:2 G2:2 | C3:2 G2:2 | F2:2 C3:2 | G2:2 C3:2`,
  },
  {
    id: "we-wish-you",
    title: "We Wish You a Merry Christmas",
    beat: 0.38,
    melody: `
      D5:1 |
      G5:1 G5:0.5 A5:0.5 G5:0.5 F#5:0.5 | E5:1 E5:1 E5:1 | A5:1 A5:0.5 B5:0.5 A5:0.5 G5:0.5 | F#5:1 D5:1 D5:1 |
      B5:1 B5:0.5 C6:0.5 B5:0.5 A5:0.5 | G5:1 E5:1 D5:0.5 D5:0.5 | E5:1 A5:1 F#5:1 | G5:2 D5:1 |
      G5:1 G5:1 G5:1 | F#5:2 F#5:1 | G5:1 F#5:1 E5:1 | D5:2 A5:1 |
      B5:1 A5:0.5 A5:0.5 G5:0.5 G5:0.5 | D6:1 D5:1 D5:0.5 D5:0.5 | E5:1 A5:1 F#5:1 | G5:3`,
    bass: `
      -:1 |
      G2:3 | C3:3 | A2:3 | D3:3 |
      B2:3 | C3:3 | C3:1 D3:2 | G2:3 |
      G2:3 | D3:3 | C3:3 | D3:3 |
      G2:3 | D3:3 | C3:1 D3:2 | G2:3`,
  },
  {
    id: "silent-night",
    title: "Silent Night",
    beat: 0.42,
    melody: `
      G5:1.5 A5:0.5 G5:1 | E5:3 | G5:1.5 A5:0.5 G5:1 | E5:3 |
      D6:2 D6:1 | B5:3 | C6:2 C6:1 | G5:3 |
      A5:2 A5:1 | C6:1.5 B5:0.5 A5:1 | G5:1.5 A5:0.5 G5:1 | E5:3 |
      A5:2 A5:1 | C6:1.5 B5:0.5 A5:1 | G5:1.5 A5:0.5 G5:1 | E5:3 |
      D6:2 D6:1 | F6:1.5 D6:0.5 B5:1 | C6:3 | E6:3 |
      C6:1 G5:1 E5:1 | G5:1.5 F5:0.5 D5:1 | C5:3`,
    bass: `
      C3:3 | C3:3 | C3:3 | C3:3 |
      G2:3 | G2:3 | C3:3 | C3:3 |
      F2:3 | F2:3 | C3:3 | C3:3 |
      F2:3 | F2:3 | C3:3 | C3:3 |
      G2:3 | G2:3 | C3:3 | C3:3 |
      C3:3 | G2:3 | C3:3`,
  },
];
