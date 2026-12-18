import { describe, expect, it } from "vitest";
import { matches, pageInMemory, readPaging, readYear } from "./paging";

const people = Array.from({ length: 23 }, (_, i) => `Player ${i + 1}`);

describe("pageInMemory", () => {
  it("pages by 10", () => {
    const p = pageInMemory(people, "", 2, (x) => x);
    expect(p).toMatchObject({ total: 23, page: 2, pageCount: 3 });
    expect(p.items).toEqual(people.slice(10, 20));
  });

  it("filters before paging and clamps the page", () => {
    const p = pageInMemory(people, "player 2", 5, (x) => x);
    expect(p.items).toEqual(["Player 2", "Player 20", "Player 21", "Player 22", "Player 23"]);
    expect(p).toMatchObject({ total: 5, page: 1, pageCount: 1 });
  });

  it("has one empty page when nothing matches", () => {
    expect(pageInMemory(people, "zzz", 1, (x) => x)).toEqual({ items: [], total: 0, page: 1, pageCount: 1 });
  });
});

describe("matches", () => {
  it("ignores case and accents", () => {
    expect(matches("Zoë Fernández", "zoe fern")).toBe(true);
    expect(matches("Aarav", "priya")).toBe(false);
  });
});

describe("readPaging", () => {
  it("reads a prefixed query and page, and survives junk", () => {
    expect(readPaging({ uq: " ann ", upage: "3" }, "u")).toEqual({ q: "ann", page: 3 });
    expect(readPaging({ page: "-4" })).toEqual({ q: "", page: 1 });
    expect(readPaging({ page: "abc", q: ["x", "y"] })).toEqual({ q: "x", page: 1 });
  });
});

describe("readYear", () => {
  it("defaults to the given year", () => expect(readYear({}, 2026)).toBe(2026));
  it("reads a year", () => expect(readYear({ year: "2024" }, 2026)).toBe(2024));
  it("reads all years", () => expect(readYear({ year: "all" }, 2026)).toBe("all"));
  it("ignores junk", () => {
    expect(readYear({ year: "abc" }, 2026)).toBe(2026);
    expect(readYear({ year: "99" }, 2026)).toBe(2026);
  });
});
