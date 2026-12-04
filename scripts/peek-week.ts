// Prints a week of generated nights: `node --experimental-strip-types scripts/peek-week.ts 2026-12-07`
import { nightFor, TIER_NAMES } from '../src/shared/game/daily.ts';
import { admits, describeRule } from '../src/shared/game/rules.ts';

const start = new Date(`${process.argv[2] ?? '2026-12-07'}T00:00:00Z`);
for (let d = 0; d < 7; d++) {
  const key = new Date(start.getTime() + d * 86_400_000).toISOString().slice(0, 10);
  const t = performance.now();
  const n = nightFor(key);
  const ms = Math.round(performance.now() - t);
  const marks = n.line.map((g) => (admits(n.rule, g) ? '+' : '-')).join('');
  console.log(`#${n.number} ${key} [${TIER_NAMES[n.tier]}] ${describeRule(n.rule)} (${ms}ms) ${marks}`);
}
