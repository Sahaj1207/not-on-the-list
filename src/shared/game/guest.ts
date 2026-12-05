// A guest is a combination of visible features. Every rule in the game is a
// statement about these features, so this file is the game's vocabulary.

export const SHAPES = ['round', 'tall', 'square'] as const;
export const COLORS = ['yellow', 'blue', 'pink', 'green'] as const;
export const HATS = ['none', 'tophat', 'beanie', 'crown'] as const;
export const EYEWEAR = ['none', 'glasses', 'shades'] as const;
export const HOLDING = ['none', 'balloon', 'flowers', 'briefcase'] as const;
export const PATTERNS = ['plain', 'stripes', 'spots'] as const;

export type Shape = (typeof SHAPES)[number];
export type Color = (typeof COLORS)[number];
export type Hat = (typeof HATS)[number];
export type Eyewear = (typeof EYEWEAR)[number];
export type Holding = (typeof HOLDING)[number];
export type Pattern = (typeof PATTERNS)[number];

export type Guest = {
  shape: Shape;
  color: Color;
  hat: Hat;
  eyewear: Eyewear;
  holding: Holding;
  pattern: Pattern;
};

export type Feature = keyof Guest;

export const FEATURE_VALUES = {
  shape: SHAPES,
  color: COLORS,
  hat: HATS,
  eyewear: EYEWEAR,
  holding: HOLDING,
  pattern: PATTERNS,
} as const satisfies { [K in Feature]: readonly Guest[K][] };

export const FEATURES: readonly Feature[] = [
  'shape',
  'color',
  'hat',
  'eyewear',
  'holding',
  'pattern',
];

/** Number of accessories worn or carried: hat, eyewear and held item. */
export const accessoryCount = (g: Guest): number =>
  (g.hat !== 'none' ? 1 : 0) +
  (g.eyewear !== 'none' ? 1 : 0) +
  (g.holding !== 'none' ? 1 : 0);

export const guestKey = (g: Guest): string =>
  `${g.shape}.${g.color}.${g.hat}.${g.eyewear}.${g.holding}.${g.pattern}`;

export const sameGuest = (a: Guest, b: Guest): boolean =>
  guestKey(a) === guestKey(b);

/** Position of a guest in allGuests(), computed without searching. */
export const guestIndex = (g: Guest): number =>
  ((((SHAPES.indexOf(g.shape) * 4 + COLORS.indexOf(g.color)) * 4 +
    HATS.indexOf(g.hat)) *
    3 +
    EYEWEAR.indexOf(g.eyewear)) *
    4 +
    HOLDING.indexOf(g.holding)) *
    3 +
  PATTERNS.indexOf(g.pattern);

let cachedAll: Guest[] | null = null;

/** Every possible guest (3·4·4·3·4·3 = 1728). */
export const allGuests = (): Guest[] => {
  if (cachedAll) return cachedAll;
  const out: Guest[] = [];
  for (const shape of SHAPES)
    for (const color of COLORS)
      for (const hat of HATS)
        for (const eyewear of EYEWEAR)
          for (const holding of HOLDING)
            for (const pattern of PATTERNS)
              out.push({ shape, color, hat, eyewear, holding, pattern });
  cachedAll = out;
  return out;
};

// Human words for each value, used in rule text.
export const VALUE_WORDS: { [K in Feature]: Record<Guest[K], string> } = {
  // Guests are drawn as people: "round" is a short build, "square" a broad one.
  shape: { round: 'short', tall: 'tall', square: 'broad' },
  color: { yellow: 'yellow', blue: 'blue', pink: 'pink', green: 'green' },
  hat: {
    none: 'no hat',
    tophat: 'a top hat',
    beanie: 'a beanie',
    crown: 'a crown',
  },
  eyewear: { none: 'no eyewear', glasses: 'glasses', shades: 'sunglasses' },
  holding: {
    none: 'empty hands',
    balloon: 'a balloon',
    flowers: 'flowers',
    briefcase: 'a briefcase',
  },
  pattern: { plain: 'plain clothes', stripes: 'stripes', spots: 'spots' },
};
