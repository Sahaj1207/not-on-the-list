import { useEffect, useState } from 'react';
import type { Night } from '../../shared/game/daily';
import { TIER_NAMES } from '../../shared/game/daily';
import { resultGrid, score, type PlayState } from '../../shared/game/play';
import { describeRule } from '../../shared/game/rules';
import { OwnerFace } from './Owner';

const untilMidnightUtc = (): string => {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const mins = Math.max(0, Math.floor((next - now.getTime()) / 60000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

export const shareText = (night: Night, s: PlayState): string => {
  const head =
    s.outcome === 'cracked'
      ? `Not On The List #${night.number} 🚪 cracked in ${score(s)}`
      : `Not On The List #${night.number} 🚪 busted`;
  return `${head}\n${resultGrid(s)}`;
};

export const ResultCard = ({
  night,
  state,
  onShare,
}: {
  night: Night;
  state: PlayState;
  onShare: (text: string) => void;
}) => {
  const [countdown, setCountdown] = useState(untilMidnightUtc);
  useEffect(() => {
    const t = setInterval(() => setCountdown(untilMidnightUtc()), 30_000);
    return () => clearInterval(t);
  }, []);

  const cracked = state.outcome === 'cracked';
  return (
    <div className="pop-in mx-3 rounded-3xl bg-plum border-2 border-plum-2 p-5 text-center shadow-[0_8px_0_rgba(0,0,0,0.35)]">
      <OwnerFace mood={cracked ? 'pleased' : 'smug'} className="w-16 h-16 mx-auto -mt-12 bob" />
      <p className="text-muted text-xs font-bold uppercase tracking-widest mt-2">
        Night #{night.number} · {TIER_NAMES[night.tier]}
      </p>
      <h2 className="neon text-3xl mt-1">{cracked ? 'Cracked!' : 'Busted'}</h2>
      {cracked && (
        <p className="text-lg font-extrabold mt-1">
          in <span className="text-neon-2">{score(state)}</span> guests
          {state.failedCalls > 0 && (
            <span className="text-muted font-bold text-sm"> (incl. +{state.failedCalls * 3} for wrong calls)</span>
          )}
        </p>
      )}

      <div className="mt-4 rounded-2xl bg-night-2 px-4 py-3">
        <p className="text-[11px] uppercase tracking-widest font-bold text-muted">Tonight's list</p>
        <p className="text-base font-extrabold mt-0.5">{describeRule(night.rule)}</p>
      </div>

      <p className="mt-4 text-xl tracking-tight break-all" aria-label="Your result grid">
        {resultGrid(state)}
      </p>

      <button
        className="mt-4 w-full rounded-2xl bg-neon text-ink font-display text-lg py-3 shadow-[0_4px_0_#a32067] active:translate-y-1 active:shadow-none transition-transform"
        onClick={() => onShare(shareText(night, state))}
      >
        Share result
      </button>
      <p className="mt-3 text-sm text-muted">
        New list in <span className="font-extrabold text-cream">{countdown}</span>
      </p>
    </div>
  );
};
