import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Ending,
  InitResponse,
  Me,
  MoveRequest,
  PublicPlay,
} from '../shared/api';
import { EXAM_LENGTH, LINE_LENGTH, TIER_NAMES } from '../shared/game/daily';
import { HINT_PENALTY, MAX_HINTS } from '../shared/game/hints';
import {
  FAILED_CALL_PENALTY,
  MIN_GUESTS_BEFORE_CALL,
} from '../shared/game/play';
import { Beams, ClubDoor, Queue } from './components/Club';
import { Street } from './components/Street';
import { Confetti } from './components/Confetti';
import { Evidence } from './components/Evidence';
import { hasSeenHowTo, HowToPlay } from './components/HowToPlay';
import { Owner, type Mood } from './components/Owner';
import { ResultCard } from './components/ResultCard';
import { Rope } from './components/Rope';
import { Stats } from './components/Stats';
import { SwipeCard, type Leaving } from './components/SwipeCard';
import type { Backend } from './lib/backend';
import { isMuted, setMuted, sfx } from './lib/sound';

/** How long a guest takes to leave; matches .guest-in / .guest-out. */
const LEAVE_MS = 520;

const vary = (n: number, options: string[]) =>
  options[n % options.length] ?? '';

const ownerSays = (p: PublicPlay): { mood: Mood; line: string } => {
  const n = p.history.length;
  if (p.phase === 'exam')
    return {
      mood: 'smug',
      line:
        p.examAt === 0
          ? p.lineAt >= LINE_LENGTH
            ? `That's the whole line. Prove it: ${EXAM_LENGTH} guests, no help.`
            : `Prove it. ${EXAM_LENGTH} guests, no help from me.`
          : `${EXAM_LENGTH - p.examAt} to go…`,
    };
  const f = p.feedback;
  if (!f)
    return n === 0
      ? { mood: 'neutral', line: "Tonight's list is secret. Work it out." }
      : { mood: 'neutral', line: 'Next!' };
  switch (f.kind) {
    case 'right':
      return f.admitted
        ? {
            mood: 'pleased',
            line: vary(n, [
              'In you go.',
              'Good call.',
              'Welcome in.',
              'Yep, on the list.',
            ]),
          }
        : {
            mood: 'pleased',
            line: vary(n, [
              'Correct. Not tonight.',
              'Right, send them home.',
              'Nice. Not on the list.',
            ]),
          };
    case 'wrong': {
      // After a few misses, the owner points at the hint button.
      const misses = p.history.filter(
        (v) => v.source === 'line' && v.said !== v.admitted
      ).length;
      if (misses >= 3 && misses % 2 === 1 && p.hints.length < MAX_HINTS)
        return {
          mood: 'smug',
          line: 'Stuck? I could give you a hint… for a price.',
        };
      return f.admitted
        ? {
            mood: 'cross',
            line: vary(n, [
              'Hey! They were on the list!',
              'You turned away a VIP!',
            ]),
          }
        : {
            mood: 'cross',
            line: vary(n, ["They're NOT on the list!", 'Who let THEM in?']),
          };
    }
    case 'hint':
      return { mood: 'smug', line: `Fine. ${f.text} (+${HINT_PENALTY})` };
    case 'examFailed':
      return {
        mood: 'cross',
        line: `${f.wrong} wrong. Back to the door (+${FAILED_CALL_PENALTY}).`,
      };
  }
};

/** The sound for what just happened between two states of the night. */
const soundFor = (prev: PublicPlay, next: PublicPlay): (() => void) | null => {
  if (next.phase === 'done' && prev.phase !== 'done')
    return next.outcome === 'cracked' ? sfx.cracked : sfx.busted;
  if (next.phase === 'exam' && prev.phase !== 'exam') return sfx.exam;
  if (next.phase === 'exam') return sfx.tick;
  if (next.feedback?.kind === 'examFailed') return sfx.examFailed;
  if (next.feedback?.kind === 'hint') return sfx.hint;
  if (next.feedback?.kind === 'right') return sfx.right;
  if (next.feedback?.kind === 'wrong') return sfx.wrong;
  return null;
};

export const Door = ({
  backend,
  initial,
  onToast,
}: {
  backend: Backend;
  initial: InitResponse;
  onToast: (text: string) => void;
}) => {
  const { night } = initial;
  const [play, setPlay] = useState<PublicPlay>(initial.play);
  const [ending, setEnding] = useState<Ending | null>(initial.ending);
  const [me, setMe] = useState<Me>(initial.me);
  const [leaving, setLeaving] = useState<Leaving>(null);
  const [busy, setBusy] = useState(false);
  const [muted, setMutedState] = useState(isMuted);
  const [celebrate, setCelebrate] = useState(false);
  const toggleMute = () => {
    setMuted(!muted);
    setMutedState(!muted);
  };
  const [showHow, setShowHow] = useState(
    () =>
      !hasSeenHowTo() &&
      initial.play.phase === 'line' &&
      initial.play.history.length === 0
  );
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const send = useCallback(
    async (m: MoveRequest, animate: Leaving) => {
      if (busy) return;
      setBusy(true);
      if (animate) {
        setLeaving(animate);
        if (animate === 'in') {
          sfx.letIn();
          sfx.music();
        } else sfx.turnAway();
      }
      const wait = new Promise((r) => setTimeout(r, animate ? LEAVE_MS : 0));
      try {
        const [res] = await Promise.all([backend.move(m), wait]);
        if (!mounted.current) return;
        soundFor(play, res.play)?.();
        if (play.phase !== 'done' && res.play.outcome === 'cracked')
          setCelebrate(true);
        setPlay(res.play);
        setEnding(res.ending);
        setMe(res.me);
      } catch (e) {
        onToast(e instanceof Error ? e.message : 'Something went wrong');
      } finally {
        if (mounted.current) {
          setLeaving(null);
          setBusy(false);
        }
      }
    },
    [backend, busy, onToast, play]
  );

  const { current, phase } = play;
  const commit = useCallback(
    (said: boolean) => {
      if (!current || phase === 'done' || showHow) return;
      void send(
        { type: phase === 'exam' ? 'answer' : 'judge', said },
        said ? 'in' : 'out'
      );
    },
    [current, phase, send, showHow]
  );

  const callIt = useCallback(() => void send({ type: 'callIt' }, null), [send]);
  const takeHint = () => void send({ type: 'hint' }, null);

  // When the line runs out, the exam starts by itself: once per state, so a
  // network failure leaves the "cracked it" button to retry instead of looping.
  const autoCalled = useRef<PublicPlay | null>(null);
  useEffect(() => {
    if (
      play.phase !== 'line' ||
      play.lineAt < LINE_LENGTH ||
      busy ||
      autoCalled.current === play
    )
      return;
    autoCalled.current = play;
    const t = window.setTimeout(callIt, 0);
    return () => window.clearTimeout(t);
  }, [play, busy, callIt]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') commit(true);
      if (e.key === 'ArrowLeft') commit(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commit]);

  const owner = ownerSays(play);
  const inExam = play.phase === 'exam';
  const firstGuest = play.history.length === 0 && play.phase === 'line';
  const canCall =
    play.phase === 'line' && play.lineAt >= MIN_GUESTS_BEFORE_CALL;
  const hintsLeft = MAX_HINTS - play.hints.length;

  return (
    <div className="relative h-full flex flex-col max-w-[480px] mx-auto">
      {showHow && <HowToPlay onDone={() => setShowHow(false)} />}
      {celebrate && <Confetti />}
      <header className="flex items-center justify-between px-4 pt-3 pb-1">
        <div className="flex items-center gap-2">
          <button
            className="w-7 h-7 shrink-0 rounded-full border-2 border-muted/40 text-muted font-extrabold text-sm hover:text-cream hover:border-cream"
            onClick={() => setShowHow(true)}
            aria-label="How to play"
          >
            ?
          </button>
          <button
            className="w-7 h-7 shrink-0 rounded-full border-2 border-muted/40 text-xs hover:border-cream"
            onClick={toggleMute}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            aria-pressed={!muted}
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <div>
            <h1 className="neon neon-flicker text-lg leading-none">
              Not On The List
            </h1>
            <p className="text-[11px] font-bold text-muted mt-1">
              Night #{night.number} · {TIER_NAMES[night.tier]}
              {!night.isToday && ' · past night'}
            </p>
          </div>
        </div>
        {play.phase !== 'done' ? (
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
              {inExam ? 'Exam' : 'Guest'}
            </p>
            <p className="font-display text-lg leading-none">
              {inExam
                ? `${play.examAt + 1}/${EXAM_LENGTH}`
                : `${Math.min(play.lineAt + 1, LINE_LENGTH)}/${LINE_LENGTH}`}
            </p>
          </div>
        ) : (
          me.streak > 0 && (
            <p className="font-display text-lg" title="Your streak">
              🔥{me.streak}
            </p>
          )
        )}
      </header>

      {play.phase === 'done' && ending ? (
        <div className="flex-1 flex flex-col pt-10 pb-3 gap-4 overflow-y-auto">
          <ResultCard
            night={night}
            outcome={play.outcome}
            penalty={
              play.failedCalls * FAILED_CALL_PENALTY +
              play.hints.length * HINT_PENALTY
            }
            ending={ending}
            me={me}
            backend={backend}
            onToast={onToast}
            onCommented={() => setEnding({ ...ending, commented: true })}
          />
          <Stats
            me={me}
            stats={ending.stats}
            myScore={ending.score}
            cracked={play.outcome === 'cracked'}
          />
          <Evidence history={play.history} />
        </div>
      ) : (
        <>
          <div className="pt-2">
            <Owner mood={owner.mood} line={owner.line} />
          </div>
          {play.hints.length > 0 && (
            <ul
              className="px-3 pt-2 flex flex-wrap gap-1.5"
              aria-label="Your hints"
            >
              {play.hints.map((h) => (
                <li
                  key={h}
                  className="pop-in rounded-full bg-neon-2/15 border border-neon-2/50 text-neon-2 text-xs font-extrabold px-2.5 py-1"
                >
                  💡 {h}
                </li>
              ))}
            </ul>
          )}

          <main
            className="relative flex-1 min-h-[150px] flex items-end justify-center overflow-hidden"
            style={{ containerType: 'size' }}
          >
            <Street progress={inExam ? 1 : play.lineAt / LINE_LENGTH} />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: inExam
                  ? 'radial-gradient(ellipse at 50% 75%, rgba(255,216,74,0.22), transparent 60%)'
                  : 'radial-gradient(ellipse at 50% 75%, rgba(255,79,163,0.2), transparent 62%)',
              }}
            />
            <Beams tint={inExam ? '#ffd84a' : '#ff4fa3'} />
            <ClubDoor open={leaving === 'in'} />
            <Queue
              count={
                inExam
                  ? EXAM_LENGTH - play.examAt - 1
                  : LINE_LENGTH - play.lineAt - 1
              }
            />
            <Rope open={leaving === 'in'} />
            {play.current && (
              <div
                key={`${play.phase}-${play.history.length}-${play.examAt}`}
                className="relative z-10 mb-3"
              >
                <SwipeCard
                  guest={play.current}
                  leaving={leaving}
                  disabled={busy}
                  onCommit={commit}
                />
              </div>
            )}
            {firstGuest && !leaving && (
              <div
                className="absolute bottom-6 left-1/2 -translate-x-[70px] z-20 pointer-events-none text-3xl hint-swipe"
                aria-hidden="true"
              >
                👆
              </div>
            )}
          </main>

          <div className="px-3 pt-2 grid grid-cols-2 gap-3">
            <button
              className="rounded-2xl bg-out text-ink font-display text-lg py-3 shadow-[0_4px_0_#a83a3a] active:translate-y-1 active:shadow-none transition-transform disabled:opacity-50"
              onClick={() => commit(false)}
              disabled={busy}
              aria-label="Turn away (left arrow)"
            >
              ✕ Nope
            </button>
            <button
              className="rounded-2xl bg-in text-ink font-display text-lg py-3 shadow-[0_4px_0_#1f8a5c] active:translate-y-1 active:shadow-none transition-transform disabled:opacity-50"
              onClick={() => commit(true)}
              disabled={busy}
              aria-label="Let in (right arrow)"
            >
              ✓ Let in
            </button>
          </div>

          <div className="px-3 pt-2 pb-2 h-[52px]">
            {play.phase === 'line' && (
              <div className="h-full grid grid-cols-[auto_1fr] gap-2">
                <button
                  className="h-full rounded-2xl border-2 border-muted/40 px-3 font-extrabold text-[14px] text-cream enabled:hover:border-neon-2 disabled:opacity-40 disabled:cursor-not-allowed leading-tight"
                  onClick={takeHint}
                  disabled={hintsLeft === 0 || busy}
                  aria-label={`Take a hint, costs ${HINT_PENALTY} guests. ${hintsLeft} left.`}
                >
                  💡 Hint
                  <span className="block text-[10px] text-muted font-bold">
                    {hintsLeft === 0
                      ? 'none left'
                      : `+${HINT_PENALTY} · ${hintsLeft} left`}
                  </span>
                </button>
                <button
                  className="h-full rounded-2xl border-2 border-dashed font-extrabold text-[15px] transition-colors disabled:opacity-40 disabled:cursor-not-allowed enabled:border-neon-2 enabled:text-neon-2 enabled:hover:bg-neon-2/10 border-muted/40 text-muted"
                  onClick={callIt}
                  disabled={!canCall || busy}
                >
                  {canCall
                    ? "🔑 I've cracked the rule"
                    : `🔑 Call it after ${MIN_GUESTS_BEFORE_CALL - play.lineAt} more`}
                </button>
              </div>
            )}
            {inExam && (
              <p className="text-center text-sm font-bold text-neon-2 pt-3">
                No feedback until the end. Trust your rule.
              </p>
            )}
          </div>

          <div className="pb-3">
            <Evidence history={play.history} />
          </div>
        </>
      )}
    </div>
  );
};
