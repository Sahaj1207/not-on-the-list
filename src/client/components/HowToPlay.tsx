import { useState, type ReactNode } from 'react';
import type { Guest } from '../../shared/game/guest';
import { EXAM_LENGTH } from '../../shared/game/daily';
import { GuestArt } from './GuestArt';
import { OwnerFace } from './Owner';

// Three quick cards before the first night. Shown once; the "?" brings it back.

const SEEN_KEY = 'notonthelist:howto';

export const hasSeenHowTo = (): boolean => {
  try {
    return window.localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
};

const markSeen = () => {
  try {
    window.localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Storage can be blocked inside the Reddit frame; the guide just shows again.
  }
};

const crownPink: Guest = {
  shape: 'round',
  color: 'pink',
  hat: 'crown',
  eyewear: 'none',
  holding: 'none',
  pattern: 'plain',
};
const crownBlue: Guest = {
  shape: 'tall',
  color: 'blue',
  hat: 'crown',
  eyewear: 'shades',
  holding: 'balloon',
  pattern: 'stripes',
};
const beanieGreen: Guest = {
  shape: 'square',
  color: 'green',
  hat: 'beanie',
  eyewear: 'glasses',
  holding: 'none',
  pattern: 'spots',
};
const plainYellow: Guest = {
  shape: 'round',
  color: 'yellow',
  hat: 'none',
  eyewear: 'none',
  holding: 'flowers',
  pattern: 'plain',
};

const Mark = ({ ok }: { ok: boolean }) => (
  <span
    className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full grid place-items-center text-ink text-sm font-black ${ok ? 'bg-in' : 'bg-out'}`}
  >
    {ok ? '✓' : '✕'}
  </span>
);

const Mini = ({ guest, ok }: { guest: Guest; ok?: boolean }) => (
  <div className="relative">
    <GuestArt guest={guest} className="h-16 w-auto" />
    {ok !== undefined && <Mark ok={ok} />}
  </div>
);

const STEPS: { title: string; body: ReactNode; art: ReactNode }[] = [
  {
    title: 'You work the door',
    body: (
      <>
        The owner has a <b className="text-neon-2">secret rule</b> for who gets
        in tonight. A new rule every day, the same for everyone.
      </>
    ),
    art: (
      <div className="flex items-end justify-center gap-3">
        <OwnerFace mood="smug" className="w-16 h-16" />
        <div className="bg-cream text-ink font-extrabold rounded-2xl px-3 py-2 text-sm -mb-1">
          “It's a secret.”
        </div>
      </div>
    ),
  },
  {
    title: 'Swipe every guest',
    body: (
      <>
        <b className="text-in">Right</b> to let them in,{' '}
        <b className="text-out">left</b> to turn them away. The owner tells you
        if you got it right. Look for the pattern.
      </>
    ),
    art: (
      <div className="flex items-end justify-center gap-4">
        <Mini guest={crownPink} ok />
        <Mini guest={beanieGreen} ok={false} />
        <Mini guest={crownBlue} ok />
        <Mini guest={plainYellow} ok={false} />
      </div>
    ),
  },
  {
    title: 'Crack it early',
    body: (
      <>
        Think you know it? Hit{' '}
        <b className="text-neon-2">🔑 I've cracked the rule</b> and judge{' '}
        {EXAM_LENGTH} guests with no help. Fewer guests means a better score.
        Wrong calls cost you.
      </>
    ),
    art: (
      <div className="text-center">
        <p className="font-display text-neon-2 text-lg">
          Only guests in a crown?
        </p>
        <p className="text-2xl mt-1 tracking-tight">🟩🟩🟥🟩🔑</p>
      </div>
    ),
  },
];

export const HowToPlay = ({ onDone }: { onDone: () => void }) => {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const current = STEPS[step]!;
  const finish = () => {
    markSeen();
    onDone();
  };

  return (
    <div
      className="absolute inset-0 z-40 bg-night/90 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="How to play"
    >
      <div
        key={step}
        className="pop-in w-full max-w-[360px] rounded-3xl bg-plum border-2 border-plum-2 p-5 shadow-[0_8px_0_rgba(0,0,0,0.35)]"
      >
        <div className="h-24 flex items-center justify-center">
          {current.art}
        </div>
        <h2 className="neon text-2xl text-center mt-3">{current.title}</h2>
        <p className="text-[15px] leading-snug text-center mt-2 min-h-[66px]">
          {current.body}
        </p>

        <div className="flex justify-center gap-1.5 mt-3" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${i === step ? 'w-6 bg-neon' : 'w-2 bg-muted/40'}`}
            />
          ))}
        </div>

        <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
          <button
            className="px-4 py-3 rounded-2xl font-extrabold text-sm text-muted"
            onClick={finish}
          >
            Skip
          </button>
          <button
            className="rounded-2xl bg-neon text-ink font-display text-lg py-3 shadow-[0_4px_0_#a32067] active:translate-y-1 active:shadow-none transition-transform"
            onClick={() => (last ? finish() : setStep(step + 1))}
            autoFocus
          >
            {last ? 'Open the door' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
};
