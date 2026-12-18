/**
 * Secret Santa draw.
 *
 * Model: a directed "may give to" graph over the participants. An edge i → j
 * exists when i ≠ j and neither person blocked the other (blocks are mutual).
 * A valid draw is a permutation that only uses edges.
 *
 * 1. Feasibility is a bipartite perfect-matching problem (givers × receivers),
 *    solved exactly in polynomial time with augmenting paths. When it fails,
 *    the alternating tree from an unmatched giver is a Hall's-theorem witness:
 *    a set of people who, between them, have fewer possible recipients than
 *    members. Those are the people we report as "conflicted".
 * 2. We prefer one single loop (A → B → C → … → A) because it makes the reveal
 *    a chain with nobody in a closed pair. That is a Hamiltonian cycle, so we
 *    search for it with randomised DFS under a step budget. Secret Santa graphs
 *    are dense (at most 3 blocks per person), so this almost always succeeds on
 *    the first descent; on a complete graph it yields a uniformly random cycle.
 * 3. If no loop is found within budget, we fall back to a random perfect
 *    matching, which is still a fair, valid draw (it may contain several loops).
 *
 * Everything is pure and takes an injectable `random` for deterministic tests.
 */

export type Random = () => number;

/** A mutual block between two participant ids. Order does not matter. */
export type Block = readonly [string, string];

export type Pair = { giverId: string; receiverId: string };

export type DrawResult =
  | { ok: true; pairs: Pair[]; singleLoop: boolean }
  | { ok: false; conflicted: string[] };

export type FeasibilityResult = { ok: true } | { ok: false; conflicted: string[] };

const LOOP_SEARCH_BUDGET = 20_000;

/** Cryptographically strong random float in [0, 1). Default for real draws. */
export const secureRandom: Random = () => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
};

// ─── Graph ──────────────────────────────────────────────────────────────────

/** adjacency[i] = indices that participant i may give to. */
type Graph = { ids: string[]; adjacency: number[][]; allowed: boolean[][] };

function buildGraph(ids: readonly string[], blocks: readonly Block[]): Graph {
  const n = ids.length;
  const index = new Map(ids.map((id, i) => [id, i]));
  const allowed = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => i !== j),
  );
  for (const [a, b] of blocks) {
    const i = index.get(a);
    const j = index.get(b);
    if (i === undefined || j === undefined) continue; // block on someone not drawing
    allowed[i][j] = false;
    allowed[j][i] = false;
  }
  const adjacency = allowed.map((row) =>
    row.flatMap((ok, j) => (ok ? [j] : [])),
  );
  return { ids: [...ids], adjacency, allowed };
}

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ─── Perfect matching (feasibility + fallback draw) ───────────────────────────

type Matching = { receiverOf: Int32Array; giverOf: Int32Array };

/**
 * Maximum bipartite matching by augmenting paths (Kuhn), O(V·E).
 * Visiting givers and edges in random order makes the result a random draw.
 */
function maximumMatching(graph: Graph, random?: Random): Matching {
  const n = graph.ids.length;
  const receiverOf = new Int32Array(n).fill(-1);
  const giverOf = new Int32Array(n).fill(-1);
  const order = random ? shuffle(graph.adjacency.map((_, i) => i), random) : graph.adjacency.map((_, i) => i);
  const edges = random ? graph.adjacency.map((row) => shuffle(row, random)) : graph.adjacency;

  const seen = new Uint8Array(n);
  const augment = (giver: number): boolean => {
    for (const receiver of edges[giver]) {
      if (seen[receiver]) continue;
      seen[receiver] = 1;
      if (giverOf[receiver] === -1 || augment(giverOf[receiver])) {
        receiverOf[giver] = receiver;
        giverOf[receiver] = giver;
        return true;
      }
    }
    return false;
  };

  for (const giver of order) {
    seen.fill(0);
    augment(giver);
  }
  return { receiverOf, giverOf };
}

/**
 * Hall witness: givers reachable by alternating paths from any unmatched giver.
 * Together they can reach fewer receivers than their own count.
 */
function hallWitness(graph: Graph, m: Matching): number[] {
  const n = graph.ids.length;
  const visitedGiver = new Uint8Array(n);
  const visitedReceiver = new Uint8Array(n);
  const queue: number[] = [];
  for (let g = 0; g < n; g++) {
    if (m.receiverOf[g] === -1) {
      visitedGiver[g] = 1;
      queue.push(g);
    }
  }
  while (queue.length) {
    const g = queue.shift()!;
    for (const r of graph.adjacency[g]) {
      if (visitedReceiver[r]) continue;
      visitedReceiver[r] = 1;
      const next = m.giverOf[r];
      if (next !== -1 && !visitedGiver[next]) {
        visitedGiver[next] = 1;
        queue.push(next);
      }
    }
  }
  return [...visitedGiver.keys()].filter((g) => visitedGiver[g]);
}

function feasibility(graph: Graph): { ok: true; matching: Matching } | { ok: false; conflicted: string[] } {
  const matching = maximumMatching(graph);
  if (matching.receiverOf.every((r) => r !== -1)) return { ok: true, matching };
  return { ok: false, conflicted: hallWitness(graph, matching).map((i) => graph.ids[i]) };
}

// ─── Single loop (Hamiltonian cycle) ────────────────────────────────────────

function findSingleLoop(graph: Graph, random: Random, budget = LOOP_SEARCH_BUDGET): number[] | null {
  const n = graph.ids.length;
  const start = Math.floor(random() * n);
  const path = [start];
  const onPath = new Uint8Array(n);
  onPath[start] = 1;
  let steps = 0;

  const extend = (current: number): boolean => {
    if (path.length === n) return graph.allowed[current][start];
    for (const next of shuffle(graph.adjacency[current], random)) {
      if (onPath[next]) continue;
      if (++steps > budget) return false;
      onPath[next] = 1;
      path.push(next);
      if (extend(next)) return true;
      path.pop();
      onPath[next] = 0;
    }
    return false;
  };

  return extend(start) ? path : null;
}

// ─── Public API ─────────────────────────────────────────────────────────────

/** Can these participants be drawn with these blocks? Reports who is stuck if not. */
export function checkFeasibility(ids: readonly string[], blocks: readonly Block[]): FeasibilityResult {
  if (ids.length < 2) return { ok: false, conflicted: [...ids] };
  const result = feasibility(buildGraph(ids, blocks));
  return result.ok ? { ok: true } : result;
}

/** Draw names. Prefers one single loop; falls back to any valid random draw. */
export function draw(ids: readonly string[], blocks: readonly Block[], random: Random = secureRandom): DrawResult {
  if (ids.length < 2) return { ok: false, conflicted: [...ids] };
  const graph = buildGraph(ids, blocks);

  const check = feasibility(graph);
  if (!check.ok) return check;

  const loop = findSingleLoop(graph, random);
  if (loop) {
    const pairs = loop.map((giver, k) => ({
      giverId: graph.ids[giver],
      receiverId: graph.ids[loop[(k + 1) % loop.length]],
    }));
    return { ok: true, pairs, singleLoop: true };
  }

  const { receiverOf } = maximumMatching(graph, random);
  const pairs = [...receiverOf].map((receiver, giver) => ({
    giverId: graph.ids[giver],
    receiverId: graph.ids[receiver],
  }));
  return { ok: true, pairs, singleLoop: false };
}

/**
 * Remove as few blocks as needed to make the draw possible.
 * Greedy: repeatedly drop a block that touches the current conflict set,
 * preferring blocks made by whoever blocks the most people.
 */
export function relaxBlocks(
  ids: readonly string[],
  blocks: readonly Block[],
): { blocks: Block[]; dropped: Block[] } {
  let kept = [...blocks];
  const dropped: Block[] = [];

  for (;;) {
    const result = checkFeasibility(ids, kept);
    if (result.ok || kept.length === 0) return { blocks: kept, dropped };

    const conflicted = new Set(result.conflicted);
    const blockCount = new Map<string, number>();
    for (const [a] of kept) blockCount.set(a, (blockCount.get(a) ?? 0) + 1);

    const candidates = kept
      .map((block, index) => ({ block, index }))
      .filter(({ block: [a, b] }) => conflicted.has(a) || conflicted.has(b));
    const pool = candidates.length ? candidates : kept.map((block, index) => ({ block, index }));
    pool.sort((x, y) => (blockCount.get(y.block[0]) ?? 0) - (blockCount.get(x.block[0]) ?? 0));

    const [victim] = pool;
    dropped.push(victim.block);
    kept = kept.filter((_, i) => i !== victim.index);
  }
}

/** Would adding this one block make the draw impossible? Used for live warnings. */
export function wouldBreakDraw(ids: readonly string[], blocks: readonly Block[], candidate: Block): boolean {
  return !checkFeasibility(ids, [...blocks, candidate]).ok;
}
