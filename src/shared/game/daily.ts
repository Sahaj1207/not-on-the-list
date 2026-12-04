import { allGuests, guestIndex, type Guest } from './guest.ts';
import { pick, seeded, shuffle, type Rng } from './random.ts';
import {
  allHypotheses,
  allLiterals,
  tableCount,
  tableHas,
  tableKey,
  truthTable,
  type Hypothesis,
  type Literal,
  type Rule,
  type Table,
} from './rules.ts';

export const LINE_LENGTH = 16;
export const EXAM_LENGTH = 6;
const LAUNCH_DAY = Date.UTC(2026, 11, 1); // Puzzle #1 is 2026-12-01.

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

export const dateKeyOf = (d: Date): string => d.toISOString().slice(0, 10);

const parseKey = (key: string): Date => new Date(`${key}T00:00:00Z`);

export const puzzleNumber = (key: string): number =>
  Math.round((parseKey(key).getTime() - LAUNCH_DAY) / 86_400_000) + 1;

export type Tier = 1 | 2 | 3 | 4;

/** Difficulty climbs through the week, like newspaper puzzles. */
export const tierFor = (key: string): Tier => {
  const tiers: Tier[] = [3, 1, 1, 2, 3, 3, 4]; // Sun..Sat
  return tiers[parseKey(key).getUTCDay()] ?? 1;
};

export const TIER_NAMES: Record<Tier, string> = {
  1: 'Easy',
  2: 'Medium',
  3: 'Tricky',
  4: 'Devious',
};

// ---------------------------------------------------------------------------
// Picking tonight's rule
// ---------------------------------------------------------------------------

const featureOf = (l: Literal) =>
  l.atom.kind === 'count' ? 'accessories' : l.atom.feature;
const plain = (l: Literal) => !l.negated && l.atom.kind !== 'count';

const candidatesFor = (tier: Tier): Rule[] => {
  const lits = allLiterals();
  const singles: Rule[] = lits.map((lit) => ({ kind: 'lit', lit }));
  const pairs: Rule[] = [];
  for (let i = 0; i < lits.length; i++)
    for (let j = i + 1; j < lits.length; j++) {
      const a = lits[i]!;
      const b = lits[j]!;
      if (featureOf(a) === featureOf(b)) continue;
      pairs.push({ kind: 'and', a, b }, { kind: 'or', a, b });
    }
  switch (tier) {
    case 1:
      return singles.filter((r) => r.kind === 'lit' && plain(r.lit));
    case 2:
      return singles.filter((r) => r.kind === 'lit' && !plain(r.lit));
    case 3:
      return pairs.filter((r) => r.kind !== 'lit' && plain(r.a) && plain(r.b));
    case 4:
      return pairs.filter(
        (r) => r.kind !== 'lit' && plain(r.a) !== plain(r.b)
      );
  }
};

/** A rule is a fair secret if roughly 30–70% of all guests get in. */
const balanced = (rule: Rule): boolean => {
  const share = tableCount(truthTable(rule)) / allGuests().length;
  return share >= 0.3 && share <= 0.7;
};

export const pickRule = (rng: Rng, tier: Tier): Rule => {
  const pool = candidatesFor(tier).filter(balanced);
  return pick(rng, pool);
};

// ---------------------------------------------------------------------------
// Fairness: which rules are still possible given what the player has seen
// ---------------------------------------------------------------------------

export type Seen = { guest: Guest; admitted: boolean };

/** Share of all guests on which two rules give different verdicts. */
export const disagreement = (a: Table, b: Table): number => {
  let c = 0;
  for (let w = 0; w < a.length; w++) {
    let x = (a[w]! ^ b[w]!) >>> 0;
    while (x) {
      x &= x - 1;
      c++;
    }
  }
  return c / allGuests().length;
};

/**
 * A theory counts as "wrong" if it gives the wrong verdict for at least 10%
 * of all guests. Theories that differ only on rare edge cases are, for a
 * player, the same rule; no short exam could tell them apart anyway.
 */
export const WRONG_THRESHOLD = 0.1;

/** Rules that agree with every verdict so far but differ from the secret. */
export const rivals = (
  secret: Rule,
  seen: readonly Seen[],
  minDisagreement = 0
): Hypothesis[] => {
  const secretTable = truthTable(secret);
  const secretKey = tableKey(secretTable);
  const idx = seen.map((s) => ({ i: guestIndex(s.guest), ok: s.admitted }));
  return allHypotheses().filter(
    (h) =>
      tableKey(h.table) !== secretKey &&
      idx.every(({ i, ok }) => tableHas(h.table, i) === ok) &&
      (minDisagreement === 0 ||
        disagreement(h.table, secretTable) >= minDisagreement)
  );
};

// ---------------------------------------------------------------------------
// The line of guests
// ---------------------------------------------------------------------------

/**
 * Builds the line of guests. Each guest is chosen from a random handful to
 * split the remaining rival rules roughly in half, while keeping the number
 * let in and turned away close, so every guest teaches the player something.
 */
export const buildLine = (rng: Rng, secret: Rule): Guest[] => {
  const guests = allGuests();
  const secretTable = truthTable(secret);
  const line: Guest[] = [];
  const used = new Set<number>();
  let remaining = rivals(secret, [], WRONG_THRESHOLD);
  let ins = 0;

  while (line.length < LINE_LENGTH) {
    let best: { i: number; score: number } | null = null;
    // Late in the line only a few rivals are left, so look harder for the
    // guest that rules them out.
    const tries = remaining.length > 30 ? 40 : 400;
    const noise = Math.max(0.5, remaining.length * 0.05);
    for (let k = 0; k < tries; k++) {
      const i = Math.floor(rng() * guests.length);
      if (used.has(i)) continue;
      const inside = tableHas(secretTable, i);
      let agree = 0;
      for (const h of remaining) if (tableHas(h.table, i) === inside) agree++;
      const caught = remaining.length - agree;
      const outs = line.length - ins;
      const tilt = inside ? ins - outs : outs - ins;
      const score =
        caught - Math.max(0, tilt - 2) * 10_000 + rng() * noise;
      if (!best || score > best.score) best = { i, score };
    }
    if (!best) continue;
    const guest = guests[best.i]!;
    const inside = tableHas(secretTable, best.i);
    used.add(best.i);
    line.push(guest);
    if (inside) ins++;
    remaining = remaining.filter((h) => tableHas(h.table, best.i) === inside);
  }
  return line;
};

/**
 * The exam after "Call it": guests chosen to catch any rival rule that still
 * fits the evidence, so passing means you really cracked it. At least one
 * guest goes each way, so "let everyone in" never passes.
 */
export const buildExam = (
  rng: Rng,
  secret: Rule,
  seen: readonly Seen[]
): Guest[] => {
  const guests = allGuests();
  const secretTable = truthTable(secret);
  const used = new Set(seen.map((s) => guestIndex(s.guest)));
  let open = rivals(secret, seen, WRONG_THRESHOLD);
  const exam: number[] = [];

  const add = (i: number) => {
    exam.push(i);
    used.add(i);
    const inside = tableHas(secretTable, i);
    open = open.filter((h) => tableHas(h.table, i) === inside);
  };

  const count = (want: boolean) =>
    exam.filter((i) => tableHas(secretTable, i) === want).length;

  // Greedily catch as many rivals as possible.
  while (exam.length < EXAM_LENGTH && open.length > 0) {
    let best = -1;
    let bestCaught = 0;
    for (let k = 0; k < 300; k++) {
      const i = Math.floor(rng() * guests.length);
      if (used.has(i)) continue;
      const inside = tableHas(secretTable, i);
      // Keep room for at least one guest each way.
      if (count(inside) >= EXAM_LENGTH - 1) continue;
      let caught = 0;
      for (const h of open) if (tableHas(h.table, i) !== inside) caught++;
      if (caught > bestCaught) {
        bestCaught = caught;
        best = i;
      }
    }
    if (best < 0) break;
    add(best);
  }

  // Top up so both answers appear at least once. The rest is random, so the
  // mix of answers cannot be guessed from a pattern.
  while (exam.length < EXAM_LENGTH) {
    const want = count(true) < 1 ? true : count(false) < 1 ? false : rng() < 0.5;
    const i = Math.floor(rng() * guests.length);
    if (used.has(i) || tableHas(secretTable, i) !== want) continue;
    add(i);
  }
  return shuffle(
    rng,
    exam.map((i) => guests[i]!)
  );
};

// ---------------------------------------------------------------------------
// Tonight
// ---------------------------------------------------------------------------

export type Night = {
  dateKey: string;
  number: number;
  tier: Tier;
  rule: Rule;
  line: Guest[];
};

/**
 * The night for a date. `salt` is a secret kept per community on the server,
 * so the public source code cannot be used to work out tonight's rule.
 */
export const nightFor = (dateKey: string, salt = ''): Night => {
  const tier = tierFor(dateKey);
  const rng = seeded(`notonthelist:${dateKey}${salt ? `:${salt}` : ''}`);
  const rule = pickRule(rng, tier);
  return {
    dateKey,
    number: puzzleNumber(dateKey),
    tier,
    rule,
    line: buildLine(rng, rule),
  };
};
