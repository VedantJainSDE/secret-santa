import { describe, expect, it } from "vitest";
import { checkFeasibility, draw, relaxBlocks, wouldBreakDraw, type Block, type Pair } from "./matching";

/** Small deterministic PRNG (mulberry32) so failures are reproducible. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

function assertValid(ids: string[], blocks: Block[], pairs: Pair[]) {
  expect(pairs).toHaveLength(ids.length);
  expect(new Set(pairs.map((p) => p.giverId))).toEqual(new Set(ids));
  expect(new Set(pairs.map((p) => p.receiverId))).toEqual(new Set(ids));
  const blocked = new Set(blocks.flatMap(([a, b]) => [`${a}>${b}`, `${b}>${a}`]));
  for (const { giverId, receiverId } of pairs) {
    expect(giverId).not.toBe(receiverId);
    expect(blocked.has(`${giverId}>${receiverId}`)).toBe(false);
  }
}

function isSingleLoop(pairs: Pair[]) {
  const next = new Map(pairs.map((p) => [p.giverId, p.receiverId]));
  let current = pairs[0].giverId;
  for (let i = 0; i < pairs.length; i++) current = next.get(current)!;
  // After n hops we must be back at the start, and never earlier.
  const seen = new Set<string>();
  let walker = pairs[0].giverId;
  do {
    seen.add(walker);
    walker = next.get(walker)!;
  } while (walker !== pairs[0].giverId);
  return current === pairs[0].giverId && seen.size === pairs.length;
}

describe("draw", () => {
  it("produces a valid single loop with no blocks", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ids = people(2 + (seed % 12));
      const result = draw(ids, [], seeded(seed));
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      assertValid(ids, [], result.pairs);
      expect(result.singleLoop).toBe(true);
      expect(isSingleLoop(result.pairs)).toBe(true);
    }
  });

  it("respects mutual blocks", () => {
    const ids = people(6);
    const blocks: Block[] = [["p0", "p1"], ["p0", "p2"], ["p3", "p4"], ["p5", "p1"]];
    for (let seed = 1; seed <= 50; seed++) {
      const result = draw(ids, blocks, seeded(seed));
      expect(result.ok).toBe(true);
      if (result.ok) assertValid(ids, blocks, result.pairs);
    }
  });

  it("ignores blocks on people who are not drawing", () => {
    const result = draw(people(3), [["p0", "ghost"]], seeded(7));
    expect(result.ok).toBe(true);
  });

  it("reports the people who make the draw impossible", () => {
    // p0 blocks everyone else, so p0 can neither give nor receive.
    const ids = people(4);
    const blocks: Block[] = [["p0", "p1"], ["p0", "p2"], ["p0", "p3"]];
    const result = draw(ids, blocks, seeded(1));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.conflicted).toContain("p0");
  });

  it("rejects groups smaller than two", () => {
    expect(draw(["solo"], []).ok).toBe(false);
  });

  it("is fast on large dense groups", () => {
    const ids = people(100);
    const blocks: Block[] = ids.flatMap((id, i) => [
      [id, ids[(i + 1) % 100]] as Block,
      [id, ids[(i + 7) % 100]] as Block,
      [id, ids[(i + 31) % 100]] as Block,
    ]);
    const started = performance.now();
    const result = draw(ids, blocks, seeded(3));
    expect(performance.now() - started).toBeLessThan(500);
    expect(result.ok).toBe(true);
    if (result.ok) {
      assertValid(ids, blocks, result.pairs);
      expect(result.singleLoop).toBe(true);
    }
  });

  it("falls back to several loops when one loop is impossible", () => {
    // Two cliques joined by nothing: valid draws exist, a single loop does not.
    const ids = people(6);
    const left = ["p0", "p1", "p2"];
    const right = ["p3", "p4", "p5"];
    const blocks: Block[] = left.flatMap((a) => right.map((b) => [a, b] as Block));
    const result = draw(ids, blocks, seeded(9));
    expect(result.ok).toBe(true);
    if (result.ok) {
      assertValid(ids, blocks, result.pairs);
      expect(result.singleLoop).toBe(false);
    }
  });
});

describe("feasibility helpers", () => {
  it("checkFeasibility matches draw", () => {
    expect(checkFeasibility(people(3), []).ok).toBe(true);
    expect(checkFeasibility(people(3), [["p0", "p1"], ["p0", "p2"]]).ok).toBe(false);
  });

  it("wouldBreakDraw flags the block that closes the last option", () => {
    const ids = people(3);
    expect(wouldBreakDraw(ids, [["p0", "p1"]], ["p0", "p2"])).toBe(true);
    expect(wouldBreakDraw(people(5), [["p0", "p1"]], ["p0", "p2"])).toBe(false);
  });

  it("relaxBlocks drops the fewest blocks needed", () => {
    const ids = people(4);
    const blocks: Block[] = [["p0", "p1"], ["p0", "p2"], ["p0", "p3"], ["p1", "p2"]];
    const { blocks: kept, dropped } = relaxBlocks(ids, blocks);
    expect(checkFeasibility(ids, kept).ok).toBe(true);
    expect(dropped).toHaveLength(1);
    expect(dropped[0][0]).toBe("p0");
  });
});
