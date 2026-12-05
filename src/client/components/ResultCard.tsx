import { useEffect, useState, type MouseEvent } from 'react';
import type { Ending, Me, NightInfo } from '../../shared/api';
import { TIER_NAMES } from '../../shared/game/daily';
import type { Backend } from '../lib/backend';
import { copyText, mayCommentAsUser, shareResult } from '../lib/platform';
import { OwnerFace } from './Owner';

const untilMidnightUtc = (): string => {
  const now = new Date();
  const next = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1
  );
  const mins = Math.max(0, Math.floor((next - now.getTime()) / 60000));
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

export const ResultCard = ({
  night,
  outcome,
  penalty,
  ending,
  me,
  backend,
  onToast,
  onCommented,
}: {
  night: NightInfo;
  outcome: 'cracked' | 'busted' | null;
  /** Guests added to the score for wrong calls and hints. */
  penalty: number;
  ending: Ending;
  me: Me;
  backend: Backend;
  onToast: (text: string) => void;
  onCommented: () => void;
}) => {
  const [countdown, setCountdown] = useState(untilMidnightUtc);
  const [posting, setPosting] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setCountdown(untilMidnightUtc()), 30_000);
    return () => clearInterval(t);
  }, []);

  const cracked = outcome === 'cracked';
  const others = ending.stats.plays - 1;

  const postComment = async (e: MouseEvent) => {
    if (posting) return;
    setPosting(true);
    try {
      if (!(await mayCommentAsUser(e.nativeEvent))) {
        onToast('No permission to comment. Copied your result instead.');
        await copyText(ending.shareText);
        return;
      }
      const res = await backend.comment();
      onToast(res.message);
      if (res.ok || res.message === 'Already posted') onCommented();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Could not post');
    } finally {
      setPosting(false);
    }
  };

  const share = async () => {
    try {
      const told = await shareResult(ending.shareText);
      if (told) onToast(told);
    } catch {
      onToast(
        (await copyText(ending.shareText))
          ? 'Copied your result'
          : ending.shareText
      );
    }
  };

  return (
    <div className="pop-in mx-3 rounded-3xl bg-plum border-2 border-plum-2 p-5 text-center shadow-[0_8px_0_rgba(0,0,0,0.35)]">
      <OwnerFace
        mood={cracked ? 'pleased' : 'smug'}
        className="w-16 h-16 mx-auto -mt-12 bob"
      />
      <p className="text-muted text-xs font-bold uppercase tracking-widest mt-2">
        Night #{night.number} · {TIER_NAMES[night.tier]}
      </p>
      <h2 className="neon text-3xl mt-1">{cracked ? 'Cracked!' : 'Busted'}</h2>
      {cracked && (
        <p className="text-lg font-extrabold mt-1">
          in <span className="text-neon-2">{ending.score}</span> guests
          {penalty > 0 && (
            <span className="text-muted font-bold text-sm">
              {' '}
              (incl. +{penalty} for wrong calls and hints)
            </span>
          )}
        </p>
      )}
      {cracked && others > 0 && (
        <p className="text-sm font-bold text-muted mt-1">
          Better than <span className="text-cream">{ending.beat}%</span> of
          tonight's {others} other bouncer{others === 1 ? '' : 's'}
        </p>
      )}

      <div className="mt-4 rounded-2xl bg-night-2 px-4 py-3">
        <p className="text-[11px] uppercase tracking-widest font-bold text-muted">
          Tonight's list
        </p>
        <p className="text-base font-extrabold mt-0.5">{ending.ruleText}</p>
      </div>

      <p
        className="mt-3 text-xl tracking-tight break-all"
        aria-label="Your result grid"
      >
        {ending.grid}
      </p>

      <div className="mt-3 flex justify-center gap-4 text-sm font-bold">
        <span title="Daily streak">🔥 {me.streak} streak</span>
        <span className="text-muted">·</span>
        <span title="Your door title">🚪 {me.title}</span>
      </div>

      {ending.leaders.length > 0 && <Leaders ending={ending} me={me} />}

      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
        <button
          className="rounded-2xl bg-neon text-ink font-display text-base py-3 shadow-[0_4px_0_#a32067] active:translate-y-1 active:shadow-none transition-transform disabled:opacity-60"
          onClick={(e) => void postComment(e)}
          disabled={posting || ending.commented}
        >
          {ending.commented
            ? 'Posted ✓'
            : posting
              ? 'Posting…'
              : 'Post result to comments'}
        </button>
        <button
          className="rounded-2xl bg-plum-2 text-cream font-extrabold text-sm px-4 py-3 border-2 border-muted/30 active:translate-y-0.5"
          onClick={() => void share()}
          aria-label="Share your result"
        >
          <span className="inline-flex items-center gap-1.5">
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4" />
            </svg>
            Share
          </span>
        </button>
      </div>
      <p className="mt-3 text-sm text-muted">
        New list in{' '}
        <span className="font-extrabold text-cream">{countdown}</span>
      </p>
    </div>
  );
};

const Leaders = ({ ending, me }: { ending: Ending; me: Me }) => (
  <div className="mt-4 rounded-2xl bg-night-2 px-4 py-2 text-left">
    <p className="text-[11px] uppercase tracking-widest font-bold text-muted mb-1">
      Tonight's sharpest
    </p>
    <ol className="text-sm">
      {ending.leaders.map((l, i) => (
        <li
          key={l.username}
          className={`flex justify-between py-0.5 ${l.username === me.username ? 'text-neon-2 font-extrabold' : ''}`}
        >
          <span>
            {['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} u/{l.username}
          </span>
          <span className="font-bold">{l.score}</span>
        </li>
      ))}
    </ol>
  </div>
);
