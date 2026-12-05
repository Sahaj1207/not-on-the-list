import type { Verdict } from '../../shared/game/play';
import { GuestArt } from './GuestArt';

/**
 * The board of everyone judged so far, sorted by the truth. This is the
 * player's evidence; it is where the rule is actually worked out.
 */
export const Evidence = ({ history }: { history: readonly Verdict[] }) => {
  const ins = history.filter((v) => v.admitted);
  const outs = history.filter((v) => !v.admitted);
  return (
    <div className="grid grid-cols-2 gap-2 px-3">
      <Shelf title="On the list" tone="in" items={ins} />
      <Shelf title="Not on the list" tone="out" items={outs} />
    </div>
  );
};

const Shelf = ({
  title,
  tone,
  items,
}: {
  title: string;
  tone: 'in' | 'out';
  items: readonly Verdict[];
}) => (
  <section
    className="rounded-2xl bg-night-2/80 border-2 px-2 pt-1 pb-1.5 min-h-[86px]"
    style={{
      borderColor:
        tone === 'in' ? 'rgba(61,220,151,0.45)' : 'rgba(255,107,107,0.45)',
    }}
    aria-label={`${title}: ${items.length}`}
  >
    <h2
      className="text-[11px] font-extrabold uppercase tracking-wider mb-0.5"
      style={{ color: tone === 'in' ? 'var(--color-in)' : 'var(--color-out)' }}
    >
      {tone === 'in' ? '✓ ' : '✕ '}
      {title}
    </h2>
    <ul className="flex flex-wrap gap-0.5">
      {items.map((v, i) => (
        <li key={i} className="relative pop-in">
          <GuestArt guest={v.guest} compact className="w-[52px] h-auto" />
          {v.said !== v.admitted && (
            // A square tag at the bottom-left, beside the legs, so it can't be mistaken for a
            // red balloon (round, held at the right).
            <span
              className="absolute bottom-0 -left-0.5 w-4 h-4 rounded-[5px] bg-night border-[1.5px] border-out text-out text-[10px] leading-none font-black grid place-items-center"
              title="You called this one wrong"
              aria-label="you called this one wrong"
            >
              ✕
            </span>
          )}
        </li>
      ))}
      {items.length === 0 && (
        <li className="text-xs text-muted/70 py-2">Nobody yet</li>
      )}
    </ul>
  </section>
);
