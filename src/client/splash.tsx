import './index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { SplashResponse } from '../shared/api';
import { TIER_NAMES } from '../shared/game/daily';
import { GuestArt } from './components/GuestArt';
import { Rope } from './components/Rope';
import { getBackend } from './lib/backend';
import { openGame } from './lib/platform';

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** The post as it appears in the feed: fast, one clear action. */
export const Splash = () => {
  const [data, setData] = useState<SplashResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const load = () =>
      void getBackend()
        .then((b) => b.splash())
        .then((d) => {
          setData(d);
          setFailed(false);
        })
        .catch(() => setFailed(true));
    load();
    // Coming back from the game (or another tab) shows the fresh result and stats.
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', load);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', load);
    };
  }, []);

  const day = data
    ? WEEKDAYS[new Date(`${data.night.dateKey}T00:00:00Z`).getUTCDay()]
    : '';
  const result = data?.myResult;
  const stats = data?.stats;

  return (
    <div
      className="h-full flex flex-col items-center justify-between py-4 px-4 overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(ellipse at 50% 75%, rgba(255,79,163,0.25), transparent 65%), var(--color-night)',
      }}
    >
      <div className="text-center">
        <h1 className="neon neon-flicker text-[26px] leading-none">
          Not On The List
        </h1>
        <p className="text-xs font-bold text-muted mt-1.5 h-4">
          {data &&
            `Night #${data.night.number} · ${day} · ${TIER_NAMES[data.night.tier]}`}
        </p>
      </div>

      <div className="relative w-full max-w-[340px] flex-1 min-h-[110px] flex items-end justify-center">
        <Rope />
        {data && (
          <GuestArt
            guest={data.firstGuest}
            alive
            className="relative z-10 h-[min(150px,38vh)] w-auto mb-2"
          />
        )}
        <div className="absolute top-1 left-1/2 -translate-x-1/2 bg-cream text-ink text-[13px] font-bold rounded-2xl px-3 py-1 whitespace-nowrap shadow-[0_3px_0_rgba(0,0,0,0.35)]">
          {result
            ? 'Back tomorrow, boss.'
            : 'Who gets in tonight? Only the owner knows.'}
        </div>
      </div>

      <div className="w-full max-w-[340px] text-center">
        <p className="text-[13px] text-muted font-bold mb-2 h-5">
          {failed
            ? 'Could not reach the door. Reload to try again.'
            : stats && stats.plays > 0
              ? `${stats.plays} bouncer${stats.plays === 1 ? '' : 's'} tonight · ${Math.round((stats.cracked / stats.plays) * 100)}% cracked it`
              : data
                ? 'Be the first at the door tonight'
                : ''}
        </p>
        <button
          className="w-full rounded-2xl bg-neon text-ink font-display text-xl py-3 shadow-[0_5px_0_#a32067] active:translate-y-1 active:shadow-none transition-transform disabled:opacity-60"
          onClick={(e) => openGame(e.nativeEvent)}
          disabled={!data}
        >
          {result
            ? result.outcome === 'cracked'
              ? `Cracked in ${result.score} · See results`
              : 'Busted · See results'
            : 'Work the door'}
        </button>
        {data && data.me.streak > 0 && (
          <p className="text-xs font-bold text-neon-2 mt-2">
            {result
              ? `🔥 ${data.me.streak}-night streak · ${data.me.title}`
              : `🔥 Your ${data.me.streak}-night streak is on the line tonight`}
          </p>
        )}
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
