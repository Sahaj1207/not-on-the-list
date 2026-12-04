import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { buildExam, EXAM_LENGTH, LINE_LENGTH, TIER_NAMES, type Night } from '../shared/game/daily';
import {
  canCallIt,
  currentGuest,
  FAILED_CALL_PENALTY,
  initialPlay,
  lineExhausted,
  MIN_GUESTS_BEFORE_CALL,
  playReducer,
  type PlayState,
} from '../shared/game/play';
import { seeded } from '../shared/game/random';
import { Evidence } from './components/Evidence';
import { Owner, type Mood } from './components/Owner';
import { ResultCard } from './components/ResultCard';
import { SwipeCard, type Leaving } from './components/SwipeCard';

const LEAVE_MS = 240;

const vary = (n: number, options: string[]) => options[n % options.length] ?? '';

const ownerSays = (s: PlayState): { mood: Mood; line: string } => {
  const n = s.history.length;
  if (s.phase === 'exam')
    return { mood: 'smug', line: s.examAnswers.length === 0 ? `Prove it. ${EXAM_LENGTH} guests, no help from me.` : `${EXAM_LENGTH - s.examAnswers.length} to go…` };
  const f = s.feedback;
  if (!f)
    return n === 0
      ? { mood: 'neutral', line: "Tonight's list is secret. Work it out." }
      : { mood: 'neutral', line: 'Next!' };
  switch (f.kind) {
    case 'right':
      return f.admitted
        ? { mood: 'pleased', line: vary(n, ['In you go.', 'Good call.', 'Welcome in.', 'Yep, on the list.']) }
        : { mood: 'pleased', line: vary(n, ['Correct. Not tonight.', 'Right, send them home.', 'Nice. Not on the list.']) };
    case 'wrong':
      return f.admitted
        ? { mood: 'cross', line: vary(n, ['Hey! They were on the list!', 'You turned away a VIP!']) }
        : { mood: 'cross', line: vary(n, ["They're NOT on the list!", 'Who let THEM in?']) };
    case 'examFailed':
      return {
        mood: 'cross',
        line: `${f.wrong} wrong. Back to the door (+${FAILED_CALL_PENALTY}).`,
      };
  }
};

export const Door = ({ night, onShare }: { night: Night; onShare: (text: string) => void }) => {
  const reducer = useMemo(() => playReducer(night.rule, night.line), [night]);
  const [state, dispatch] = useReducer(reducer, undefined, initialPlay);
  const [leaving, setLeaving] = useState<Leaving>(null);
  const timer = useRef<number | null>(null);

  const guest = currentGuest(state, night.line);

  const commit = useCallback(
    (said: boolean) => {
      if (leaving || !guest) return;
      setLeaving(said ? 'in' : 'out');
      timer.current = window.setTimeout(() => {
        dispatch(state.phase === 'exam' ? { type: 'answer', said } : { type: 'judge', said });
        setLeaving(null);
      }, LEAVE_MS);
    },
    [leaving, guest, state.phase]
  );

  const callIt = useCallback(() => {
    const seen = state.history.map((v) => ({ guest: v.guest, admitted: v.admitted }));
    const rng = seeded(`${night.dateKey}:exam:${state.failedCalls}:${state.lineAt}`);
    dispatch({ type: 'callIt', exam: buildExam(rng, night.rule, seen) });
  }, [state.history, state.failedCalls, state.lineAt, night]);

  // When the line runs out, the exam starts by itself.
  useEffect(() => {
    if (state.phase === 'line' && lineExhausted(state)) callIt();
  }, [state, callIt]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') commit(true);
      if (e.key === 'ArrowLeft') commit(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commit]);

  const owner = ownerSays(state);
  const inExam = state.phase === 'exam';
  const firstGuest = state.history.length === 0 && state.phase === 'line';

  return (
    <div className="h-full flex flex-col max-w-[480px] mx-auto">
      <header className="flex items-center justify-between px-4 pt-3 pb-1">
        <div>
          <h1 className="neon neon-flicker text-lg leading-none">Not On The List</h1>
          <p className="text-[11px] font-bold text-muted mt-1">
            Night #{night.number} · {TIER_NAMES[night.tier]}
          </p>
        </div>
        {state.phase !== 'done' && (
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{inExam ? 'Exam' : 'Guest'}</p>
            <p className="font-display text-lg leading-none">
              {inExam ? `${state.examAnswers.length + 1}/${EXAM_LENGTH}` : `${Math.min(state.lineAt + 1, LINE_LENGTH)}/${LINE_LENGTH}`}
            </p>
          </div>
        )}
      </header>

      {state.phase === 'done' ? (
        <div className="flex-1 flex flex-col justify-center pt-10 pb-3 gap-4 overflow-y-auto">
          <ResultCard night={night} state={state} onShare={onShare} />
          <Evidence history={state.history} />
        </div>
      ) : (
        <>
          <div className="pt-2">
            <Owner mood={owner.mood} line={owner.line} />
          </div>

          <main
            className="relative flex-1 min-h-[150px] flex items-end justify-center overflow-hidden"
            style={{
              background: inExam
                ? 'radial-gradient(ellipse at 50% 70%, rgba(255,216,74,0.22), transparent 60%)'
                : 'radial-gradient(ellipse at 50% 70%, rgba(255,79,163,0.22), transparent 62%)',
            }}
          >
            <Rope />
            {guest && (
              <div key={`${state.phase}-${state.history.length}-${state.examAnswers.length}`} className="pop-in relative z-10 mb-3">
                <SwipeCard guest={guest} leaving={leaving} disabled={false} onCommit={commit} />
              </div>
            )}
            {firstGuest && !leaving && (
              <div className="absolute bottom-6 left-1/2 -translate-x-[70px] z-20 pointer-events-none text-3xl hint-swipe" aria-hidden="true">
                👆
              </div>
            )}
          </main>

          <div className="px-3 pt-2 grid grid-cols-2 gap-3">
            <button
              className="rounded-2xl bg-out text-ink font-display text-lg py-3 shadow-[0_4px_0_#a83a3a] active:translate-y-1 active:shadow-none transition-transform disabled:opacity-50"
              onClick={() => commit(false)}
              disabled={!!leaving}
              aria-label="Turn away (left arrow)"
            >
              ✕ Nope
            </button>
            <button
              className="rounded-2xl bg-in text-ink font-display text-lg py-3 shadow-[0_4px_0_#1f8a5c] active:translate-y-1 active:shadow-none transition-transform disabled:opacity-50"
              onClick={() => commit(true)}
              disabled={!!leaving}
              aria-label="Let in (right arrow)"
            >
              ✓ Let in
            </button>
          </div>

          <div className="px-3 pt-2 pb-2 h-[52px]">
            {state.phase === 'line' && (
              <button
                className="w-full h-full rounded-2xl border-2 border-dashed font-extrabold text-[15px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed enabled:border-neon-2 enabled:text-neon-2 enabled:hover:bg-neon-2/10 border-muted/40 text-muted"
                onClick={callIt}
                disabled={!canCallIt(state)}
              >
                {canCallIt(state)
                  ? "🔑 I've cracked the rule"
                  : `🔑 Call it after ${MIN_GUESTS_BEFORE_CALL - state.lineAt} more`}
              </button>
            )}
            {inExam && (
              <p className="text-center text-sm font-bold text-neon-2 pt-3">No feedback until the end. Trust your rule.</p>
            )}
          </div>

          <div className="pb-3">
            <Evidence history={state.history} />
          </div>
        </>
      )}
    </div>
  );
};

/** Brass posts and a velvet rope behind the guest's feet. */
const Rope = () => (
  <svg viewBox="0 0 400 80" className="absolute bottom-0 left-0 w-full h-[70px]" preserveAspectRatio="none" aria-hidden="true">
    <path d="M30 34 Q120 74 200 40 Q280 74 370 34" stroke="#7d0f28" strokeWidth={11} fill="none" strokeLinecap="round" />
    <path d="M30 32 Q120 72 200 38 Q280 72 370 32" stroke="var(--color-velvet)" strokeWidth={7} fill="none" strokeLinecap="round" />
    {[30, 370].map((x) => (
      <g key={x}>
        <rect x={x - 5} y={30} width={10} height={46} rx={3} fill="var(--color-brass)" stroke="#1b1030" strokeWidth={2.5} />
        <circle cx={x} cy={26} r={9} fill="var(--color-brass)" stroke="#1b1030" strokeWidth={2.5} />
        <rect x={x - 12} y={72} width={24} height={7} rx={3} fill="var(--color-brass)" stroke="#1b1030" strokeWidth={2.5} />
      </g>
    ))}
  </svg>
);
