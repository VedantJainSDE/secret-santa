import { describe, expect, it } from "vitest";
import { CAROLS } from "./carols";
import { lineLength, noteToHz, parseLine } from "./notes";

describe("noteToHz", () => {
  it("tunes to A4 = 440 and handles sharps and octaves", () => {
    expect(noteToHz("A4")).toBe(440);
    expect(noteToHz("A5")).toBe(880);
    expect(noteToHz("C4")).toBeCloseTo(261.63, 1);
    expect(noteToHz("F#5")).toBeCloseTo(739.99, 1);
  });

  it("rejects unknown notes", () => {
    expect(() => noteToHz("H4")).toThrow();
  });
});

describe("parseLine", () => {
  it("times notes and rests in beats, ignoring bar lines", () => {
    const events = parseLine("E5:1 -:0.5 | G5:2");
    expect(events.map((e) => e.at)).toEqual([0, 1, 1.5]);
    expect(events[1].hz).toBeNull();
    expect(lineLength(events)).toBe(3.5);
  });
});

describe("carols", () => {
  it.each(CAROLS.map((c) => [c.title, c] as const))("%s: melody and bass last equally long", (_, carol) => {
    const melody = lineLength(parseLine(carol.melody));
    expect(melody).toBeGreaterThan(0);
    expect(lineLength(parseLine(carol.bass))).toBe(melody);
  });
});
