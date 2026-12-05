import {
  accessoryCount,
  allGuests,
  FEATURE_VALUES,
  type Feature,
  type Guest,
} from './guest.ts';

// ---------------------------------------------------------------------------
// Rule language
//
// A rule is one literal, or two literals joined by AND / OR. A literal is an
// atom, optionally negated. This small grammar covers everything from
// "wears a hat" (Monday) to "is tall OR doesn't carry anything" (Saturday),
// and it is small enough to enumerate, which the fairness checker relies on.
// ---------------------------------------------------------------------------

export type Optional = 'hat' | 'eyewear' | 'holding';

export type Atom =
  | { kind: 'is'; feature: Feature; value: string }
  | { kind: 'has'; feature: Optional }
  | { kind: 'count'; op: 'eq' | 'gte'; n: number };

export type Literal = { atom: Atom; negated: boolean };

export type Rule =
  | { kind: 'lit'; lit: Literal }
  | { kind: 'and' | 'or'; a: Literal; b: Literal };

const evalAtom = (atom: Atom, g: Guest): boolean => {
  switch (atom.kind) {
    case 'is':
      return g[atom.feature] === atom.value;
    case 'has':
      return g[atom.feature] !== 'none';
    case 'count': {
      const c = accessoryCount(g);
      return atom.op === 'eq' ? c === atom.n : c >= atom.n;
    }
  }
};

const evalLit = (lit: Literal, g: Guest): boolean =>
  evalAtom(lit.atom, g) !== lit.negated;

export const admits = (rule: Rule, g: Guest): boolean => {
  switch (rule.kind) {
    case 'lit':
      return evalLit(rule.lit, g);
    case 'and':
      return evalLit(rule.a, g) && evalLit(rule.b, g);
    case 'or':
      return evalLit(rule.a, g) || evalLit(rule.b, g);
  }
};

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const HAT_WORDS: Record<string, string> = {
  tophat: 'a top hat',
  beanie: 'a beanie',
  crown: 'a crown',
};
const EYE_WORDS: Record<string, string> = {
  glasses: 'glasses',
  shades: 'sunglasses',
};
const HOLD_WORDS: Record<string, string> = {
  balloon: 'a balloon',
  flowers: 'flowers',
  briefcase: 'a briefcase',
};
const PATTERN_WORDS: Record<string, string> = {
  plain: 'plain clothes',
  stripes: 'stripes',
  spots: 'spots',
};
// Guests are people: "round" is a short build and "square" a broad one.
const BUILD_WORDS: Record<string, string> = {
  round: 'short',
  tall: 'tall',
  square: 'broad',
};

const HAS_WORDS: Record<Optional, [string, string]> = {
  hat: ['wear a hat', "don't wear a hat"],
  eyewear: ['wear eyewear', "don't wear any eyewear"],
  holding: ['carry something', "don't carry anything"],
};

const plural = (n: number) => (n === 1 ? 'accessory' : 'accessories');

/** Verb phrase for a literal, e.g. "wear a crown" / "aren't blue". */
export const describeLiteral = (lit: Literal): string => {
  const { atom, negated: no } = lit;
  switch (atom.kind) {
    case 'is':
      switch (atom.feature) {
        case 'hat':
          return `${no ? "don't wear" : 'wear'} ${HAT_WORDS[atom.value]}`;
        case 'eyewear':
          return `${no ? "don't wear" : 'wear'} ${EYE_WORDS[atom.value]}`;
        case 'holding':
          return `${no ? "don't carry" : 'carry'} ${HOLD_WORDS[atom.value]}`;
        case 'pattern':
          return `${no ? "don't wear" : 'wear'} ${PATTERN_WORDS[atom.value]}`;
        case 'color':
          return `${no ? "don't wear" : 'wear'} ${atom.value}`;
        default: // shape
          return `${no ? "aren't" : 'are'} ${BUILD_WORDS[atom.value]}`;
      }
    case 'has':
      return HAS_WORDS[atom.feature][no ? 1 : 0];
    case 'count':
      if (atom.op === 'eq')
        return `${no ? "don't have" : 'have'} exactly ${atom.n} ${plural(atom.n)}`;
      return no
        ? `have fewer than ${atom.n} ${plural(atom.n)}`
        : `have ${atom.n} or more ${plural(atom.n)}`;
  }
};

/** Full sentence, e.g. "Only guests who wear a hat and aren't blue." */
export const describeRule = (rule: Rule): string => {
  const body =
    rule.kind === 'lit'
      ? describeLiteral(rule.lit)
      : `${describeLiteral(rule.a)} ${rule.kind} ${describeLiteral(rule.b)}`;
  return `Only guests who ${body}.`;
};

/** Features a rule talks about; used for hints. */
export const ruleFeatures = (rule: Rule): string[] => {
  const of = (l: Literal) =>
    l.atom.kind === 'count' ? 'accessories' : l.atom.feature;
  const lits = rule.kind === 'lit' ? [rule.lit] : [rule.a, rule.b];
  return [...new Set(lits.map(of))];
};

// ---------------------------------------------------------------------------
// Enumeration and truth tables
// ---------------------------------------------------------------------------

export const allAtoms = (): Atom[] => {
  const atoms: Atom[] = [];
  for (const feature of Object.keys(FEATURE_VALUES) as Feature[]) {
    for (const value of FEATURE_VALUES[feature]) {
      if (value === 'none') continue; // covered by 'has' + negation
      atoms.push({ kind: 'is', feature, value });
    }
  }
  for (const feature of ['hat', 'eyewear', 'holding'] as const)
    atoms.push({ kind: 'has', feature });
  for (const n of [0, 1, 2, 3]) atoms.push({ kind: 'count', op: 'eq', n });
  atoms.push({ kind: 'count', op: 'gte', n: 2 });
  return atoms;
};

export const allLiterals = (): Literal[] =>
  allAtoms().flatMap((atom) => [
    { atom, negated: false },
    { atom, negated: true },
  ]);

/** Bitset of which of the 1728 guests a rule admits. */
export type Table = Uint32Array;
const WORDS = Math.ceil(allGuests().length / 32);

export const truthTable = (rule: Rule): Table => {
  const t = new Uint32Array(WORDS);
  allGuests().forEach((g, i) => {
    if (admits(rule, g)) t[i >>> 5]! |= 1 << (i & 31);
  });
  return t;
};

export const tableHas = (t: Table, i: number): boolean =>
  ((t[i >>> 5]! >>> (i & 31)) & 1) === 1;

export const tableKey = (t: Table): string => Array.from(t).join(',');

export const tableCount = (t: Table): number => {
  let c = 0;
  for (let w of t) {
    while (w) {
      w &= w - 1;
      c++;
    }
  }
  return c;
};

export type Hypothesis = { rule: Rule; table: Table };

let cachedHypotheses: Hypothesis[] | null = null;

/**
 * Every distinct rule the grammar can express, with duplicates (rules that
 * admit exactly the same guests) removed. This is "everything a player could
 * reasonably be thinking", and the fairness checker plays against it.
 */
export const allHypotheses = (): Hypothesis[] => {
  if (cachedHypotheses) return cachedHypotheses;
  const lits = allLiterals();
  const seen = new Set<string>();
  const out: Hypothesis[] = [];
  const add = (rule: Rule) => {
    const table = truthTable(rule);
    const key = tableKey(table);
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ rule, table });
  };
  for (const lit of lits) add({ kind: 'lit', lit });
  for (let i = 0; i < lits.length; i++)
    for (let j = i + 1; j < lits.length; j++) {
      const a = lits[i]!;
      const b = lits[j]!;
      add({ kind: 'and', a, b });
      add({ kind: 'or', a, b });
    }
  cachedHypotheses = out;
  return out;
};
