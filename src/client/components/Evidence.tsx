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
    style={{ borderColor: tone === 'in' ? 'rgba(61,220,151,0.45)' : 'rgba(255,107,107,0.45)' }}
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
          <GuestArt guest={v.guest} className="w-11 h-auto" />
          {v.said !== v.admitted && (
            <span
              className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-out border-2 border-night-2"
              title="You got this one wrong"
            />
          )}
        </li>
      ))}
      {items.length === 0 && <li className="text-xs text-muted/70 py-2">Nobody yet</li>}
    </ul>
  </section>
);
