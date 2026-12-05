import { ruleFeatures, type Rule } from './rules.ts';

// Hints point at what the rule is about, never at the answer itself.

export const HINT_PENALTY = 2;
export const MAX_HINTS = 2;

const TOPIC: Record<string, string> = {
  shape: 'their build',
  color: 'the color they wear',
  hat: 'hats',
  eyewear: 'eyewear',
  holding: 'what they carry',
  pattern: 'the pattern on their clothes',
  accessories: 'how many accessories they have',
};

const topic = (feature: string): string => TOPIC[feature] ?? feature;

/** The hints for a rule, in the order they are given. Always MAX_HINTS long. */
export const hintsFor = (rule: Rule): string[] => {
  const [first = '', second] = ruleFeatures(rule);
  const one = `It's about ${topic(first)}.`;
  if (second) return [one, `…and ${topic(second)} too.`];
  if (rule.kind === 'lit')
    return [one, `Only ${topic(first)}. Nothing else matters.`];
  return [one, `Only ${topic(first)}, but two kinds of it matter.`];
};
